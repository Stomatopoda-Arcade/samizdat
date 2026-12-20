import type { Suit } from '@/sets/schema';

export { SUIT_LABEL, SUIT_SYMBOL } from '@/sets/suits';

/** Default frame colors when a set provides no frame image. */
export function suitColor(suit: Suit, scheme: 'light' | 'dark'): string {
  const red = suit === 'hearts' || suit === 'diamonds';
  if (scheme === 'dark') return red ? '#FF6B6B' : '#E6E6E6';
  return red ? '#C62828' : '#1A1A1A';
}
