import { openTestDb, type TestDb } from '@/test/nodeSqlite';

import { getSchemaVersion, migrate } from '../migrate';
import { MIGRATIONS } from '../migrations';
import type { Migration } from '../types';

describe('migrate', () => {
  let db: TestDb;

  beforeEach(() => {
    db = openTestDb();
  });

  afterEach(() => {
    db.close();
  });

  it('migrates a fresh database to the latest version with a profile table', async () => {
    expect(await getSchemaVersion(db)).toBe(0);

    await migrate(db, MIGRATIONS);

    expect(await getSchemaVersion(db)).toBe(MIGRATIONS.length);
    const columns = await db.getAllAsync<{ name: string }>("PRAGMA table_info('profile')");
    expect(columns.map((c) => c.name)).toEqual([
      'id',
      'display_name',
      'public_key',
      'created_at',
      'backup_exported_at',
    ]);
  });

  it('allows only a single profile row', async () => {
    await migrate(db, MIGRATIONS);
    await db.runAsync(
      'INSERT INTO profile (id, display_name, public_key, created_at) VALUES (1, ?, ?, ?)',
      'A',
      new Uint8Array(32),
      0,
    );
    await expect(
      db.runAsync(
        'INSERT INTO profile (id, display_name, public_key, created_at) VALUES (2, ?, ?, ?)',
        'B',
        new Uint8Array(32),
        0,
      ),
    ).rejects.toThrow();
  });

  it('is a no-op when re-run', async () => {
    await migrate(db, MIGRATIONS);
    await db.runAsync(
      'INSERT INTO profile (id, display_name, public_key, created_at) VALUES (1, ?, ?, ?)',
      'Kept',
      new Uint8Array(32),
      0,
    );

    await expect(migrate(db, MIGRATIONS)).resolves.toBe(MIGRATIONS.length);

    expect(await getSchemaVersion(db)).toBe(MIGRATIONS.length);
    const row = await db.getFirstAsync<{ display_name: string }>(
      'SELECT display_name FROM profile',
    );
    expect(row?.display_name).toBe('Kept');
  });

  it('applies only migrations newer than the stored version', async () => {
    const applied: number[] = [];
    const migrations: Migration[] = [1, 2, 3].map((version) => ({
      version,
      async up() {
        applied.push(version);
      },
    }));

    await migrate(db, migrations.slice(0, 2));
    await migrate(db, migrations);

    expect(applied).toEqual([1, 2, 3]);
    expect(await getSchemaVersion(db)).toBe(3);
  });

  it('rolls back a failing migration, including the version bump', async () => {
    const migrations: Migration[] = [
      {
        version: 1,
        async up(d) {
          await d.execAsync('CREATE TABLE t (x INTEGER)');
          throw new Error('boom');
        },
      },
    ];

    await expect(migrate(db, migrations)).rejects.toThrow('boom');

    expect(await getSchemaVersion(db)).toBe(0);
    const table = await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 't'");
    expect(table).toBeNull();
  });

  it('rejects out-of-order migration lists', async () => {
    await expect(migrate(db, [{ version: 2, async up() {} }])).rejects.toThrow('expected 1');
  });

  it('refuses a database newer than the app', async () => {
    await db.execAsync('PRAGMA user_version = 99');
    await expect(migrate(db, MIGRATIONS)).rejects.toThrow('newer than this app supports');
  });
});
