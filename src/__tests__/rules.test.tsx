import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { migrate } from '@/db/migrate';
import { MIGRATIONS } from '@/db/migrations';
import { createIdentity } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import { contentsSections, RULES } from '@/rules';
import * as memory from '@/test/memorySecureStore';
import { openTestDb, type TestDb } from '@/test/nodeSqlite';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const mockDb: { current: TestDb | null } = { current: null };
jest.mock('@/db', () => ({ getDb: async () => mockDb.current }));
jest.mock('@/sets/expoStorage', () => ({
  expoSetStorage: new (require('@/test/memorySetStorage').MemorySetStorage)(),
}));
jest.mock('@/sets/demoAsset', () => ({
  loadDemoSetBytes: async () => {
    throw new Error('no demo in this test');
  },
}));

/** A table of contents row: its title followed by the row's chevron. */
const entry = (title: string) => `${title} ›`;

async function launch(initialUrl = '/rules') {
  useIdentityStore.setState({ status: 'loading', identity: null, loadError: null });
  await renderRouter('./app', { initialUrl });
  await waitFor(() => expect(useIdentityStore.getState().status).toBe('ready'));
  await screen.findByText(`Version ${RULES.version}`);
}

beforeEach(async () => {
  memory.reset();
  mockDb.current = openTestDb();
  await migrate(mockDb.current, MIGRATIONS);
  await createIdentity(mockDb.current, 'Ada');
});

afterEach(() => mockDb.current?.close());

describe('Rules tab', () => {
  it('shows the bundled rules version and table of contents', async () => {
    await launch();
    expect(screen.getByText('Samizdat Rules')).toBeOnTheScreen();
    for (const section of contentsSections()) {
      expect(screen.getByRole('button', { name: entry(section.title) })).toBeOnTheScreen();
    }
  });

  it('opens Combat Rules from the table of contents', async () => {
    await launch();
    await fireEvent.press(screen.getByRole('button', { name: entry('Combat Rules') }));
    expect(await screen.findByText(/Declare attackers:/)).toBeOnTheScreen();
    expect(screen.getByText(/damage greater than or equal to its total Defense/)).toBeOnTheScreen();
  });

  it('opens every table of contents entry', async () => {
    for (const section of contentsSections()) {
      await launch();
      await fireEvent.press(screen.getByRole('button', { name: entry(section.title) }));
      await waitFor(() => expect(screen.queryByText(`Version ${RULES.version}`)).toBeNull());
      expect(screen.queryByText(/doesn't exist/)).toBeNull();
    }
  });

  it('shows the quick reference on one screen', async () => {
    await launch();
    await fireEvent.press(screen.getByText('Quick reference'));
    for (const phase of [/^Ready:/, /^Draw:/, /^Main 1:/, /^Combat:/, /^Main 2:/]) {
      expect((await screen.findAllByText(phase)).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/once each per turn across both Main phases/)).toBeOnTheScreen();
    expect(screen.getByText(/1 Energy action:/)).toBeOnTheScreen();
    expect(screen.getByText(/1 Character action:/)).toBeOnTheScreen();
    expect(screen.getByText(/^Recruit:/)).toBeOnTheScreen();
    expect(screen.getByText(/3 of a kind .* same-suit straight of 3/)).toBeOnTheScreen();
  });
});
