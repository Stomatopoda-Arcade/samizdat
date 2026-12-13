import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import { createIdentity } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import * as memory from '@/test/memorySecureStore';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const mockDb: { current: TestDb | null } = { current: null };
jest.mock('@/db', () => ({ getDb: async () => mockDb.current }));
jest.mock('@/sets/expoStorage', () => ({
  expoSetStorage: new (require('@/test/memorySetStorage').MemorySetStorage)(),
}));
// The first-run demo install is covered by library.test.tsx; here it fails quietly.
jest.mock('@/sets/demoAsset', () => ({
  loadDemoSetBytes: async () => {
    throw new Error('no demo in this test');
  },
}));

const SECTIONS = ['Library', 'Decks', 'Duel', 'Ledger', 'Rules', 'Profile'];

async function launch(initialUrl = '/') {
  useIdentityStore.setState({ status: 'loading', identity: null, loadError: null });
  await renderRouter('./app', { initialUrl });
  await waitFor(() => expect(useIdentityStore.getState().status).toBe('ready'));
  await screen.findByText(
    /Create a new ID|not available yet|Fingerprint|Confirm passphrase|Your library is empty|No decks yet|Quick reference/,
  );
}

beforeEach(async () => {
  memory.reset();
  mockDb.current = openTestDb();
  await migrate(mockDb.current, MIGRATIONS);
});

afterEach(() => mockDb.current?.close());

describe('first launch', () => {
  it('shows only the setup flow, with create and restore options', async () => {
    await launch();
    expect(screen.getByText('Create a new ID')).toBeOnTheScreen();
    expect(screen.getByText('Restore from a backup')).toBeOnTheScreen();
    expect(screen.queryByText('Library')).toBeNull();
  });

  it.each(['/profile', '/decks', '/profile/export'])('does not reach %s', async (url) => {
    await launch(url);
    expect(screen.getByText('Create a new ID')).toBeOnTheScreen();
    expect(screen.queryByText('Fingerprint')).toBeNull();
  });

  it('creates an ID with inline validation and lands in the tabs', async () => {
    await launch();
    await fireEvent.press(screen.getByText('Create a new ID'));
    const input = await screen.findByLabelText('Display name');

    await fireEvent.press(screen.getByText('Create ID'));
    expect(await screen.findByText('A name is required.')).toBeOnTheScreen();

    await fireEvent.changeText(input, 'x'.repeat(33));
    await fireEvent.press(screen.getByText('Create ID'));
    expect(await screen.findByText('Names can be at most 32 characters.')).toBeOnTheScreen();

    await fireEvent.changeText(input, '  Ada  ');
    await fireEvent.press(screen.getByText('Create ID'));

    expect(await screen.findByText('Your library is empty.')).toBeOnTheScreen();
    expect(useIdentityStore.getState().identity?.displayName).toBe('Ada');
  });

  it('offers restore from backup', async () => {
    await launch();
    await fireEvent.press(screen.getByText('Restore from a backup'));
    expect(await screen.findByText('Choose backup file')).toBeOnTheScreen();
  });
});

describe('with an ID', () => {
  let fingerprint: string;

  beforeEach(async () => {
    fingerprint = (await createIdentity(mockDb.current!, 'Ada')).fingerprint;
  });

  it('opens directly to the primary navigation', async () => {
    await launch();
    expect(screen.getByText('Your library is empty.')).toBeOnTheScreen();
    expect(screen.queryByText('Create a new ID')).toBeNull();
  });

  it('reaches every section', async () => {
    await launch();
    for (const section of SECTIONS) {
      await fireEvent.press(screen.getAllByText(section).at(-1)!);
      if (section === 'Profile') {
        expect(await screen.findByText('Fingerprint')).toBeOnTheScreen();
      } else if (section === 'Library') {
        expect(await screen.findByText('Your library is empty.')).toBeOnTheScreen();
      } else if (section === 'Decks') {
        expect(await screen.findByText(/No decks yet/)).toBeOnTheScreen();
      } else if (section === 'Rules') {
        expect(await screen.findByText('Quick reference')).toBeOnTheScreen();
      } else if (section === 'Duel') {
        expect(await screen.findByText('Start a duel')).toBeOnTheScreen();
      } else {
        expect(await screen.findByText(/No duels yet/)).toBeOnTheScreen();
      }
    }
  });

  it('shows name and fingerprint, never the private key, and nudges to back up', async () => {
    await launch('/profile');
    expect(screen.getByText('Ada')).toBeOnTheScreen();
    expect(screen.getByText(fingerprint)).toBeOnTheScreen();
    expect(screen.getByText(/haven't exported a backup/)).toBeOnTheScreen();

    const seed = [...memory.store.values()][0]!;
    expect(JSON.stringify(screen.toJSON())).not.toContain(seed);
  });

  it('renames and keeps the fingerprint', async () => {
    await launch('/profile');
    await fireEvent.press(screen.getByText('Change name'));
    await fireEvent.changeText(screen.getByLabelText('Display name'), 'Grace');
    await fireEvent.press(screen.getByText('Save'));

    expect(await screen.findByText('Grace')).toBeOnTheScreen();
    expect(screen.getByText(fingerprint)).toBeOnTheScreen();
  });

  it('blocks a short or mismatched export passphrase', async () => {
    await launch('/profile/export');
    const [pass, confirm] = [
      screen.getByLabelText('Passphrase (at least 12 characters)'),
      screen.getByLabelText('Confirm passphrase'),
    ];

    await fireEvent.changeText(pass, 'short');
    await fireEvent.changeText(confirm, 'short');
    await fireEvent.press(screen.getAllByText('Export backup').at(-1)!);
    expect(
      await screen.findByText('The passphrase must be at least 12 characters.'),
    ).toBeOnTheScreen();

    await fireEvent.changeText(pass, 'long enough passphrase');
    await fireEvent.changeText(confirm, 'different passphrase!');
    await fireEvent.press(screen.getAllByText('Export backup').at(-1)!);
    expect(
      await screen.findByText("The passphrases don't match. Enter them again."),
    ).toBeOnTheScreen();
  });
});
