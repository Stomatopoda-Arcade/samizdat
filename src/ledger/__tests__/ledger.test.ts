import { decodeCanonical, encodeCanonical } from '@/crypto/encoding';
import { sign } from '@/crypto/sign';
import { buildCountersign } from '@/duel/settlement';
import { player } from '@/test/duelFixtures';
import { duelEntry } from '@/test/ledgerFixtures';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';

import { GENESIS_HASH, hashEntryBody, LEDGER_SIGNING_DOMAIN } from '../entry';
import {
  appendEntry,
  DuplicateDuelError,
  getEntry,
  getTotals,
  listEntries,
  listRows,
} from '../repository';
import { verifyLedger } from '../verify';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

describe('ledger', () => {
  let db: TestDb;
  const me = player('Me');
  const bob = player('Bob');

  beforeEach(async () => {
    db = await openMigratedDb();
  });
  afterEach(() => db.close());

  async function appendMany(n: number) {
    for (let i = 0; i < n; i++) {
      await appendEntry(db, me.seed, duelEntry(me, bob, i % 2 ? 'loss' : 'win', 'confirmed', i));
    }
  }

  describe('append', () => {
    it('chains entries from a zero genesis and signs each one', async () => {
      const first = await appendEntry(db, me.seed, duelEntry(me, bob, 'win'));
      const second = await appendEntry(db, me.seed, duelEntry(me, bob, 'loss'));

      expect(first.seq).toBe(1);
      expect(first.body.prev).toEqual(GENESIS_HASH);
      expect(second.seq).toBe(2);
      expect(second.body.prev).toEqual(first.hash);
      expect(first.body).toMatchObject({ v: 1, mode: 'free-play', universe: null });

      const rows = await listRows(db);
      expect(new Uint8Array(rows[1].prev_hash)).toEqual(first.hash);
      expect(hashEntryBody(new Uint8Array(rows[0].body))).toEqual(first.hash);
      expect(await getEntry(db, 2)).toEqual(second);
      expect(await verifyLedger(db, me.publicKey)).toEqual({ ok: true, checked: 2 });
    });

    it('adds no second entry for the same duel id', async () => {
      const entry = duelEntry(me, bob, 'win');
      await appendEntry(db, me.seed, entry);
      await expect(appendEntry(db, me.seed, { ...entry, outcome: 'loss' })).rejects.toThrow(
        DuplicateDuelError,
      );
      expect(await listRows(db)).toHaveLength(1);
    });

    it('orders concurrent appends into one chain', async () => {
      const entries = Array.from({ length: 5 }, (_, i) =>
        duelEntry(me, bob, 'win', 'confirmed', i),
      );
      const stored = await Promise.all(entries.map((e) => appendEntry(db, me.seed, e)));
      expect(stored.map((s) => s.seq).sort()).toEqual([1, 2, 3, 4, 5]);
      expect(await verifyLedger(db, me.publicKey)).toEqual({ ok: true, checked: 5 });
    });

    it('rolls back the entry when the work alongside it fails', async () => {
      await expect(
        appendEntry(db, me.seed, duelEntry(me, bob, 'win'), async () => {
          throw new Error('boom');
        }),
      ).rejects.toThrow('boom');
      expect(await listRows(db)).toEqual([]);
    });

    it('refuses a confirmed entry without both signatures', async () => {
      const entry = duelEntry(me, bob, 'win');
      delete entry.countersign;
      await expect(appendEntry(db, me.seed, entry)).rejects.toThrow('countersignature');
    });
  });

  describe('verifyLedger', () => {
    it('reports an empty ledger as intact', async () => {
      expect(await verifyLedger(db, me.publicKey)).toEqual({ ok: true, checked: 0 });
    });

    it('fails at an entry whose body was edited', async () => {
      await appendMany(3);
      const row = (await listRows(db))[1];
      const body = decodeCanonical(new Uint8Array(row.body)) as Record<string, unknown>;
      const edited = encodeCanonical({ ...(body as object), outcome: 'win' } as never);
      await db.runAsync('UPDATE ledger_entries SET body = ? WHERE seq = 2', edited);
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 2,
        reason: 'hash',
        checked: 1,
      });
    });

    it('fails at an entry whose stored outcome was changed', async () => {
      await appendMany(3);
      await db.runAsync("UPDATE ledger_entries SET outcome = 'win' WHERE seq = 2");
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 2,
        reason: 'hash',
      });
    });

    it('fails at an entry whose body and hash were both replaced', async () => {
      await appendMany(3);
      const row = (await listRows(db))[2];
      const body = decodeCanonical(new Uint8Array(row.body)) as Record<string, unknown>;
      const edited = encodeCanonical({ ...(body as object), recordedAt: 99 } as never);
      await db.runAsync(
        'UPDATE ledger_entries SET body = ?, hash = ? WHERE seq = 3',
        edited,
        hashEntryBody(edited),
      );
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 3,
        reason: 'owner-signature',
      });
    });

    it('fails for an entry signed by another key', async () => {
      await appendMany(2);
      const row = (await listRows(db))[0];
      const other = sign(bob.seed, LEDGER_SIGNING_DOMAIN, new Uint8Array(row.hash));
      await db.runAsync('UPDATE ledger_entries SET owner_sig = ? WHERE seq = 1', other);
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 1,
        reason: 'owner-signature',
      });
    });

    it('fails at a broken link', async () => {
      await appendMany(3);
      await db.runAsync('DELETE FROM ledger_entries WHERE seq = 2');
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 3,
        reason: 'link',
        checked: 1,
      });
    });

    it('checks the result and countersignature of confirmed entries', async () => {
      // A countersignature by someone other than the loser, signed into the chain by the owner.
      const entry = duelEntry(me, bob, 'win');
      entry.countersign = buildCountersign(player('Mallory').seed, entry.result!);
      await appendEntry(db, me.seed, duelEntry(me, bob, 'loss'));
      await appendEntry(db, me.seed, entry);
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 2,
        reason: 'countersignature',
      });

      // A result claiming the opposite outcome.
      db.close();
      db = await openMigratedDb();
      const flipped = duelEntry(me, bob, 'win');
      await appendEntry(db, me.seed, { ...flipped, outcome: 'loss' });
      expect(await verifyLedger(db, me.publicKey)).toMatchObject({
        ok: false,
        seq: 1,
        reason: 'result-signature',
      });
    });
  });

  describe('totals and history', () => {
    it('counts the mixed-history example as 3 wins, 2 losses and 2 unconfirmed', async () => {
      const outcomes: ['win' | 'loss', 'confirmed' | 'unconfirmed'][] = [
        ['win', 'confirmed'],
        ['win', 'confirmed'],
        ['win', 'confirmed'],
        ['loss', 'confirmed'],
        ['loss', 'confirmed'],
        ['win', 'unconfirmed'],
        ['loss', 'unconfirmed'],
      ];
      for (const [outcome, status] of outcomes) {
        await appendEntry(db, me.seed, duelEntry(me, bob, outcome, status));
      }
      expect(await getTotals(db)).toEqual({ wins: 3, losses: 2, unconfirmed: 2 });
      expect(await verifyLedger(db, me.publicKey)).toEqual({ ok: true, checked: 7 });
    });

    it('reports zero totals for an empty ledger', async () => {
      expect(await getTotals(db)).toEqual({ wins: 0, losses: 0, unconfirmed: 0 });
    });

    it('lists entries newest first', async () => {
      await appendEntry(db, me.seed, duelEntry(me, bob, 'win', 'confirmed', 10));
      await appendEntry(db, me.seed, duelEntry(me, bob, 'loss', 'unconfirmed', 20));
      const list = await listEntries(db);
      expect(list.map((e) => [e.seq, e.outcome, e.status, e.recordedAt])).toEqual([
        [2, 'loss', 'unconfirmed', 20],
        [1, 'win', 'confirmed', 10],
      ]);
      expect(list[0].opponentName).toBe('Bob');
      expect(list[0].opponentPublicKey).toEqual(bob.publicKey);
    });
  });
});
