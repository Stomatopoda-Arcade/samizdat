import { truncateSetHash, type SetVersion } from './deck';

export type SetMatch =
  /** Installed with the same content hash. */
  | 'same'
  /** Installed, but a different version or content: card text may differ. */
  | 'different'
  /** Not installed: the opponent's cards from it are unavailable. */
  | 'missing';

export interface SetComparison {
  /** The opponent's set, as they have it. */
  set: SetVersion;
  match: SetMatch;
  /** What is installed locally, when it is. */
  installed: { name: string; version: string } | null;
}

export interface InstalledSetInfo {
  name: string;
  version: string;
  contentHash: string;
}

/** Compares each set an opponent's deck uses with the locally installed sets. */
export function compareSets(
  theirs: readonly SetVersion[],
  lookup: (setId: string) => InstalledSetInfo | null,
): SetComparison[] {
  return theirs.map((set) => {
    const local = lookup(set.id);
    if (!local) return { set, match: 'missing', installed: null };
    const match =
      truncateSetHash(local.contentHash) === set.hash.toLowerCase() ? 'same' : 'different';
    return { set, match, installed: { name: local.name, version: local.version } };
  });
}

/** Only the comparisons that need a warning. */
export function setWarnings(comparisons: readonly SetComparison[]): SetComparison[] {
  return comparisons.filter((c) => c.match !== 'same');
}
