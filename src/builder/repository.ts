import { randomUUID } from 'expo-crypto';

import type { Db } from '@/db/types';

import type { Draft, DraftContent } from './draft';

interface DraftRow {
  id: string;
  draft_json: string;
  released_version: string | null;
  released_hash: string | null;
  created_at: number;
  updated_at: number;
}

const toDraft = (row: DraftRow): Draft => ({
  id: row.id,
  content: JSON.parse(row.draft_json) as DraftContent,
  releasedVersion: row.released_version,
  releasedHash: row.released_hash,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** A new draft, not saved yet. Its id also names its image directory. */
export function buildDraft(
  content: DraftContent,
  released: { version: string; hash: string } | null = null,
  now = Date.now(),
): Draft {
  return {
    id: randomUUID(),
    content,
    releasedVersion: released?.version ?? null,
    releasedHash: released?.hash ?? null,
    createdAt: now,
    updatedAt: now,
  };
}

/** Saves a new draft. Fails if the set already has one. */
export async function insertDraft(db: Db, draft: Draft): Promise<Draft> {
  await db.runAsync(
    `INSERT INTO set_drafts
       (id, set_id, draft_json, released_version, released_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    draft.id,
    draft.content.setId,
    JSON.stringify(draft.content),
    draft.releasedVersion,
    draft.releasedHash,
    draft.createdAt,
    draft.updatedAt,
  );
  return draft;
}

export async function getDraft(db: Db, id: string): Promise<Draft | null> {
  const row = await db.getFirstAsync<DraftRow>('SELECT * FROM set_drafts WHERE id = ?', id);
  return row ? toDraft(row) : null;
}

export async function getDraftForSet(db: Db, setId: string): Promise<Draft | null> {
  const row = await db.getFirstAsync<DraftRow>('SELECT * FROM set_drafts WHERE set_id = ?', setId);
  return row ? toDraft(row) : null;
}

/** Every draft, the most recently edited first. */
export async function listDrafts(db: Db): Promise<Draft[]> {
  const rows = await db.getAllAsync<DraftRow>(
    'SELECT * FROM set_drafts ORDER BY updated_at DESC, id',
  );
  return rows.map(toDraft);
}

export async function countDrafts(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM set_drafts');
  return row?.n ?? 0;
}

async function requireChange(result: Promise<{ changes: number }>): Promise<void> {
  if ((await result).changes === 0) throw new Error('This draft no longer exists.');
}

export async function saveContent(
  db: Db,
  id: string,
  content: DraftContent,
  now = Date.now(),
): Promise<void> {
  await requireChange(
    db.runAsync(
      'UPDATE set_drafts SET draft_json = ?, updated_at = ? WHERE id = ?',
      JSON.stringify(content),
      now,
      id,
    ),
  );
}

export async function recordRelease(
  db: Db,
  id: string,
  version: string,
  hash: string,
): Promise<void> {
  await requireChange(
    db.runAsync(
      'UPDATE set_drafts SET released_version = ?, released_hash = ? WHERE id = ?',
      version,
      hash,
      id,
    ),
  );
}

export async function deleteDraftRow(db: Db, id: string): Promise<void> {
  await db.runAsync('DELETE FROM set_drafts WHERE id = ?', id);
}
