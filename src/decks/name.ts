export const DECK_NAME_MAX_LENGTH = 40;

export type DeckNameResult = { ok: true; name: string } | { ok: false; error: string };

/** Trims a deck name and checks it is 1–40 characters long. */
export function checkDeckName(input: string): DeckNameResult {
  const name = input.trim();
  const length = Array.from(name).length;
  if (length === 0) return { ok: false, error: 'A deck name is required.' };
  if (length > DECK_NAME_MAX_LENGTH) {
    return { ok: false, error: `Deck names can be at most ${DECK_NAME_MAX_LENGTH} characters.` };
  }
  return { ok: true, name };
}

/** Keeps at most `max` characters (code points), trimming any trailing space left behind. */
function truncate(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : chars.slice(0, max).join('').trimEnd();
}

/**
 * The name for a copy of a deck: `<name> (copy)`, or `<name> (copy 2)`, `(copy 3)`… when that
 * is taken. The base name is shortened if needed so the result stays within the length limit.
 */
export function duplicateDeckName(name: string, taken: Iterable<string>): string {
  const used = new Set(Array.from(taken, (n) => n.toLowerCase()));
  for (let n = 1; ; n++) {
    const suffix = n === 1 ? ' (copy)' : ` (copy ${n})`;
    const base = truncate(name.trim(), DECK_NAME_MAX_LENGTH - Array.from(suffix).length);
    const candidate = `${base}${suffix}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}

/** A name for a new deck: `New deck`, or `New deck 2`, `New deck 3`… when that is taken. */
export function newDeckName(taken: Iterable<string>): string {
  const used = new Set(Array.from(taken, (n) => n.toLowerCase()));
  for (let n = 1; ; n++) {
    const candidate = n === 1 ? 'New deck' : `New deck ${n}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}
