import { resetCounters, stepLeader, stepSuit } from '@/counters/model';
import { loadCounters, saveCounters } from '@/counters/repository';
import { deckSnapshot, player } from '@/test/duelFixtures';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';
import { getEntryByDuelId, listRows } from '@/ledger/repository';

import { DuelCodeError, envelopeToText } from '../envelope';
import { buildAccept, buildOffer } from '../handshake';
import {
  abandonDuel,
  cancelHosting,
  completeHandshake,
  confirmLoss,
  declareWin,
  declineResult,
  DuelStateError,
  hostDuel,
  joinDuel,
  loadDuel,
  recordUnconfirmed,
  scanCountersign,
  scanResult,
  type StartedDuel,
} from '../machine';
import { buildCountersign, buildResult } from '../settlement';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

describe('duel state machine', () => {
  let db: TestDb;
  const me = player('Me');
  const bob = player('Bob');
  const mine = deckSnapshot();
  const theirs = deckSnapshot({ leader: 'test.set/hearts-character-2' });

  beforeEach(async () => {
    db = await openMigratedDb();
  });
  afterEach(() => db.close());

  /** Hosts and completes the handshake against Bob, leaving the duel active. */
  async function startAsHost(): Promise<StartedDuel> {
    const hosting = await hostDuel(db, me, 'My deck', mine, 5);
    const accept = buildAccept(bob, theirs, hosting.offer);
    return completeHandshake(db, me.publicKey, envelopeToText(accept));
  }

  /** Joins Bob's duel, leaving it active. Returns the offer Bob would hold. */
  async function startAsJoiner() {
    const offer = buildOffer(bob, theirs);
    const duel = await joinDuel(db, me, 'My deck', mine, envelopeToText(offer), 5);
    return { duel, offer };
  }

  describe('handshake', () => {
    it('hosts: idle → hosting → active', async () => {
      expect(await loadDuel(db)).toBeNull();
      const hosting = await hostDuel(db, me, 'My deck', mine, 5);
      expect(hosting).toMatchObject({ state: 'hosting', role: 'host', deckName: 'My deck' });
      expect(await loadDuel(db)).toEqual(hosting);

      const duel = await startAsHostFrom(hosting.offer);
      expect(duel).toMatchObject({ state: 'active', role: 'host', mine, theirs, result: null });
      expect(duel.opponent).toEqual({ publicKey: bob.publicKey, displayName: 'Bob' });
      expect(await loadDuel(db)).toEqual(duel);
    });

    async function startAsHostFrom(offer: Uint8Array) {
      const accept = buildAccept(bob, theirs, offer);
      return completeHandshake(db, me.publicKey, envelopeToText(accept));
    }

    it('cancels hosting, leaving no duel and no entry', async () => {
      await hostDuel(db, me, 'My deck', mine);
      await cancelHosting(db);
      expect(await loadDuel(db)).toBeNull();
      expect(await listRows(db)).toEqual([]);
    });

    it('keeps hosting when the scanned accept answers another offer', async () => {
      await hostDuel(db, me, 'My deck', mine);
      const other = buildOffer(me, mine);
      const accept = envelopeToText(buildAccept(bob, theirs, other));
      await expect(completeHandshake(db, me.publicKey, accept)).rejects.toMatchObject({
        kind: 'wrong-duel',
      });
      expect((await loadDuel(db))?.state).toBe('hosting');
    });

    it('joins: idle → active, keeping the accept to show again', async () => {
      const { duel, offer } = await startAsJoiner();
      expect(duel).toMatchObject({ state: 'active', role: 'joiner', mine, theirs });
      expect(duel.opponent.displayName).toBe('Bob');
      const loaded = (await loadDuel(db)) as StartedDuel;
      expect(loaded).toEqual(duel);
      expect(loaded.offer).toEqual(offer);
      // The same accept answers Bob's offer, so Bob can complete with it after a restart.
      expect(loaded.accept).toEqual(duel.accept);
    });

    it('stays idle when the joiner scans a bad code', async () => {
      await expect(joinDuel(db, me, 'D', mine, 'hello')).rejects.toThrow(DuelCodeError);
      const own = envelopeToText(buildOffer(me, mine));
      await expect(joinDuel(db, me, 'D', mine, own)).rejects.toMatchObject({ kind: 'self' });
      expect(await loadDuel(db)).toBeNull();
    });

    it('allows only one duel at a time', async () => {
      await startAsHost();
      await expect(hostDuel(db, me, 'D', mine)).rejects.toThrow(DuelStateError);
      await expect(
        joinDuel(db, me, 'D', mine, envelopeToText(buildOffer(bob, theirs))),
      ).rejects.toThrow(DuelStateError);
    });

    it('freezes both decks as exchanged', async () => {
      const duel = await startAsHost();
      const loaded = (await loadDuel(db)) as StartedDuel;
      expect(loaded.mine).toEqual(mine);
      expect(loaded.theirs).toEqual(theirs);
      expect(loaded.duelId).toEqual(duel.duelId);
    });
  });

  describe('settlement', () => {
    it('winner: active → awaiting-countersign → idle with a confirmed win', async () => {
      const duel = await startAsHost();
      const waiting = await declareWin(db, me.seed, 42);
      expect(waiting.state).toBe('awaiting-countersign');
      expect(waiting.result).not.toBeNull();
      // Declaring again shows the same result.
      expect((await declareWin(db, me.seed, 43)).result).toEqual(waiting.result);

      const counter = envelopeToText(buildCountersign(bob.seed, waiting.result!));
      const entry = await scanCountersign(db, me.seed, counter, 50);
      expect(entry.body).toMatchObject({ outcome: 'win', status: 'confirmed', recordedAt: 50 });
      expect(await loadDuel(db)).toBeNull();
      expect((await getEntryByDuelId(db, duel.duelId))?.seq).toBe(1);
    });

    it('winner keeps waiting after a countersignature for another result', async () => {
      const duel = await startAsHost();
      await declareWin(db, me.seed, 42);
      const other = buildResult(me.seed, duel.duelId, bob.publicKey, 1);
      await expect(
        scanCountersign(db, me.seed, envelopeToText(buildCountersign(bob.seed, other))),
      ).rejects.toMatchObject({ kind: 'wrong-duel' });
      expect((await loadDuel(db))?.state).toBe('awaiting-countersign');
    });

    it('loser: active → confirming → idle with a confirmed loss and a countersignature', async () => {
      const duel = await startAsHost();
      const result = buildResult(bob.seed, duel.duelId, me.publicKey, 42);
      const confirming = await scanResult(db, me.publicKey, envelopeToText(result));
      expect(confirming).toMatchObject({ state: 'confirming', result });

      const { entry, countersign } = await confirmLoss(db, me.seed, 60);
      expect(entry.body).toMatchObject({
        outcome: 'loss',
        status: 'confirmed',
        result,
        countersign,
      });
      expect(await loadDuel(db)).toBeNull();
    });

    it('loser declines: confirming → active, nothing recorded', async () => {
      const duel = await startAsHost();
      const result = buildResult(bob.seed, duel.duelId, me.publicKey, 42);
      await scanResult(db, me.publicKey, envelopeToText(result));
      await declineResult(db);
      expect(await loadDuel(db)).toMatchObject({ state: 'active', result: null });
      expect(await listRows(db)).toEqual([]);
    });

    it('rejects a result for another duel and stays active', async () => {
      await startAsHost();
      const result = buildResult(bob.seed, new Uint8Array(16), me.publicKey, 42);
      await expect(scanResult(db, me.publicKey, envelopeToText(result))).rejects.toMatchObject({
        kind: 'wrong-duel',
      });
      expect((await loadDuel(db))?.state).toBe('active');
    });

    it('abandons from any started state without an entry', async () => {
      for (const prepare of [
        async () => hostDuel(db, me, 'D', mine),
        startAsHost,
        async () => {
          await startAsJoiner();
          await declareWin(db, me.seed);
        },
        async () => {
          const duel = await startAsHost();
          const result = buildResult(bob.seed, duel.duelId, me.publicKey, 42);
          await scanResult(db, me.publicKey, envelopeToText(result));
        },
      ]) {
        await prepare();
        await abandonDuel(db);
        expect(await loadDuel(db)).toBeNull();
      }
      expect(await listRows(db)).toEqual([]);
      await expect(abandonDuel(db)).rejects.toThrow(DuelStateError);
    });

    it('records an unconfirmed loss from an active duel', async () => {
      const duel = await startAsJoiner();
      const entry = await recordUnconfirmed(db, me.seed, 'loss', 70);
      expect(entry.body).toMatchObject({ outcome: 'loss', status: 'unconfirmed' });
      expect(entry.body.result).toBeUndefined();
      expect(entry.body.duelId).toEqual(duel.duel.duelId);
      expect(await loadDuel(db)).toBeNull();
    });

    it('records an unconfirmed win while waiting, keeping only its own result', async () => {
      await startAsHost();
      const waiting = await declareWin(db, me.seed, 42);
      const entry = await recordUnconfirmed(db, me.seed, 'win', 70);
      expect(entry.body).toMatchObject({ outcome: 'win', status: 'unconfirmed' });
      expect(entry.body.result).toEqual(waiting.result);
      expect(entry.body.countersign).toBeUndefined();
      expect(await loadDuel(db)).toBeNull();
    });

    it('does not record an unconfirmed result while hosting', async () => {
      await hostDuel(db, me, 'D', mine);
      await expect(recordUnconfirmed(db, me.seed, 'win')).rejects.toThrow(DuelStateError);
    });
  });

  describe('play counters', () => {
    const used = stepSuit(stepLeader(resetCounters(), -7), 'spades', 'attack', 2);

    beforeEach(async () => {
      await saveCounters(db, used);
    });

    it('resets when joining a duel', async () => {
      await startAsJoiner();
      expect(await loadCounters(db)).toEqual(resetCounters());
    });

    it('stays while hosting and resets when the host completes the handshake', async () => {
      const hosting = await hostDuel(db, me, 'My deck', mine);
      expect(await loadCounters(db)).toEqual(used);
      await completeHandshake(
        db,
        me.publicKey,
        envelopeToText(buildAccept(bob, theirs, hosting.offer)),
      );
      expect(await loadCounters(db)).toEqual(resetCounters());
    });

    it('is unchanged by cancelling hosting', async () => {
      await hostDuel(db, me, 'My deck', mine);
      await cancelHosting(db);
      expect(await loadCounters(db)).toEqual(used);
    });

    it('is unchanged by abandoning or settling a duel', async () => {
      await startAsHost();
      await saveCounters(db, used);
      await abandonDuel(db);
      expect(await loadCounters(db)).toEqual(used);

      await startAsHost();
      await saveCounters(db, used);
      const waiting = await declareWin(db, me.seed, 42);
      await scanCountersign(
        db,
        me.seed,
        envelopeToText(buildCountersign(bob.seed, waiting.result!)),
      );
      expect(await loadCounters(db)).toEqual(used);

      const duel = await startAsHost();
      await saveCounters(db, used);
      await scanResult(
        db,
        me.publicKey,
        envelopeToText(buildResult(bob.seed, duel.duelId, me.publicKey, 42)),
      );
      await confirmLoss(db, me.seed, 60);
      expect(await loadCounters(db)).toEqual(used);

      await startAsHost();
      await saveCounters(db, used);
      await recordUnconfirmed(db, me.seed, 'loss');
      expect(await loadCounters(db)).toEqual(used);
    });
  });
});
