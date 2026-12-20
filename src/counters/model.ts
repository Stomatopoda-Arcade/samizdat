import { SUITS, type Suit } from '@/sets/schema';

/**
 * Manual play counters: each suit's Character's Attack/Defense and the Leader's HP. They are
 * aids for the table only; nothing here reads or enforces the cards in play.
 */

export const LEADER_MAX = 20;

/** The rules cap a Character's total Attack and total Defense at 6. */
export const STAT_MAX = 6;

/** A Character whose card gives no stats has 0 Attack and 1 Defense. */
export const DEFAULT_SUIT: Readonly<SuitCounter> = { attack: 0, defense: 1 };

export type SuitStat = 'attack' | 'defense';

export interface SuitCounter {
  attack: number;
  defense: number;
}

export interface CounterState {
  leader: number;
  suits: Record<Suit, SuitCounter>;
}

/** Every suit at the default 0/1 and the Leader at full HP, as at the start of a duel. */
export function resetCounters(): CounterState {
  const suits = {} as Record<Suit, SuitCounter>;
  for (const suit of SUITS) suits[suit] = { ...DEFAULT_SUIT };
  return { leader: LEADER_MAX, suits };
}

export const FRESH_COUNTERS: Readonly<CounterState> = resetCounters();

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keeps a suit's Attack or Defense value between 0 and 6. */
export function clampSuitStat(value: number): number {
  return clamp(value, 0, STAT_MAX);
}

/** Adds `delta` to one suit's Attack or Defense, kept between 0 and 6. */
export function stepSuit(
  state: CounterState,
  suit: Suit,
  stat: SuitStat,
  delta: number,
): CounterState {
  const current = state.suits[suit];
  const next = clampSuitStat(current[stat] + delta);
  if (next === current[stat]) return state;
  return { ...state, suits: { ...state.suits, [suit]: { ...current, [stat]: next } } };
}

/** Adds `delta` to the Leader's HP, kept between 0 and 20. */
export function stepLeader(state: CounterState, delta: number): CounterState {
  const next = clamp(state.leader + delta, 0, LEADER_MAX);
  return next === state.leader ? state : { ...state, leader: next };
}
