import type { EntryStatus, Outcome } from '@/ledger/entry';

export function outcomeLabel(outcome: Outcome, status: EntryStatus): string {
  const word = outcome === 'win' ? 'Win' : 'Loss';
  return status === 'confirmed' ? `${word} · confirmed` : `${word} · unconfirmed`;
}

export function formatDate(ms: number): string {
  return new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
