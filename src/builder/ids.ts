import { randomBytes } from '@noble/hashes/utils.js';

import { LIMITS, type CardKind } from '@/sets/schema';

// 32 lowercase letters and digits, without the lookalikes 0/o and 1/l.
const ALPHABET = '23456789abcdefghijkmnpqrstuvwxyz';

export function randomId(length: number): string {
  return [...randomBytes(length)].map((byte) => ALPHABET[byte & 31]).join('');
}

const SUFFIX_LENGTH = 6;

function slug(name: string, maxLength: number): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, maxLength)
    .replace(/^-+|-+$/g, '');
}

/**
 * A new set or universe id: its name as a slug, plus random characters so that two authors who
 * choose the same name don't replace each other's sets. It never changes afterwards.
 */
export function newNamedId(kind: 'set' | 'universe', name: string): string {
  const base = slug(name, LIMITS.idLength - SUFFIX_LENGTH - 1) || kind;
  return `${base}-${randomId(SUFFIX_LENGTH)}`;
}

/** A new card id. Random, so it stays the same when the card is renamed or changes suit. */
export function newCardId(kind: CardKind): string {
  return `${kind}-${randomId(8)}`;
}
