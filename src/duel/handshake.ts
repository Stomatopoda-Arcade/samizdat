import { sha256 } from '@noble/hashes/sha2.js';
import { base32nopad } from '@scure/base';
import { getRandomBytes } from 'expo-crypto';
import { z } from 'zod';

import { encodeCanonical, type CborValue } from '@/crypto/encoding';
import { PUBLIC_KEY_LENGTH, publicKeyFromSeed } from '@/crypto/sign';
import { SLOT_IDS } from '@/decks/slots';
import { displayNameSchema } from '@/identity/displayName';
import { LIMITS } from '@/sets/schema';

import { bytesSchema, deckSnapshotFromBody, deckSnapshotToBody, type DeckSnapshot } from './deck';
import {
  decodeEnvelope,
  DuelCodeError,
  equalBytes,
  hashBytes,
  parseEnvelopeBytes,
  sealEnvelope,
  verifyEnvelope,
  type Envelope,
} from './envelope';

export const NONCE_LENGTH = 16;
export const DUEL_ID_LENGTH = 16;

/** One side of a duel, as exchanged in the handshake. */
export interface Party {
  publicKey: Uint8Array;
  displayName: string;
  deck: DeckSnapshot;
}

/** The signer of a payload: the device owner's seed plus what they show the opponent. */
export interface Signer {
  seed: Uint8Array;
  displayName: string;
}

const nameSchema = z
  .string()
  .refine((name) => displayNameSchema.safeParse(name).data === name, 'invalid display name');

const setEntrySchema = z.tuple([
  z.string().min(1).max(LIMITS.idLength),
  z.string().min(1).max(LIMITS.versionLength),
  bytesSchema(16),
]);

const deckEntrySchema = z.tuple([z.number().int().nonnegative(), z.string()]);

const partyFields = {
  pk: bytesSchema(PUBLIC_KEY_LENGTH),
  name: nameSchema,
  nonce: bytesSchema(NONCE_LENGTH),
  // Exactly one set in payload version 1: duel decks are single-set (see design.md). The list
  // form leaves room for a later version to allow more.
  sets: z.array(setEntrySchema).length(1),
  deck: z.array(deckEntrySchema).length(SLOT_IDS.length),
};

export const offerBodySchema = z.strictObject(partyFields);
export const acceptBodySchema = z.strictObject({ ...partyFields, offerHash: bytesSchema(32) });

type PartyBody = z.infer<typeof offerBodySchema>;

/** A duel deck must use cards from a single set. */
export class MixedSetDeckError extends Error {
  override name = 'MixedSetDeckError';
  constructor() {
    super('A duel deck must use cards from a single set.');
  }
}

function partyBody(signer: Signer, deck: DeckSnapshot, nonce: Uint8Array) {
  if (deck.sets.length !== 1) throw new MixedSetDeckError();
  if (nonce.length !== NONCE_LENGTH) throw new Error(`Nonce must be ${NONCE_LENGTH} bytes`);
  return {
    pk: publicKeyFromSeed(signer.seed),
    name: signer.displayName,
    nonce,
    ...deckSnapshotToBody(deck),
  };
}

function toParty(body: PartyBody): Party {
  const deck = deckSnapshotFromBody(body);
  if (!deck) throw new DuelCodeError('malformed');
  return { publicKey: body.pk, displayName: body.name, deck };
}

/** Builds a signed offer for a complete deck, with a fresh random nonce. Returns envelope bytes. */
export function buildOffer(
  signer: Signer,
  deck: DeckSnapshot,
  nonce: Uint8Array = getRandomBytes(NONCE_LENGTH),
): Uint8Array {
  return sealEnvelope('offer', partyBody(signer, deck, nonce), signer.seed);
}

export interface ParsedOffer {
  envelope: Envelope;
  party: Party;
}

function checkParty(envelope: Envelope, schema: z.ZodType<PartyBody>, myPublicKey: Uint8Array) {
  const parsed = schema.safeParse(envelope.body);
  if (!parsed.success) throw new DuelCodeError('malformed');
  verifyEnvelope(envelope, parsed.data.pk);
  if (equalBytes(parsed.data.pk, myPublicKey)) throw new DuelCodeError('self');
  return toParty(parsed.data);
}

/** Decodes and checks a scanned offer: well formed, validly signed and not your own. */
export function parseOffer(input: string | Uint8Array, myPublicKey: Uint8Array): ParsedOffer {
  const envelope =
    typeof input === 'string' ? decodeEnvelope(input, 'offer') : parseEnvelopeBytes(input);
  if (envelope.type !== 'offer') throw new DuelCodeError('malformed');
  return { envelope, party: checkParty(envelope, offerBodySchema, myPublicKey) };
}

/** Builds a signed accept answering the exact offer bytes. Returns envelope bytes. */
export function buildAccept(
  signer: Signer,
  deck: DeckSnapshot,
  offerBytes: Uint8Array,
  nonce: Uint8Array = getRandomBytes(NONCE_LENGTH),
): Uint8Array {
  const body = { ...partyBody(signer, deck, nonce), offerHash: hashBytes(offerBytes) };
  return sealEnvelope('accept', body, signer.seed);
}

/**
 * Decodes and checks a scanned accept: well formed, validly signed, not your own, and
 * answering exactly `offerBytes`.
 */
export function parseAccept(
  input: string | Uint8Array,
  offerBytes: Uint8Array,
  myPublicKey: Uint8Array,
): ParsedOffer {
  const envelope =
    typeof input === 'string' ? decodeEnvelope(input, 'accept') : parseEnvelopeBytes(input);
  if (envelope.type !== 'accept') throw new DuelCodeError('malformed');
  const party = checkParty(envelope, acceptBodySchema, myPublicKey);
  const { offerHash } = envelope.body as { offerHash: Uint8Array };
  if (!equalBytes(offerHash, hashBytes(offerBytes))) throw new DuelCodeError('wrong-duel');
  return { envelope, party };
}

/**
 * The duel id: the first 16 bytes of `sha256(cbor(["samizdat/v1/duel-id", offer, accept]))`
 * over the exact envelope bytes, so both phones derive it and both nonces feed into it.
 */
export function deriveDuelId(offerBytes: Uint8Array, acceptBytes: Uint8Array): Uint8Array {
  const input: CborValue = ['samizdat/v1/duel-id', offerBytes, acceptBytes];
  return sha256(encodeCanonical(input)).slice(0, DUEL_ID_LENGTH);
}

/** The duel id in base32, grouped like fingerprints: `XXXX-XXXX-…-XX`. */
export function formatDuelId(duelId: Uint8Array): string {
  return base32nopad
    .encode(duelId)
    .match(/.{1,4}/g)!
    .join('-');
}
