import { sha256 } from '@noble/hashes/sha2.js';
import { z } from 'zod';

import { decodeCanonical, encodeCanonical, signingDomain } from '@/crypto/encoding';
import { PUBLIC_KEY_LENGTH } from '@/crypto/sign';
import { SLOT_IDS, type DeckSlots } from '@/decks/slots';
import { bytesSchema, SET_HASH_LENGTH, type DeckSnapshot } from '@/duel/deck';
import { DUEL_ID_LENGTH } from '@/duel/handshake';
import { hexToBytes, bytesToHex } from '@noble/hashes/utils.js';
import { parseCardRef } from '@/sets/schema';

/**
 * A ledger entry, version 1. The body is stored and hashed as canonical CBOR, so this format is
 * a compatibility contract between app versions (backups move it between devices): never
 * change it in place.
 */

export const LEDGER_ENTRY_VERSION = 1;
export const LEDGER_SIGNING_DOMAIN = signingDomain('ledger-entry');
export const HASH_LENGTH = 32;
/** The `prev` of the first entry. */
export const GENESIS_HASH = new Uint8Array(HASH_LENGTH);

export const OUTCOMES = ['win', 'loss'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const STATUSES = ['confirmed', 'unconfirmed'] as const;
export type EntryStatus = (typeof STATUSES)[number];

const refSchema = z.string().refine((ref) => parseCardRef(ref) !== null, 'not a card reference');
const deckRefsSchema = z.array(refSchema).length(SLOT_IDS.length);
const setsSchema = z.array(
  z.tuple([z.string().min(1), z.string().min(1), bytesSchema(SET_HASH_LENGTH)]),
);
const anyBytes = z.custom<Uint8Array>((value) => value instanceof Uint8Array);

export const entryBodySchema = z.strictObject({
  v: z.literal(LEDGER_ENTRY_VERSION),
  seq: z.number().int().min(1),
  prev: bytesSchema(HASH_LENGTH),
  /** Free play only, for now. Universe ledgers are planned and will use another mode. */
  mode: z.literal('free-play'),
  /** Reserved for universe ledgers; always null in free play. */
  universe: z.null(),
  duelId: bytesSchema(DUEL_ID_LENGTH),
  outcome: z.enum(OUTCOMES),
  status: z.enum(STATUSES),
  me: bytesSchema(PUBLIC_KEY_LENGTH),
  opponent: z.strictObject({ pk: bytesSchema(PUBLIC_KEY_LENGTH), name: z.string() }),
  decks: z.strictObject({ mine: deckRefsSchema, theirs: deckRefsSchema }),
  sets: z.strictObject({ mine: setsSchema, theirs: setsSchema }),
  /** The exact offer and accept envelopes of the handshake. */
  offer: anyBytes,
  accept: anyBytes,
  /** The winner's result envelope: on confirmed entries, and on unconfirmed wins that showed one. */
  result: anyBytes.optional(),
  /** The loser's countersignature envelope, on confirmed entries only. */
  countersign: anyBytes.optional(),
  /** Milliseconds since the epoch on this phone. */
  recordedAt: z.number().int().nonnegative(),
});

export type EntryBody = z.infer<typeof entryBodySchema>;

/** What a settlement provides; the chain fields are added when it is appended. */
export interface NewEntry {
  duelId: Uint8Array;
  outcome: Outcome;
  status: EntryStatus;
  me: Uint8Array;
  opponent: { publicKey: Uint8Array; displayName: string };
  decks: { mine: DeckSnapshot; theirs: DeckSnapshot };
  offer: Uint8Array;
  accept: Uint8Array;
  result?: Uint8Array;
  countersign?: Uint8Array;
  recordedAt: number;
}

function refsOf(deck: DeckSnapshot): string[] {
  return SLOT_IDS.map((id) => {
    const ref = deck.slots[id];
    if (!ref) throw new Error(`Deck slot ${id} is empty`);
    return ref;
  });
}

function setsOf(deck: DeckSnapshot): [string, string, Uint8Array][] {
  return deck.sets.map((s) => [s.id, s.version, hexToBytes(s.hash)]);
}

export function buildEntryBody(entry: NewEntry, seq: number, prev: Uint8Array): EntryBody {
  if (entry.status === 'confirmed' && (!entry.result || !entry.countersign)) {
    throw new Error('A confirmed entry needs the result and the countersignature');
  }
  const body: EntryBody = {
    v: LEDGER_ENTRY_VERSION,
    seq,
    prev,
    mode: 'free-play',
    universe: null,
    duelId: entry.duelId,
    outcome: entry.outcome,
    status: entry.status,
    me: entry.me,
    opponent: { pk: entry.opponent.publicKey, name: entry.opponent.displayName },
    decks: { mine: refsOf(entry.decks.mine), theirs: refsOf(entry.decks.theirs) },
    sets: { mine: setsOf(entry.decks.mine), theirs: setsOf(entry.decks.theirs) },
    offer: entry.offer,
    accept: entry.accept,
    recordedAt: Math.max(0, Math.floor(entry.recordedAt)),
  };
  if (entry.result) body.result = entry.result;
  if (entry.countersign) body.countersign = entry.countersign;
  return body;
}

export function encodeEntryBody(body: EntryBody): Uint8Array {
  return encodeCanonical(body);
}

/** Decodes and validates stored body bytes, or returns null if they are not a valid entry. */
export function decodeEntryBody(bytes: Uint8Array): EntryBody | null {
  try {
    const parsed = entryBodySchema.safeParse(decodeCanonical(bytes));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function hashEntryBody(bytes: Uint8Array): Uint8Array {
  return sha256(bytes);
}

/** A deck of an entry, as a snapshot. */
export function entryDeck(refs: readonly string[], sets: EntryBody['sets']['mine']): DeckSnapshot {
  const slots = Object.fromEntries(SLOT_IDS.map((id, i) => [id, refs[i] ?? null])) as DeckSlots;
  return {
    slots,
    sets: sets.map(([id, version, hash]) => ({ id, version, hash: bytesToHex(hash) })),
  };
}
