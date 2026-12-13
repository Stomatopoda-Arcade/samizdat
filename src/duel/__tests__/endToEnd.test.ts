import { deckSnapshot, player } from '@/test/duelFixtures';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';
import { getEntryByDuelId, getTotals } from '@/ledger/repository';
import { verifyLedger } from '@/ledger/verify';

import { envelopeToText } from '../envelope';
import { formatDuelId } from '../handshake';
import {
  completeHandshake,
  confirmLoss,
  declareWin,
  hostDuel,
  joinDuel,
  loadDuel,
  scanCountersign,
  scanResult,
  type StartedDuel,
} from '../machine';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

/** Two simulated phones: QR codes pass between them only as text. */
describe('duel end to end', () => {
  let alicePhone: TestDb;
  let bobPhone: TestDb;
  const alice = player('Alice');
  const bob = player('Bob');

  beforeEach(async () => {
    alicePhone = await openMigratedDb();
    bobPhone = await openMigratedDb();
  });
  afterEach(() => {
    alicePhone.close();
    bobPhone.close();
  });

  it('runs handshake and settlement to matching confirmed entries', async () => {
    // Handshake: Alice hosts, Bob scans the offer, Alice scans the accept.
    const hosting = await hostDuel(alicePhone, alice, 'Alpha', deckSnapshot(), 1);
    const offerQr = envelopeToText(hosting.offer);
    const bobDuel = await joinDuel(
      bobPhone,
      bob,
      'Beta',
      deckSnapshot({ leader: 'test.set/hearts-character-2' }),
      offerQr,
      2,
    );
    const acceptQr = envelopeToText(bobDuel.accept);
    const aliceDuel = await completeHandshake(alicePhone, alice.publicKey, acceptQr);

    expect(formatDuelId(aliceDuel.duelId)).toBe(formatDuelId(bobDuel.duelId));
    expect(aliceDuel.opponent.displayName).toBe('Bob');
    expect(bobDuel.opponent.displayName).toBe('Alice');
    expect(aliceDuel.theirs).toEqual(bobDuel.mine);
    expect(bobDuel.theirs).toEqual(aliceDuel.mine);

    // Settlement: Alice won. She shows the result, Bob confirms and shows the countersignature.
    const waiting = await declareWin(alicePhone, alice.seed, 100);
    const resultQr = envelopeToText(waiting.result!);
    await scanResult(bobPhone, bob.publicKey, resultQr);
    const { countersign } = await confirmLoss(bobPhone, bob.seed, 101);
    await scanCountersign(alicePhone, alice.seed, envelopeToText(countersign), 102);

    expect(await loadDuel(alicePhone)).toBeNull();
    expect(await loadDuel(bobPhone)).toBeNull();

    const aliceEntry = (await getEntryByDuelId(alicePhone, aliceDuel.duelId))!.body;
    const bobEntry = (await getEntryByDuelId(bobPhone, (bobDuel as StartedDuel).duelId))!.body;
    expect(aliceEntry).toMatchObject({ outcome: 'win', status: 'confirmed' });
    expect(bobEntry).toMatchObject({ outcome: 'loss', status: 'confirmed' });
    for (const field of ['duelId', 'offer', 'accept', 'result', 'countersign'] as const) {
      expect(aliceEntry[field]).toEqual(bobEntry[field]);
    }
    expect(aliceEntry.opponent.pk).toEqual(bob.publicKey);
    expect(bobEntry.opponent.pk).toEqual(alice.publicKey);
    expect(aliceEntry.decks.mine).toEqual(bobEntry.decks.theirs);

    expect(await getTotals(alicePhone)).toEqual({ wins: 1, losses: 0, unconfirmed: 0 });
    expect(await getTotals(bobPhone)).toEqual({ wins: 0, losses: 1, unconfirmed: 0 });
    expect(await verifyLedger(alicePhone, alice.publicKey)).toEqual({ ok: true, checked: 1 });
    expect(await verifyLedger(bobPhone, bob.publicKey)).toEqual({ ok: true, checked: 1 });
  });
});
