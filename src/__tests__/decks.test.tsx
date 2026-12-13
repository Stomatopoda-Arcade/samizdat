import { fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createDeck, getDeck, listDecks, updateSlot } from '@/decks/repository';
import { ACE_SLOT, CHARACTER_SLOT } from '@/decks/slots';
import { useDecksStore } from '@/decks/store';
import { createIdentity } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import { installSet } from '@/sets/installer';
import { resetLibraryStart, useLibraryStore } from '@/sets/library';
import { setAppState } from '@/sets/repository';
import { SUITS } from '@/sets/schema';
import * as memory from '@/test/memorySecureStore';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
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
jest.mock('@/sets/demoAsset', () => ({
  loadDemoSetBytes: async () => {
    throw new Error('no demo in this test');
  },
}));

const mockPicked: { next: Uint8Array | null } = { next: null };
jest.mock('@/sets/files', () => ({ pickSetFile: async () => mockPicked.next }));

const mockConfirm = jest.fn(async (..._args: unknown[]) => true);
jest.mock('@/ui/confirm', () => ({ confirm: (...args: unknown[]) => mockConfirm(...args) }));

const mockKeepAwake = { active: new Set<string>() };
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: async (tag: string) => {
    mockKeepAwake.active.add(tag);
  },
  deactivateKeepAwake: async (tag: string) => {
    mockKeepAwake.active.delete(tag);
  },
}));

const title = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

/** Two Characters and one Ace per suit, named after the universe. */
function testManifest(id: string, universe: string) {
  return manifest({
    id,
    name: `${title(universe)} Core`,
    universe: { id: universe, name: title(universe) },
    characters: SUITS.flatMap((s) =>
      [1, 2].map((n) => ({
        ...character(s, n),
        name: `${title(universe)} ${title(s)} ${n}`,
        tags: [`${universe}-tag`],
      })),
    ),
    aces: SUITS.map((s) => ({ ...ace(s), name: `${title(universe)} ${title(s)} Ace` })),
  });
}

const testSet = (id: string, universe: string) => loadedSet(testManifest(id, universe));

const install = (id: string, universe: string) =>
  installSet(mockDb.current!, mockStorage.current, testSet(id, universe));

async function completeDeck(name: string) {
  const db = mockDb.current!;
  const deck = await createDeck(db, name);
  await updateSlot(db, deck.id, 'leader', 'radio.core/diamonds-character-2');
  for (const s of SUITS) {
    await updateSlot(db, deck.id, CHARACTER_SLOT[s], `press.core/${s}-character-1`);
    await updateSlot(db, deck.id, ACE_SLOT[s], `press.core/${s}-ace`);
  }
  return deck;
}

async function launch(initialUrl = '/decks') {
  useIdentityStore.setState({ status: 'loading', identity: null, loadError: null });
  await renderRouter('./app', { initialUrl });
  await waitFor(() => expect(useIdentityStore.getState().status).toBe('ready'));
}

const slotRow = (label: string) => screen.findByLabelText(new RegExp(`^${label}:`));

beforeEach(async () => {
  memory.reset();
  mockConfirm.mockClear();
  mockConfirm.mockImplementation(async () => true);
  mockKeepAwake.active.clear();
  mockPicked.next = null;
  mockDb.current = await openMigratedDb();
  mockStorage.current = new MemorySetStorage();
  resetLibraryStart();
  useLibraryStore.setState({ revision: 0, startError: null });
  useDecksStore.setState({ revision: 0 });
  await createIdentity(mockDb.current, 'Ada');
  await setAppState(mockDb.current, 'demo_set_offered', '1');
  await install('press.core', 'press');
  await install('radio.core', 'radio');
});

afterEach(() => mockDb.current?.close());

describe('Decks tab', () => {
  it('shows an empty state and creates a deck as a draft', async () => {
    await launch();
    expect(await screen.findByText(/No decks yet/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('New deck'));
    expect(await screen.findByText(/Incomplete: 0 of 9 slots ready/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Deck name').props.value).toBe('New deck');
    expect(await listDecks(mockDb.current!)).toHaveLength(1);
  });

  it('lists decks with Leader, completeness and universes', async () => {
    await completeDeck('Complete one');
    const draft = await createDeck(mockDb.current!, 'Draft');
    await updateSlot(mockDb.current!, draft.id, 'hearts', 'press.core/hearts-character-1');
    const broken = await createDeck(mockDb.current!, 'Broken');
    await updateSlot(mockDb.current!, broken.id, 'leader', 'gone.set/old');

    await launch();
    expect(await screen.findByText('Complete one')).toBeOnTheScreen();
    expect(screen.getByText('Leader: Radio Diamonds 2')).toBeOnTheScreen();
    expect(screen.getByText(/Complete$/)).toBeOnTheScreen();
    expect(screen.getAllByText('Press')).toHaveLength(2);
    expect(screen.getByText('Radio')).toBeOnTheScreen();

    expect(screen.getByText('No Leader yet')).toBeOnTheScreen();
    expect(screen.getByText('Leader missing: gone.set/old')).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete · 1 missing card/)).toBeOnTheScreen();
  });
});

describe('deck editor and picker', () => {
  it('offers only the slot suit, and saves the choice', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine');
    await launch(`/decks/${deck.id}`);

    await fireEvent.press(await slotRow('♥ Hearts Character'));
    expect(await screen.findByText('Press Hearts 1')).toBeOnTheScreen();
    expect(screen.getByText('Radio Hearts 2')).toBeOnTheScreen();
    expect(screen.queryByText(/Spades/)).toBeNull();
    expect(screen.queryByText(/Ace/)).toBeNull();

    await fireEvent.press(screen.getByLabelText('Choose Press Hearts 1'));
    expect(await screen.findByText(/Incomplete: 1 of 9/)).toBeOnTheScreen();
    expect((await getDeck(mockDb.current!, deck.id))?.slots.hearts).toBe(
      'press.core/hearts-character-1',
    );
  });

  it('offers every suit for the Leader, except Characters already in the deck', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine');
    await updateSlot(mockDb.current!, deck.id, 'spades', 'press.core/spades-character-1');
    await launch(`/decks/${deck.id}/pick/leader`);

    expect(await screen.findByText('Press Clubs 1')).toBeOnTheScreen();
    for (const s of SUITS) expect(screen.getByText(`Radio ${title(s)} 1`)).toBeOnTheScreen();
    expect(screen.queryByText('Press Spades 1')).toBeNull();
    expect(screen.getByText('Press Spades 2')).toBeOnTheScreen();
  });

  it('filters by universe and set, searches, and previews a card', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine');
    await launch(`/decks/${deck.id}/pick/aceClubs`);

    expect(await screen.findByText('Press Clubs Ace')).toBeOnTheScreen();
    expect(screen.getByText('Radio Clubs Ace')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Radio'));
    await waitFor(() => expect(screen.queryByText('Press Clubs Ace')).toBeNull());
    expect(screen.getByText('Radio Clubs Ace')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('All universes'));
    await fireEvent.changeText(screen.getByLabelText('Search by name or tag'), 'press clubs');
    await waitFor(() => expect(screen.queryByText('Radio Clubs Ace')).toBeNull());

    await fireEvent.press(screen.getByLabelText('Press Clubs Ace details'));
    expect(await screen.findByTestId('card-view')).toBeOnTheScreen();
    expect(screen.getByText('Draw a card.')).toBeOnTheScreen();
  });

  it('clears a slot', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine');
    await updateSlot(mockDb.current!, deck.id, 'aceSpades', 'press.core/spades-ace');
    await launch(`/decks/${deck.id}`);

    await fireEvent.press(await slotRow('♠ Spades Ace'));
    await fireEvent.press(await screen.findByText('Clear this slot'));
    await screen.findByText(/0 of 9/);
    expect((await getDeck(mockDb.current!, deck.id))?.slots.aceSpades).toBeNull();
  });

  it('marks a complete deck, and a deck whose set was removed shows missing slots', async () => {
    const deck = await completeDeck('Full');
    await launch(`/decks/${deck.id}`);
    expect(await screen.findByText(/Complete: ready for a duel/)).toBeOnTheScreen();

    await launch('/set/radio.core');
    await fireEvent.press(await screen.findByText('Remove set'));
    expect(mockConfirm.mock.calls[0]?.[1]).toMatch(/1 deck uses its cards/);

    await launch(`/decks/${deck.id}`);
    expect(await screen.findByText(/Missing: radio.core\/diamonds-character-2/)).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete: 8 of 9/)).toBeOnTheScreen();

    await install('radio.core', 'radio');
    await launch(`/decks/${deck.id}`);
    expect(await screen.findByText(/Complete: ready for a duel/)).toBeOnTheScreen();
  });

  it('renames inline, refusing an empty name', async () => {
    const deck = await createDeck(mockDb.current!, 'Old');
    await launch(`/decks/${deck.id}`);
    const input = await screen.findByLabelText('Deck name');

    await fireEvent.changeText(input, '   ');
    await fireEvent(input, 'endEditing');
    expect(await screen.findByText('A deck name is required.')).toBeOnTheScreen();
    expect((await getDeck(mockDb.current!, deck.id))?.name).toBe('Old');

    await fireEvent.changeText(input, ' New name ');
    await fireEvent(input, 'endEditing');
    // The editor reloads with the saved name.
    await waitFor(() => expect(screen.getByLabelText('Deck name').props.value).toBe('New name'));
    expect((await getDeck(mockDb.current!, deck.id))?.name).toBe('New name');
  });

  it('duplicates and deletes with confirmation', async () => {
    const deck = await completeDeck('Press');
    await launch(`/decks/${deck.id}`);

    await fireEvent.press(await screen.findByText('Duplicate deck'));
    await waitFor(() =>
      expect(screen.getByLabelText('Deck name').props.value).toBe('Press (copy)'),
    );
    const decks = await listDecks(mockDb.current!);
    expect(decks.map((d) => d.name)).toEqual(['Press', 'Press (copy)']);
    expect(decks[1]!.slots).toEqual(decks[0]!.slots);

    mockConfirm.mockImplementationOnce(async () => false);
    await fireEvent.press(screen.getByText('Delete deck'));
    expect(await listDecks(mockDb.current!)).toHaveLength(2);

    await fireEvent.press(screen.getByText('Delete deck'));
    expect(mockConfirm).toHaveBeenLastCalledWith(
      'Delete Press (copy)?',
      expect.any(String),
      'Delete',
      true,
    );
    // Back on the list, which no longer has the copy.
    expect(await screen.findByText('New deck')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText('Press (copy)')).toBeNull());
    expect((await listDecks(mockDb.current!)).map((d) => d.name)).toEqual(['Press']);
  });
});

describe('deck reference', () => {
  it('shows the deck, keeps the screen on, and opens card detail', async () => {
    const deck = await completeDeck('Full');
    await launch(`/decks/${deck.id}`);
    await fireEvent.press(await screen.findByText('Open reference'));

    expect(await screen.findByText(/^Leader ability/)).toBeOnTheScreen();
    expect(mockKeepAwake.active.size).toBe(1);
    const diamonds = within(screen.getByTestId('reference-diamonds'));
    expect(diamonds.getByText('Press Diamonds 1')).toBeOnTheScreen();

    await fireEvent.press(diamonds.getByText('Ace: Press Diamonds Ace'));
    expect(await screen.findByTestId('card-view')).toBeOnTheScreen();
    expect(screen.getByText('Press Core')).toBeOnTheScreen();
  });

  it('shows a missing Ace in place', async () => {
    const deck = await completeDeck('Full');
    await updateSlot(mockDb.current!, deck.id, 'aceClubs', 'gone.set/clubs-ace');
    await launch(`/decks/${deck.id}/reference`);
    const clubs = within(await screen.findByTestId('reference-clubs'));
    expect(clubs.getByText(/gone\.set\/clubs-ace is not installed/)).toBeOnTheScreen();
  });
});

describe('set upgrade', () => {
  it('names how many decks lose cards the new version drops', async () => {
    await completeDeck('Full');
    const next = testManifest('press.core', 'press');
    mockPicked.next = zipSet({
      ...next,
      version: '2.0.0',
      // Drops the suit Characters the deck uses (every suit keeps the same count).
      characters: next.characters.filter((c) => !c.id.endsWith('-character-1')),
    });

    await launch('/import');
    await fireEvent.press(await screen.findByText('Choose a set file'));
    expect(
      await screen.findByText(/1 deck uses cards that this version doesn't include/),
    ).toBeOnTheScreen();

    mockConfirm.mockImplementationOnce(async () => false);
    await fireEvent.press(screen.getByText('Upgrade'));
    expect(mockConfirm).toHaveBeenCalledWith(
      'Decks will lose cards',
      expect.stringMatching(/1 deck uses/),
      'Upgrade',
      true,
    );
  });

  it('does not warn when the upgrade keeps every card', async () => {
    await completeDeck('Full');
    mockPicked.next = zipSet({ ...testManifest('press.core', 'press'), version: '2.0.0' });
    await launch('/import');
    await fireEvent.press(await screen.findByText('Choose a set file'));
    expect(
      await screen.findByText(/^Upgrades the installed version 1.0.0 to 2.0.0.$/),
    ).toBeOnTheScreen();
  });
});
