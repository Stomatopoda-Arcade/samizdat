import type { Db } from '@/db/types';

import { readSetArchive, type LoadedSet } from './archive';
import { decideInstall, type InstallDecision } from './decision';
import { installSet } from './installer';
import { getInstalledSet, type InstalledSet } from './repository';
import { SUITS, type Suit } from './schema';
import type { SetStorage } from './storage';

/** A validated set and what installing it would do. Nothing has been written yet. */
export interface PreparedSetImport {
  set: LoadedSet;
  installed: InstalledSet | null;
  decision: InstallDecision;
}

/** Validates archive bytes fully and compares the set with the installed version, if any. */
export async function prepareSetImport(db: Db, bytes: Uint8Array): Promise<PreparedSetImport> {
  return prepareLoadedSet(db, readSetArchive(bytes));
}

/** Compares an already validated set with the installed version, if any. */
export async function prepareLoadedSet(db: Db, set: LoadedSet): Promise<PreparedSetImport> {
  const installed = await getInstalledSet(db, set.manifest.id);
  const incoming = { version: set.manifest.version, contentHash: set.contentHash };
  return { set, installed, decision: decideInstall(installed, incoming) };
}

/** Installs a prepared set. Identical content is never reinstalled. */
export async function commitSetImport(
  db: Db,
  storage: SetStorage,
  prepared: PreparedSetImport,
  options: { now?: number } = {},
): Promise<InstalledSet> {
  if (prepared.decision === 'identical' && prepared.installed) return prepared.installed;
  return installSet(db, storage, prepared.set, options);
}

/** Characters and Aces per suit, for the import summary. */
export function countsBySuit(set: LoadedSet): Record<Suit, { characters: number; aces: number }> {
  const counts = Object.fromEntries(SUITS.map((s) => [s, { characters: 0, aces: 0 }])) as Record<
    Suit,
    { characters: number; aces: number }
  >;
  for (const c of set.manifest.characters) counts[c.suit].characters++;
  for (const a of set.manifest.aces) counts[a.suit].aces++;
  return counts;
}
