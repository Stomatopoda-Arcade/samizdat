import type { DeckEvaluation } from '@/decks/validate';

import { deckSetIds } from './deck';

/**
 * Why a deck can't be used in a duel, or null when it can: it must be complete, and all of
 * its cards must come from one set (free play's single-set rule, see design.md).
 */
export function duelDeckProblem(evaluation: DeckEvaluation<unknown>): string | null {
  if (!evaluation.complete) return 'Incomplete: only complete decks can be used in a duel.';
  const slots = Object.fromEntries(
    Object.entries(evaluation.slots).map(([id, result]) => [id, result.ref]),
  ) as Parameters<typeof deckSetIds>[0];
  const sets = deckSetIds(slots).length;
  if (sets !== 1) {
    return `Uses cards from ${sets} sets: a duel deck must use cards from a single set.`;
  }
  return null;
}
