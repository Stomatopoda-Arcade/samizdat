import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import { createIdentity } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import { DEMO_SET_ID } from '@/sets/demo';
import { resetLibraryStart, useLibraryStore } from '@/sets/library';
import { getInstalledSet, setAppState } from '@/sets/repository';
import { SUITS } from '@/sets/schema';
import * as memory from '@/test/memorySecureStore';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';
import { ace, character, manifest, zipSet } from '@/test/setFixtures';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const mockDb: { current: TestDb | null } = { current: null };
jest.mock('@/db', () => ({ getDb: async () => mockDb.current }));

const mockStorage: { current: MemorySetStorage } = { current: null as never };
jest.mock('@/sets/expoStorage', () => ({
  get expoSetStorage() {
    return mockStorage.current;
  },
}));

const mockPicked: { next: Uint8Array | null } = { next: null };
jest.mock('@/sets/files', () => ({ pickSetFile: async () => mockPicked.next }));

const mockConfirm = jest.fn(async (..._args: unknown[]) => true);
jest.mock('@/ui/confirm', () => ({ confirm: (...args: unknown[]) => mockConfirm(...args) }));

// Stands in for the bundled demo.zip, which Metro (not Jest) loads.
const mockDemo = { version: '1.0.0' };
const demoZip = () =>
  zipSet(
    manifest({
      id: 'demo.underground-press',
      name: 'Underground Press',
      version: mockDemo.version,
      universe: { id: 'demo', name: 'Demo Universe', description: 'Where it starts.' },
    }),
  );
jest.mock('@/sets/demoAsset', () => ({ loadDemoSetBytes: async () => demoZip() }));

const pressSet = (version = '1.0.0', extra: object = {}) =>
  zipSet(
    manifest({
      id: 'press.core',
      name: 'Press Core',
      version,
      authors: ['Ada', 'Grace'],
      license: 'CC-BY-4.0',
      description: 'The core set.',
      universe: { id: 'press', name: 'The Press' },
      characters: SUITS.map((s) => ({
        ...character(s),
        name: `${s[0]!.toUpperCase()}${s.slice(1)} Printer`,
        baseAttack: 2,
        baseDefense: 1,
        tags: ['Night'],
      })),
      aces: SUITS.map((s) => ({
        ...ace(s),
        name: `${s} Raid`,
        timing: 'During combat.',
        tags: ['night'],
      })),
      ...extra,
    }),
  );

const tundraSet = () =>
  zipSet(
    manifest({
      id: 'tundra.base',
      name: 'Tundra Base',
      universe: { id: 'tundra', name: 'Tundra' },
      characters: SUITS.map((s) => ({ ...character(s), name: `${s} Walker`, tags: ['NIGHT'] })),
    }),
  );

async function launch(initialUrl = '/') {
  useIdentityStore.setState({ status: 'loading', identity: null, loadError: null });
  await renderRouter('./app', { initialUrl });
  await waitFor(() => expect(useIdentityStore.getState().status).toBe('ready'));
}

async function importFile(bytes: Uint8Array) {
  mockPicked.next = bytes;
  await fireEvent.press(await screen.findByText(/Choose a (set|different) file/));
}

beforeEach(async () => {
  memory.reset();
  mockConfirm.mockClear();
  mockConfirm.mockImplementation(async () => true);
  mockDb.current = await openMigratedDb();
  mockStorage.current = new MemorySetStorage();
  mockPicked.next = null;
  mockDemo.version = '1.0.0';
  resetLibraryStart();
  useLibraryStore.setState({ revision: 0, startError: null });
  await createIdentity(mockDb.current, 'Ada');
});

afterEach(() => mockDb.current?.close());

/** Launch as a returning user who already removed the demo set. */
async function skipDemo() {
  await setAppState(mockDb.current!, 'demo_set_offered', '1');
}

describe('first run', () => {
  it('installs the demo set once after identity setup', async () => {
    await launch();
    expect(await screen.findByText('Demo Universe')).toBeOnTheScreen();
    expect(await getInstalledSet(mockDb.current!, DEMO_SET_ID)).not.toBeNull();
  });

  it('does not reinstall the demo set on a later launch after it was removed', async () => {
    await launch();
    await screen.findByText('Demo Universe');
    await fireEvent.press(screen.getByText('Demo Universe'));
    await fireEvent.press(await screen.findByText('Underground Press'));
    await fireEvent.press(await screen.findByText('Remove set'));
    expect(await screen.findByText('Your library is empty.')).toBeOnTheScreen();

    resetLibraryStart();
    await launch();
    expect(await screen.findByText('Your library is empty.')).toBeOnTheScreen();
  });

  it('upgrades an installed demo set when the app bundles a newer version', async () => {
    await launch();
    await screen.findByText('Demo Universe');
    expect((await getInstalledSet(mockDb.current!, DEMO_SET_ID))?.version).toBe('1.0.0');

    mockDemo.version = '1.1.0';
    resetLibraryStart();
    const revision = useLibraryStore.getState().revision;
    await launch();
    await waitFor(() => expect(useLibraryStore.getState().revision).toBeGreaterThan(revision));
    expect((await getInstalledSet(mockDb.current!, DEMO_SET_ID))?.version).toBe('1.1.0');
  });

  it('lands in the Library with the demo set after creating an ID', async () => {
    memory.reset();
    mockDb.current = await openMigratedDb();
    await launch();
    await fireEvent.press(await screen.findByText('Create a new ID'));
    await fireEvent.changeText(await screen.findByLabelText('Display name'), 'Grace');
    await fireEvent.press(screen.getByText('Create ID'));
    expect(await screen.findByText('Demo Universe')).toBeOnTheScreen();
  });
});

describe('Library tab', () => {
  beforeEach(skipDemo);

  it('with no sets, explains how to import and offers import and the demo set', async () => {
    await launch();
    expect(await screen.findByText('Your library is empty.')).toBeOnTheScreen();
    expect(screen.getByText(/AirDrop, Nearby Share/)).toBeOnTheScreen();
    expect(screen.getByText('Import a set')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Install the demo set'));
    expect(await screen.findByText('Demo Universe')).toBeOnTheScreen();
    expect(screen.getByText('1 set')).toBeOnTheScreen();
    expect(screen.queryByText(/demo set/)).toBeNull();
  });

  it('lists one and then two universes with their set counts', async () => {
    await launch('/import');
    await importFile(pressSet());
    await fireEvent.press(await screen.findByText('Install'));
    await screen.findByText('Remove set');

    await launch();
    expect(await screen.findByText('The Press')).toBeOnTheScreen();
    expect(screen.getByText('1 set')).toBeOnTheScreen();

    await launch('/import');
    await importFile(tundraSet());
    await fireEvent.press(await screen.findByText('Install'));
    await screen.findByText('Remove set');
    await launch('/import');
    await importFile(zipSet(manifest({ id: 'press.extra', universe: { id: 'press', name: 'P' } })));
    await fireEvent.press(await screen.findByText('Install'));
    await screen.findByText('Remove set');

    await launch();
    expect(await screen.findByText('Tundra')).toBeOnTheScreen();
    expect(screen.getByText('2 sets')).toBeOnTheScreen();
    expect(screen.getByText('1 set')).toBeOnTheScreen();
    expect(screen.getByText('Reinstall the demo set')).toBeOnTheScreen();
  });
});

describe('browsing', () => {
  beforeEach(async () => {
    await skipDemo();
    await launch('/import');
    await importFile(pressSet());
    await fireEvent.press(await screen.findByText('Install'));
    await screen.findByText('Remove set');
  });

  it('opens a universe, then a set with its details and cards grouped by suit', async () => {
    await launch();
    await fireEvent.press(await screen.findByText('The Press'));
    expect(await screen.findByText('Press Core')).toBeOnTheScreen();
    expect(screen.getByText('Version 1.0.0 by Ada, Grace 4 Characters · 4 Aces')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Press Core'));
    expect(await screen.findByText('The core set.')).toBeOnTheScreen();
    expect(screen.getByText('CC-BY-4.0')).toBeOnTheScreen();
    expect(screen.getByText('Ada, Grace')).toBeOnTheScreen();
    expect(screen.getByText(/^[0-9a-f]{12}$/)).toBeOnTheScreen();
    for (const s of ['Spades', 'Hearts', 'Diamonds', 'Clubs']) {
      expect(screen.getByText(new RegExp(`${s}$`))).toBeOnTheScreen();
    }
    expect(screen.getAllByText('Character · 2 Attack / 1 Defense')).toHaveLength(4);
  });

  it('filters by suit and by card type', async () => {
    await launch('/set/press.core');
    await screen.findByText('Hearts Printer');
    await fireEvent.press(screen.getByLabelText('Hearts'));
    expect(screen.getByText('Hearts Printer')).toBeOnTheScreen();
    expect(screen.getByText('hearts Raid')).toBeOnTheScreen();
    expect(screen.queryByText('Spades Printer')).toBeNull();
    expect(screen.queryByText('clubs Raid')).toBeNull();

    await fireEvent.press(screen.getByText('Aces'));
    expect(screen.queryByText('Hearts Printer')).toBeNull();
    expect(screen.getByText('hearts Raid')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('All suits'));
    await fireEvent.press(screen.getByText('All cards'));
    expect(screen.getByText('Spades Printer')).toBeOnTheScreen();
  });

  it('shows Character details with labeled stats and abilities', async () => {
    await launch('/set/press.core');
    await fireEvent.press(await screen.findByText('Hearts Printer'));
    await screen.findByTestId('card-view');
    for (const label of [/^Tier 1/, /^Tier 2/, /^Tier 3/, /^Leader/]) {
      expect(screen.getByText(label)).toBeOnTheScreen();
    }
    expect(screen.getByText('Attack')).toBeOnTheScreen();
    expect(screen.getByText('Defense')).toBeOnTheScreen();
    expect(screen.getByText('1')).toBeOnTheScreen();
    expect(screen.getByText('Set · The Press')).toBeOnTheScreen();
    expect(screen.getByTestId('card-default-frame')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: /^Tier 2, / }));
    expect(screen.getByTestId('ability-modal')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('ability-modal')).toBeNull();
    expect(screen.getByTestId('card-view')).toBeOnTheScreen();
  });

  it('shows Ace details with effect and timing', async () => {
    await launch('/card/press.core/spades-ace');
    await screen.findByTestId('card-view');
    expect(screen.getByText(/Ace · Spades/)).toBeOnTheScreen();
    expect(screen.getByText(/^Effect/)).toBeOnTheScreen();
    expect(screen.getByText('Draw a card.')).toBeOnTheScreen();
    expect(screen.getByText('During combat.')).toBeOnTheScreen();
  });

  it('removes a set after confirmation, and its universe with it', async () => {
    await launch('/set/press.core');
    mockConfirm.mockImplementationOnce(async () => false);
    await fireEvent.press(await screen.findByText('Remove set'));
    expect(mockConfirm).toHaveBeenCalledWith(
      'Remove Press Core?',
      expect.stringContaining('8 cards'),
      'Remove',
      true,
    );
    expect(await getInstalledSet(mockDb.current!, 'press.core')).not.toBeNull();

    await fireEvent.press(screen.getByText('Remove set'));
    expect(await screen.findByText('Your library is empty.')).toBeOnTheScreen();
    expect(await getInstalledSet(mockDb.current!, 'press.core')).toBeNull();
    expect(mockStorage.current.dirs.size).toBe(0);
  });

  it('searches by tag across universes and shows set and universe', async () => {
    await launch('/import');
    await importFile(tundraSet());
    await fireEvent.press(await screen.findByText('Install'));
    await screen.findByText('Remove set');

    await launch('/search');
    await fireEvent.changeText(await screen.findByLabelText('Search by name or tag'), 'night');
    expect(await screen.findByText('Hearts Printer')).toBeOnTheScreen();
    expect(screen.getByText('hearts Walker')).toBeOnTheScreen();
    expect(screen.getByText('Hearts Character · Press Core · The Press')).toBeOnTheScreen();
    expect(screen.getByText('Hearts Character · Tundra Base · Tundra')).toBeOnTheScreen();
    expect(screen.getByText('Hearts Ace · Press Core · The Press')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Search by name or tag'), 'PRINTER');
    await waitFor(() => expect(screen.queryByText('hearts Walker')).toBeNull());
    expect(screen.getByText('Spades Printer')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Search by name or tag'), 'zebra');
    expect(await screen.findByText('No cards match “zebra”.')).toBeOnTheScreen();
  });
});

describe('import', () => {
  beforeEach(skipDemo);

  it('shows a summary before installing a valid set', async () => {
    await launch('/import');
    await importFile(pressSet());
    expect(await screen.findByText('Press Core')).toBeOnTheScreen();
    expect(screen.getByText('The Press')).toBeOnTheScreen();
    expect(screen.getByText('1.0.0')).toBeOnTheScreen();
    expect(screen.getByText(/♥ Hearts: 1 Characters, 1 Ace/)).toBeOnTheScreen();
    expect(screen.getByText('This set is not installed yet.')).toBeOnTheScreen();
    expect(await getInstalledSet(mockDb.current!, 'press.core')).toBeNull();

    await fireEvent.press(screen.getByText('Install'));
    expect(await screen.findByText('Remove set')).toBeOnTheScreen();
    expect(await getInstalledSet(mockDb.current!, 'press.core')).not.toBeNull();
  });

  it('lists every validation error and installs nothing', async () => {
    const bad = zipSet(
      manifest({
        name: '',
        characters: [character('spades'), character('spades', 2), character('hearts')],
        frames: { clubs: 'missing.png' },
      }),
    );
    await launch('/import');
    await importFile(bad);
    expect(await screen.findByText(/Fix these 3 problems/)).toBeOnTheScreen();
    expect(screen.getByText('• name: must not be blank')).toBeOnTheScreen();
    expect(
      screen.getByText(
        /• characters: every suit needs the same number of Characters \(found spades 2, hearts 1, diamonds 0, clubs 0\)/,
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(/• frames\.clubs: the image "missing\.png" is not in the archive/),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Install')).toBeNull();
    expect(mockStorage.current.dirs.size).toBe(0);
  });

  it('rejects a file that is not a set', async () => {
    await launch('/import');
    await importFile(new TextEncoder().encode('hello'));
    expect(await screen.findByText('This file is not a zip archive.')).toBeOnTheScreen();
  });

  it('rejects an unsafe archive', async () => {
    await launch('/import');
    await importFile(zipSet(manifest(), { '../../evil.png': new Uint8Array([1]) }));
    expect(await screen.findByText(/contains a "\.\." segment/)).toBeOnTheScreen();
    expect(mockStorage.current.dirs.size).toBe(0);
  });

  it('offers an upgrade, reports identical content and confirms a different copy', async () => {
    await launch('/import');
    await importFile(pressSet('1.0.0'));
    await fireEvent.press(await screen.findByText('Install'));
    await screen.findByText('Remove set');

    await launch('/import');
    await importFile(pressSet('1.0.0'));
    expect(
      await screen.findByText(/already installed with exactly this content/),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Install')).toBeNull();

    await importFile(pressSet('1.0.0', { description: 'Changed.' }));
    expect(await screen.findByText(/contents differ/)).toBeOnTheScreen();
    mockConfirm.mockImplementationOnce(async () => false);
    await fireEvent.press(screen.getByText('Replace installed copy'));
    expect((await getInstalledSet(mockDb.current!, 'press.core'))?.manifest.description).toBe(
      'The core set.',
    );

    await importFile(pressSet('1.1.0'));
    expect(
      await screen.findByText('Upgrades the installed version 1.0.0 to 1.1.0.'),
    ).toBeOnTheScreen();
    mockConfirm.mockClear();
    await fireEvent.press(screen.getByText('Upgrade'));
    expect(await screen.findByText('Remove set')).toBeOnTheScreen();
    expect(mockConfirm).not.toHaveBeenCalled();
    expect((await getInstalledSet(mockDb.current!, 'press.core'))?.version).toBe('1.1.0');
    expect(mockStorage.current.dirs.size).toBe(1);

    await launch('/import');
    await importFile(pressSet('1.0.0'));
    expect(await screen.findByText(/an older version, 1\.0\.0/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Replace with older version'));
    await screen.findByText('Remove set');
    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect((await getInstalledSet(mockDb.current!, 'press.core'))?.version).toBe('1.0.0');
  });
});
