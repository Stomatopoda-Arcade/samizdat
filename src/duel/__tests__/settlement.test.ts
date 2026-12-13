import { DuelCodeError, envelopeToText, hashBytes } from '../envelope';
import { buildCountersign, buildResult, parseCountersign, parseResult } from '../settlement';
import { player } from '@/test/duelFixtures';

function kindOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (e) {
    if (e instanceof DuelCodeError) return e.kind;
    throw e;
  }
  return undefined;
}

describe('settlement', () => {
  const winner = player('Winner');
  const loser = player('Loser');
  const duelId = new Uint8Array(16).fill(7);
  const loserContext = {
    duelId,
    myPublicKey: loser.publicKey,
    opponentPublicKey: winner.publicKey,
  };

  it('lets the loser confirm and the winner check the countersignature', () => {
    const resultBytes = buildResult(winner.seed, duelId, loser.publicKey, 1234);
    const result = parseResult(envelopeToText(resultBytes), loserContext);
    expect(result.body).toEqual({
      duelId,
      winner: winner.publicKey,
      loser: loser.publicKey,
      ts: 1234,
    });

    const counterBytes = buildCountersign(loser.seed, result.envelope.bytes);
    const counter = parseCountersign(envelopeToText(counterBytes), resultBytes, loser.publicKey);
    expect(counter.body).toEqual({ resultHash: hashBytes(resultBytes) });
  });

  it('rejects a result for another duel', () => {
    const text = envelopeToText(
      buildResult(winner.seed, new Uint8Array(16).fill(8), loser.publicKey, 1),
    );
    expect(kindOf(() => parseResult(text, loserContext))).toBe('wrong-duel');
  });

  it('rejects a result naming the scanning player as winner', () => {
    // Both players declared a win: the loser scans their own result.
    const own = envelopeToText(buildResult(loser.seed, duelId, winner.publicKey, 1));
    expect(kindOf(() => parseResult(own, loserContext))).toBe('both-claim-win');
    // The winner, waiting for a countersignature, scans the other player's result instead.
    const resultBytes = buildResult(winner.seed, duelId, loser.publicKey, 1);
    expect(kindOf(() => parseCountersign(own, resultBytes, loser.publicKey))).toBe(
      'both-claim-win',
    );
  });

  it('rejects a result from someone who is not the opponent', () => {
    const stranger = player('Stranger');
    const text = envelopeToText(buildResult(stranger.seed, duelId, loser.publicKey, 1));
    expect(kindOf(() => parseResult(text, loserContext))).toBe('wrong-duel');
  });

  it('rejects a countersignature over a different result', () => {
    const resultBytes = buildResult(winner.seed, duelId, loser.publicKey, 1);
    const other = buildResult(winner.seed, duelId, loser.publicKey, 2);
    const text = envelopeToText(buildCountersign(loser.seed, other));
    expect(kindOf(() => parseCountersign(text, resultBytes, loser.publicKey))).toBe('wrong-duel');
  });

  it('rejects a countersignature not signed by the loser', () => {
    const stranger = player('Stranger');
    const resultBytes = buildResult(winner.seed, duelId, loser.publicKey, 1);
    const text = envelopeToText(buildCountersign(stranger.seed, resultBytes));
    expect(kindOf(() => parseCountersign(text, resultBytes, loser.publicKey))).toBe(
      'bad-signature',
    );
  });
});
