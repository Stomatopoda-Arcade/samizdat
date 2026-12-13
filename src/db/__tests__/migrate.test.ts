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

  it('migrates a v1 database to v2, keeping the profile and adding set tables', async () => {
    await migrate(db, MIGRATIONS.slice(0, 1));
    await db.runAsync(
      'INSERT INTO profile (id, display_name, public_key, created_at) VALUES (1, ?, ?, ?)',
      'Kept',
      new Uint8Array(32),
      0,
    );

    await expect(migrate(db, MIGRATIONS)).resolves.toBe(MIGRATIONS.length);

    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    );
    expect(tables.map((t) => t.name)).toEqual(
      expect.arrayContaining(['app_state', 'cards', 'profile', 'sets', 'universes']),
    );
    const row = await db.getFirstAsync<{ display_name: string }>(
      'SELECT display_name FROM profile',
    );
    expect(row?.display_name).toBe('Kept');
  });

  it('migrates a v2 database to v3, keeping sets and adding an empty decks table', async () => {
    await migrate(db, MIGRATIONS.slice(0, 2));
    await db.runAsync("INSERT INTO universes (id, name) VALUES ('u', 'U')");
    await db.runAsync(
      `INSERT INTO sets (id, version, name, universe_id, content_hash, manifest_json, dir, installed_at)
       VALUES ('s', '1.0.0', 'S', 'u', 'h', '{}', 'd', 0)`,
    );

    await expect(migrate(db, MIGRATIONS)).resolves.toBe(MIGRATIONS.length);

    const columns = await db.getAllAsync<{ name: string; notnull: number }>(
      "PRAGMA table_info('decks')",
    );
    expect(columns.map((c) => c.name)).toEqual([
      'id',
      'name',
      'leader_ref',
      'spades_ref',
      'hearts_ref',
      'diamonds_ref',
      'clubs_ref',
      'ace_spades_ref',
      'ace_hearts_ref',
      'ace_diamonds_ref',
      'ace_clubs_ref',
      'created_at',
      'updated_at',
    ]);
    // Every slot reference is nullable, so incomplete decks can be saved.
    expect(columns.filter((c) => c.name.endsWith('_ref')).every((c) => c.notnull === 0)).toBe(true);
    expect(await db.getAllAsync('SELECT * FROM decks')).toEqual([]);
    expect(await db.getFirstAsync<{ id: string }>('SELECT id FROM sets')).toEqual({ id: 's' });
  });

  it('constrains card kinds and suits', async () => {
    await migrate(db, MIGRATIONS);
    await db.runAsync("INSERT INTO universes (id, name) VALUES ('u', 'U')");
    await db.runAsync(
      `INSERT INTO sets (id, version, name, universe_id, content_hash, manifest_json, dir, installed_at)
       VALUES ('s', '1.0.0', 'S', 'u', 'h', '{}', 'd', 0)`,
    );
    const insert = (kind: string, suit: string) =>
      db.runAsync(
        `INSERT INTO cards (set_id, card_id, kind, suit, name, name_folded, tags_text, position, json)
         VALUES ('s', ?, ?, ?, 'n', 'n', '', 0, '{}')`,
        `${kind}-${suit}`,
        kind,
        suit,
      );
    await expect(insert('character', 'hearts')).resolves.toBeDefined();
    await expect(insert('joker', 'hearts')).rejects.toThrow();
    await expect(insert('ace', 'stars')).rejects.toThrow();
  });

  it('rejects out-of-order migration lists', async () => {
    await expect(migrate(db, [{ version: 2, async up() {} }])).rejects.toThrow('expected 1');
  });

  it('refuses a database newer than the app', async () => {
    await db.execAsync('PRAGMA user_version = 99');
    await expect(migrate(db, MIGRATIONS)).rejects.toThrow('newer than this app supports');
  });
});
