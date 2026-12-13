import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import type { LoadedSet } from '@/sets/archive';
import { contentHash } from '@/sets/hash';
import { MANIFEST_PATH, type SetManifestInput } from '@/sets/schema';
import { validateManifest } from '@/sets/validate';

import { json, manifest } from './setFixtures';
import { openTestDb, type TestDb } from './nodeSqlite';

export async function openMigratedDb(): Promise<TestDb> {
  const db = openTestDb();
  await migrate(db, MIGRATIONS);
  return db;
}

/** A validated in-memory set built from manifest overrides, with a hash that tracks its content. */
export function loadedSet(overrides: Partial<SetManifestInput> = {}, hash?: string): LoadedSet {
  const result = validateManifest(manifest(overrides));
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  const files = new Map([[MANIFEST_PATH, json(manifest(overrides))]]);
  return { manifest: result.manifest, files, contentHash: hash ?? contentHash(files) };
}
