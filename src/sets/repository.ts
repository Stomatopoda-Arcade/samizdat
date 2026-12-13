import type { Db } from '@/db/types';

import type { Card, CardKind, SetManifest, Suit } from './schema';

export interface UniverseSummary {
  id: string;
  name: string;
  description: string | null;
  setCount: number;
}

export interface InstalledSet {
  id: string;
  version: string;
  name: string;
  universeId: string;
  contentHash: string;
  /** Directory name under the sets folder. */
  dir: string;
  installedAt: number;
  manifest: SetManifest;
}

export interface SetSummary {
  id: string;
  version: string;
  name: string;
  authors: string[];
  characterCount: number;
  aceCount: number;
}

export interface CardWithSet {
  setId: string;
  setName: string;
  universeId: string;
  universeName: string;
  /** Directory of the set's files, for resolving image paths. */
  dir: string;
  /** The suit frame image path declared by the set, if any. */
  frame: string | undefined;
  card: Card;
}

export interface SearchResult {
  setId: string;
  cardId: string;
  name: string;
  kind: CardKind;
  suit: Suit;
  setName: string;
  universeId: string;
  universeName: string;
}

/** Case folding for search: locale-independent and applied the same way to cards and queries. */
export function foldForSearch(text: string): string {
  return text.normalize('NFKC').toLowerCase();
}

export function manifestCards(manifest: SetManifest): Card[] {
  return [
    ...manifest.characters.map((c) => ({ kind: 'character' as const, ...c })),
    ...manifest.aces.map((a) => ({ kind: 'ace' as const, ...a })),
  ];
}

interface SetRow {
  id: string;
  version: string;
  name: string;
  universe_id: string;
  content_hash: string;
  dir: string;
  installed_at: number;
  manifest_json: string;
}

function toInstalledSet(row: SetRow): InstalledSet {
  return {
    id: row.id,
    version: row.version,
    name: row.name,
    universeId: row.universe_id,
    contentHash: row.content_hash,
    dir: row.dir,
    installedAt: row.installed_at,
    manifest: JSON.parse(row.manifest_json) as SetManifest,
  };
}

export async function listUniverses(db: Db): Promise<UniverseSummary[]> {
  return db.getAllAsync<UniverseSummary>(
    `SELECT u.id, u.name, u.description, COUNT(s.id) AS setCount
       FROM universes u JOIN sets s ON s.universe_id = u.id
      GROUP BY u.id
      ORDER BY u.name COLLATE NOCASE, u.id`,
  );
}

export async function getUniverse(db: Db, id: string): Promise<UniverseSummary | null> {
  return db.getFirstAsync<UniverseSummary>(
    `SELECT u.id, u.name, u.description, COUNT(s.id) AS setCount
       FROM universes u JOIN sets s ON s.universe_id = u.id
      WHERE u.id = ?
      GROUP BY u.id`,
    id,
  );
}

export async function listSets(db: Db, universeId: string): Promise<SetSummary[]> {
  const rows = await db.getAllAsync<SetRow>(
    'SELECT * FROM sets WHERE universe_id = ? ORDER BY name COLLATE NOCASE, id',
    universeId,
  );
  return rows.map((row) => {
    const manifest = JSON.parse(row.manifest_json) as SetManifest;
    return {
      id: row.id,
      version: row.version,
      name: row.name,
      authors: manifest.authors ?? [],
      characterCount: manifest.characters.length,
      aceCount: manifest.aces.length,
    };
  });
}

export async function getInstalledSet(db: Db, setId: string): Promise<InstalledSet | null> {
  const row = await db.getFirstAsync<SetRow>('SELECT * FROM sets WHERE id = ?', setId);
  return row ? toInstalledSet(row) : null;
}

/** The set's cards in manifest order. */
export async function listCards(db: Db, setId: string): Promise<Card[]> {
  const rows = await db.getAllAsync<{ json: string }>(
    'SELECT json FROM cards WHERE set_id = ? ORDER BY position',
    setId,
  );
  return rows.map((row) => JSON.parse(row.json) as Card);
}

/** Resolves a `setId/cardId` reference to the card and the set and universe it belongs to. */
export async function getCard(db: Db, setId: string, cardId: string): Promise<CardWithSet | null> {
  const row = await db.getFirstAsync<{
    json: string;
    set_name: string;
    universe_id: string;
    universe_name: string;
    dir: string;
    manifest_json: string;
  }>(
    `SELECT c.json, s.name AS set_name, s.universe_id, u.name AS universe_name, s.dir,
            s.manifest_json
       FROM cards c JOIN sets s ON s.id = c.set_id JOIN universes u ON u.id = s.universe_id
      WHERE c.set_id = ? AND c.card_id = ?`,
    setId,
    cardId,
  );
  if (!row) return null;
  const card = JSON.parse(row.json) as Card;
  const manifest = JSON.parse(row.manifest_json) as SetManifest;
  return {
    setId,
    setName: row.set_name,
    universeId: row.universe_id,
    universeName: row.universe_name,
    dir: row.dir,
    frame: manifest.frames?.[card.suit],
    card,
  };
}

/** Case-insensitive search by name or tag across every installed set. */
export async function searchCards(db: Db, query: string, limit = 200): Promise<SearchResult[]> {
  const needle = foldForSearch(query.trim());
  if (!needle) return [];
  return db.getAllAsync<SearchResult>(
    `SELECT c.set_id AS setId, c.card_id AS cardId, c.name, c.kind, c.suit,
            s.name AS setName, s.universe_id AS universeId, u.name AS universeName
       FROM cards c JOIN sets s ON s.id = c.set_id JOIN universes u ON u.id = s.universe_id
      WHERE instr(c.name_folded, ?) > 0 OR instr(c.tags_text, ?) > 0
      ORDER BY c.name_folded, s.name COLLATE NOCASE, c.card_id
      LIMIT ?`,
    needle,
    needle,
    limit,
  );
}

/** Directory names referenced by installed sets. */
export async function referencedDirs(db: Db): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ dir: string }>('SELECT dir FROM sets');
  return new Set(rows.map((r) => r.dir));
}

/**
 * Replaces a set's rows with a newly installed version and refreshes its universe's name and
 * description from it (the most recently installed set wins). Run inside a transaction.
 */
export async function writeSetRows(
  db: Db,
  set: { manifest: SetManifest; contentHash: string },
  dir: string,
  installedAt: number,
): Promise<void> {
  const { manifest } = set;
  const previous = await getInstalledSet(db, manifest.id);
  await db.runAsync(
    `INSERT INTO universes (id, name, description) VALUES (?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, description = excluded.description`,
    manifest.universe.id,
    manifest.universe.name,
    manifest.universe.description ?? null,
  );
  await db.runAsync('DELETE FROM cards WHERE set_id = ?', manifest.id);
  await db.runAsync('DELETE FROM sets WHERE id = ?', manifest.id);
  await db.runAsync(
    `INSERT INTO sets (id, version, name, universe_id, content_hash, manifest_json, dir, installed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    manifest.id,
    manifest.version,
    manifest.name,
    manifest.universe.id,
    set.contentHash,
    JSON.stringify(manifest),
    dir,
    installedAt,
  );
  const cards = manifestCards(manifest);
  for (const [position, card] of cards.entries()) {
    await db.runAsync(
      `INSERT INTO cards (set_id, card_id, kind, suit, name, name_folded, tags_text, position, json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      manifest.id,
      card.id,
      card.kind,
      card.suit,
      card.name,
      foldForSearch(card.name),
      (card.tags ?? []).map(foldForSearch).join('\n'),
      position,
      JSON.stringify(card),
    );
  }
  // An upgrade may move a set to another universe; tidy the one it left.
  if (previous && previous.universeId !== manifest.universe.id) {
    await refreshUniverse(db, previous.universeId);
  }
}

/** Deletes a set's rows, and its universe's row if no set remains in it. Run inside a transaction. */
export async function deleteSetRows(db: Db, setId: string): Promise<InstalledSet | null> {
  const existing = await getInstalledSet(db, setId);
  if (!existing) return null;
  await db.runAsync('DELETE FROM cards WHERE set_id = ?', setId);
  await db.runAsync('DELETE FROM sets WHERE id = ?', setId);
  await refreshUniverse(db, existing.universeId);
  return existing;
}

/**
 * Drops a universe with no sets left, or takes its metadata from its most recently installed
 * remaining set.
 */
async function refreshUniverse(db: Db, universeId: string): Promise<void> {
  const latest = await db.getFirstAsync<{ manifest_json: string }>(
    'SELECT manifest_json FROM sets WHERE universe_id = ? ORDER BY installed_at DESC, id LIMIT 1',
    universeId,
  );
  if (!latest) {
    await db.runAsync('DELETE FROM universes WHERE id = ?', universeId);
    return;
  }
  const { universe } = JSON.parse(latest.manifest_json) as SetManifest;
  await db.runAsync(
    'UPDATE universes SET name = ?, description = ? WHERE id = ?',
    universe.name,
    universe.description ?? null,
    universeId,
  );
}

export async function getAppState(db: Db, key: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_state WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setAppState(db: Db, key: string, value: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO app_state (key, value) VALUES (?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    key,
    value,
  );
}
