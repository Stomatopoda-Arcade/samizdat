import type { Suit } from '@/sets/schema';

export const SUIT_SYMBOL: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export const SUIT_LABEL: Record<Suit, string> = {
  spades: 'Spades',
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
};

/** Default frame colors when a set provides no frame image. */
export function suitColor(suit: Suit, scheme: 'light' | 'dark'): string {
  const red = suit === 'hearts' || suit === 'diamonds';
  if (scheme === 'dark') return red ? '#FF6B6B' : '#E6E6E6';
  return red ? '#C62828' : '#1A1A1A';
}
