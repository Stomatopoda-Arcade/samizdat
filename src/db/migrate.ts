import type { Db, Migration } from './types';

export async function getSchemaVersion(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/**
 * Applies every migration newer than the database's `PRAGMA user_version`, each in its own
 * transaction together with the version bump. Running it again is a no-op.
 */
export async function migrate(db: Db, migrations: readonly Migration[]): Promise<number> {
  migrations.forEach((m, i) => {
    if (m.version !== i + 1) {
      throw new Error(`Migration at index ${i} has version ${m.version}, expected ${i + 1}`);
    }
  });

  let current = await getSchemaVersion(db);
  if (current > migrations.length) {
    throw new Error(
      `Database schema version ${current} is newer than this app supports (${migrations.length})`,
    );
  }

  for (const migration of migrations.slice(current)) {
    await db.withTransactionAsync(async () => {
      await migration.up(db);
      // PRAGMA does not accept bound parameters; the version is a checked integer.
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
    current = migration.version;
  }
  return current;
}
