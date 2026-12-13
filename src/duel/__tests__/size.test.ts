import QRCode from 'qrcode';

import { SLOT_IDS, type DeckSlots } from '@/decks/slots';
import { deckSnapshot, player } from '@/test/duelFixtures';
import { LIMITS } from '@/sets/schema';

import type { DeckSnapshot } from '../deck';
import { envelopeToText } from '../envelope';
import { buildAccept, buildOffer } from '../handshake';
import { QR_LEVEL_L_THRESHOLD } from '../qr';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

/** A single-set deck with the set id, version and every card id at their format limits. */
function worstCaseDeck(): DeckSnapshot {
  const id = 's'.repeat(LIMITS.idLength);
  const slots = Object.fromEntries(
    SLOT_IDS.map((slot, i) => [slot, `${id}/${`${i}`.padEnd(LIMITS.cardIdLength, 'c')}`]),
  ) as DeckSlots;
  const version = `1.0.0-${'a'.repeat(LIMITS.versionLength - 6)}`;
  return { slots, sets: [{ id, version, hash: 'ab'.repeat(16) }] };
}

/** The longest display name in bytes: 32 four-byte characters. */
const longestName = () => ({ ...player('x'), displayName: '😀'.repeat(32) });

function sizes(offer: Uint8Array, accept: Uint8Array) {
  return [offer, accept].map((bytes) => {
    const text = envelopeToText(bytes);
    return {
      bytes: bytes.length,
      chars: text.length,
      versionM: QRCode.create(text, { errorCorrectionLevel: 'M' }).version,
      versionL: QRCode.create(text, { errorCorrectionLevel: 'L' }).version,
    };
  });
}

describe('payload size', () => {
  it('checks the worst-case fixture is at the format limits', () => {
    const deck = worstCaseDeck();
    expect(deck.sets[0].id).toHaveLength(LIMITS.idLength);
    expect(deck.sets[0].version).toHaveLength(LIMITS.versionLength);
    expect(deck.slots.leader).toHaveLength(LIMITS.idLength + 1 + LIMITS.cardIdLength);
  });

  it('keeps a typical deck small', () => {
    const offer = buildOffer(player('Alice'), deckSnapshot());
    const accept = buildAccept(player('Bob'), deckSnapshot(), offer);
    for (const size of sizes(offer, accept)) expect(size.chars).toBeLessThan(700);
  });

  it('keeps the single-set worst case under 1.2 KB, rendering at level M', () => {
    const offer = buildOffer(longestName(), worstCaseDeck());
    const accept = buildAccept(longestName(), worstCaseDeck(), offer);
    const measured = sizes(offer, accept);
    if (process.env.REPORT_SIZES) console.log(JSON.stringify(measured));
    for (const size of measured) {
      expect(size.chars).toBeLessThan(QR_LEVEL_L_THRESHOLD);
      expect(size.versionM).toBeLessThanOrEqual(30);
    }
  });
});
