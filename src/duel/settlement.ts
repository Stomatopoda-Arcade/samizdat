import { z } from 'zod';

import { PUBLIC_KEY_LENGTH, publicKeyFromSeed } from '@/crypto/sign';

import { bytesSchema } from './deck';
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
import { DUEL_ID_LENGTH } from './handshake';

export const resultBodySchema = z.strictObject({
  duelId: bytesSchema(DUEL_ID_LENGTH),
  winner: bytesSchema(PUBLIC_KEY_LENGTH),
  loser: bytesSchema(PUBLIC_KEY_LENGTH),
  /** Milliseconds since the epoch on the winner's phone. Informational only. */
  ts: z.number().int().nonnegative(),
});

export type ResultBody = z.infer<typeof resultBodySchema>;

export const countersignBodySchema = z.strictObject({
  resultHash: bytesSchema(32),
});

function decode(input: string | Uint8Array, type: Envelope['type']): Envelope {
  const envelope = typeof input === 'string' ? decodeEnvelope(input) : parseEnvelopeBytes(input);
  if (envelope.type !== type) {
    // A scanned result while waiting for a countersignature means both players declared a win.
    if (type === 'countersign' && envelope.type === 'result') {
      throw new DuelCodeError('both-claim-win');
    }
    throw new DuelCodeError('malformed');
  }
  return envelope;
}

/** The winner's signed result. Returns envelope bytes. */
export function buildResult(
  seed: Uint8Array,
  duelId: Uint8Array,
  loser: Uint8Array,
  ts: number,
): Uint8Array {
  const body = { duelId, winner: publicKeyFromSeed(seed), loser, ts: Math.max(0, Math.floor(ts)) };
  return sealEnvelope('result', body, seed);
}

export interface ResultContext {
  duelId: Uint8Array;
  myPublicKey: Uint8Array;
  opponentPublicKey: Uint8Array;
}

/**
 * Checks a scanned result on the loser's phone: it is for this duel, names the scanning player
 * as the loser and the opponent as the winner, and is signed by the opponent.
 */
export function parseResult(
  input: string | Uint8Array,
  context: ResultContext,
): { envelope: Envelope; body: ResultBody } {
  const envelope = decode(input, 'result');
  return { envelope, body: checkResult(envelope, context) };
}

/** The checks of `parseResult`, on an already decoded envelope. */
export function checkResult(envelope: Envelope, context: ResultContext): ResultBody {
  const parsed = resultBodySchema.safeParse(envelope.body);
  if (!parsed.success) throw new DuelCodeError('malformed');
  const body = parsed.data;
  if (!equalBytes(body.duelId, context.duelId)) throw new DuelCodeError('wrong-duel');
  if (equalBytes(body.winner, context.myPublicKey)) throw new DuelCodeError('both-claim-win');
  if (
    !equalBytes(body.loser, context.myPublicKey) ||
    !equalBytes(body.winner, context.opponentPublicKey)
  ) {
    throw new DuelCodeError('wrong-duel');
  }
  verifyEnvelope(envelope, body.winner);
  return body;
}

/** The loser's countersignature over the exact result bytes. Returns envelope bytes. */
export function buildCountersign(seed: Uint8Array, resultBytes: Uint8Array): Uint8Array {
  return sealEnvelope('countersign', { resultHash: hashBytes(resultBytes) }, seed);
}

/**
 * Checks a scanned countersignature on the winner's phone: it is over the winner's own result
 * bytes and signed by the loser's key from the handshake.
 */
export function parseCountersign(
  input: string | Uint8Array,
  resultBytes: Uint8Array,
  loserPublicKey: Uint8Array,
): Envelope {
  const envelope = decode(input, 'countersign');
  checkCountersign(envelope, resultBytes, loserPublicKey);
  return envelope;
}

export function checkCountersign(
  envelope: Envelope,
  resultBytes: Uint8Array,
  loserPublicKey: Uint8Array,
): void {
  const parsed = countersignBodySchema.safeParse(envelope.body);
  if (!parsed.success) throw new DuelCodeError('malformed');
  if (!equalBytes(parsed.data.resultHash, hashBytes(resultBytes))) {
    throw new DuelCodeError('wrong-duel', 'This countersignature is for a different result.');
  }
  verifyEnvelope(envelope, loserPublicKey);
}
