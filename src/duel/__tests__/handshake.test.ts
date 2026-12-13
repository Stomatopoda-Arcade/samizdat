import { decodeCanonical, encodeCanonical } from '@/crypto/encoding';

import {
  decodeEnvelope,
  DuelCodeError,
  envelopeToText,
  hashBytes,
  sealEnvelope,
} from '../envelope';
import {
  deckSetIds,
  deckSnapshotFromBody,
  deckSnapshotToBody,
  isSingleSetDeck,
  snapshotDeck,
  type DeckSnapshot,
} from '../deck';
import {
  buildAccept,
  buildOffer,
  deriveDuelId,
  formatDuelId,
  MixedSetDeckError,
  parseAccept,
  parseOffer,
} from '../handshake';
import { deckSnapshot, mixedDeckSnapshot, player } from '@/test/duelFixtures';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

function kindOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (e) {
    if (e instanceof DuelCodeError) return e.kind;
    throw e;
  }
  return undefined;
}

describe('handshake', () => {
  const alice = player('Alice');
  const bob = player('Bob');

  it('round-trips a deck snapshot through the payload form', () => {
    const deck = deckSnapshot();
    const body = deckSnapshotToBody(deck);
    expect(body.sets).toHaveLength(1);
    expect(body.sets[0][2]).toHaveLength(16);
    expect(body.deck[0]).toEqual([0, 'spades-character-2']);
    expect(body.deck.every(([i]) => i === 0)).toBe(true);
    expect(deckSnapshotFromBody(body)).toEqual(deck);
  });

  it('snapshots a deck from installed sets', () => {
    const lookup = () => ({ version: '1.0.0', contentHash: 'AA'.repeat(32) });
    expect(snapshotDeck(deckSnapshot().slots, lookup)).toEqual(deckSnapshot());
    expect(() => snapshotDeck({ ...deckSnapshot().slots, hearts: null }, lookup)).toThrow('empty');
    expect(() => snapshotDeck(deckSnapshot().slots, () => null)).toThrow('not installed');
  });

  it('tells single-set decks from mixed ones', () => {
    expect(deckSetIds(deckSnapshot().slots)).toEqual(['test.set']);
    expect(isSingleSetDeck(deckSnapshot().slots)).toBe(true);
    expect(deckSetIds(mixedDeckSnapshot().slots)).toEqual(['test.set', 'other.set']);
    expect(isSingleSetDeck(mixedDeckSnapshot().slots)).toBe(false);
  });

  it('refuses to build an offer or accept for a mixed-set deck', () => {
    expect(() => buildOffer(alice, mixedDeckSnapshot())).toThrow(MixedSetDeckError);
    const offer = buildOffer(alice, deckSnapshot());
    expect(() => buildAccept(bob, mixedDeckSnapshot(), offer)).toThrow(MixedSetDeckError);
  });

  it('rejects a signed offer or accept that lists more than one set', () => {
    // Sealed by hand, as an app that doesn't enforce the rule would.
    const body = (deck: DeckSnapshot) => ({
      pk: alice.publicKey,
      name: 'Alice',
      nonce: new Uint8Array(16),
      ...deckSnapshotToBody(deck),
    });
    const offer = envelopeToText(sealEnvelope('offer', body(mixedDeckSnapshot()), alice.seed));
    expect(kindOf(() => parseOffer(offer, bob.publicKey))).toBe('malformed');

    const realOffer = buildOffer(bob, deckSnapshot());
    const accept = envelopeToText(
      sealEnvelope(
        'accept',
        { ...body(mixedDeckSnapshot()), offerHash: hashBytes(realOffer) },
        alice.seed,
      ),
    );
    expect(kindOf(() => parseAccept(accept, realOffer, bob.publicKey))).toBe('malformed');
  });

  it('completes a handshake between decks from different sets', () => {
    const offer = buildOffer(alice, deckSnapshot());
    const parsed = parseOffer(envelopeToText(offer), bob.publicKey);
    const accept = buildAccept(bob, deckSnapshot({}, 'other.set'), parsed.envelope.bytes);
    const done = parseAccept(envelopeToText(accept), offer, alice.publicKey);
    expect(done.party.deck.sets.map((s) => s.id)).toEqual(['other.set']);
    expect(parsed.party.deck.sets.map((s) => s.id)).toEqual(['test.set']);
  });

  it('lets both sides derive the same duel id', () => {
    const offerBytes = buildOffer(alice, deckSnapshot());
    const offer = parseOffer(envelopeToText(offerBytes), bob.publicKey);
    expect(offer.party.displayName).toBe('Alice');
    expect(offer.party.publicKey).toEqual(alice.publicKey);
    expect(offer.party.deck).toEqual(deckSnapshot());

    const acceptBytes = buildAccept(bob, deckSnapshot(), offer.envelope.bytes);
    const accept = parseAccept(envelopeToText(acceptBytes), offerBytes, alice.publicKey);
    expect(accept.party.displayName).toBe('Bob');

    const hostId = deriveDuelId(offerBytes, accept.envelope.bytes);
    const joinerId = deriveDuelId(offer.envelope.bytes, acceptBytes);
    expect(hostId).toEqual(joinerId);
    expect(hostId).toHaveLength(16);
    expect(formatDuelId(hostId)).toMatch(/^([A-Z2-7]{4}-){6}[A-Z2-7]{2}$/);
  });

  it('uses a fresh nonce for every offer', () => {
    const a = decodeEnvelope(envelopeToText(buildOffer(alice, deckSnapshot())));
    const b = decodeEnvelope(envelopeToText(buildOffer(alice, deckSnapshot())));
    const nonce = (e: typeof a) => (e.body as { nonce: Uint8Array }).nonce;
    expect(nonce(a)).toHaveLength(16);
    expect(nonce(a)).not.toEqual(nonce(b));
  });

  it('rejects an offer signed with your own key', () => {
    const text = envelopeToText(buildOffer(alice, deckSnapshot()));
    expect(kindOf(() => parseOffer(text, alice.publicKey))).toBe('self');
  });

  it('rejects an offer with a bad signature', () => {
    const offerBytes = buildOffer(alice, deckSnapshot());
    const { t, v, b, s } = decodeCanonical(offerBytes) as Record<string, Uint8Array>;
    const signature = s.slice();
    signature[0] ^= 1;
    const tampered = encodeCanonical({ t, v, b, s: signature });
    expect(kindOf(() => parseOffer(envelopeToText(tampered), bob.publicKey))).toBe('bad-signature');
  });

  it('rejects an accept that answers another offer', () => {
    const first = buildOffer(alice, deckSnapshot());
    const second = buildOffer(alice, deckSnapshot());
    const accept = envelopeToText(buildAccept(bob, deckSnapshot(), first));
    expect(kindOf(() => parseAccept(accept, second, alice.publicKey))).toBe('wrong-duel');
    expect(kindOf(() => parseAccept(accept, first, alice.publicKey))).toBeUndefined();
  });

  it('rejects an offer where an accept is expected, and the reverse', () => {
    const offer = buildOffer(alice, deckSnapshot());
    expect(kindOf(() => parseAccept(envelopeToText(offer), offer, bob.publicKey))).toBe(
      'malformed',
    );
    const accept = envelopeToText(buildAccept(bob, deckSnapshot(), offer));
    expect(kindOf(() => parseOffer(accept, alice.publicKey))).toBe('malformed');
  });
});
