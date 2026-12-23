import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor, within } from 'expo-router/testing-library';

import { createDeck, getDeck, insertDeck, listDecks, updateSlot } from '@/decks/repository';
import { ACE_SLOT, CHARACTER_SLOT, emptySlots } from '@/decks/slots';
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

/** A complete deck of the press set. */
async function completeDeck(name: string) {
  const db = mockDb.current!;
  const deck = await createDeck(db, name, 'press.core');
  await updateSlot(db, deck.id, 'leader', 'press.core/diamonds-character-2');
  for (const s of SUITS) {
    await updateSlot(db, deck.id, CHARACTER_SLOT[s], `press.core/${s}-character-1`);
    await updateSlot(db, deck.id, ACE_SLOT[s], `press.core/${s}-ace`);
  }
  return deck;
}

/** A press deck saved before decks had a set, whose Clubs Character came from the radio set. */
async function legacyMixedDeck(name: string) {
  const db = mockDb.current!;
  const deck = await completeDeck(name);
  await db.runAsync(
    "UPDATE decks SET clubs_ref = 'radio.core/clubs-character-1' WHERE id = ?",
    deck.id,
  );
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
  it('shows an empty state and creates a deck of a chosen set as a draft', async () => {
    await launch();
    expect(await screen.findByText(/No decks yet/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('New deck'));
    expect(await screen.findByText(/A deck uses cards from one set/)).toBeOnTheScreen();
    expect(screen.getByText('Radio Core')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Press Core'));

    expect(await screen.findByText(/Incomplete: 0 of 9 slots ready/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Deck name').props.value).toBe('New deck');
    expect(screen.getByText('Set: Press Core · Press')).toBeOnTheScreen();
    const decks = await listDecks(mockDb.current!);
    expect(decks.map((d) => d.setId)).toEqual(['press.core']);

    // The chooser was replaced by the deck, so Back returns to the list.
    await act(() => router.back());
    expect(await screen.findByText('Press Core · Press')).toBeOnTheScreen();
    expect(screen.queryByText('Radio Core')).toBeNull();
  });

  it('creates nothing when the user backs out of choosing a set', async () => {
    await launch();
    await fireEvent.press(await screen.findByText('New deck'));
    await screen.findByText('Press Core');
    await act(() => router.back());
    expect(await screen.findByText(/No decks yet/)).toBeOnTheScreen();
    expect(await listDecks(mockDb.current!)).toEqual([]);
  });

  it('asks for a set to be installed when there are none', async () => {
    await mockDb.current!.execAsync('DELETE FROM sets; DELETE FROM universes;');
    await launch();
    await fireEvent.press(await screen.findByText('New deck'));
    expect(await screen.findByText(/Install a set before building a deck/)).toBeOnTheScreen();
    expect(screen.getByText('Import a set')).toBeOnTheScreen();
    expect(await listDecks(mockDb.current!)).toEqual([]);
  });

  it('lists decks with Leader, completeness and set', async () => {
    await completeDeck('Complete one');
    const draft = await createDeck(mockDb.current!, 'Draft', 'radio.core');
    await updateSlot(mockDb.current!, draft.id, 'hearts', 'radio.core/hearts-character-1');
    const broken = await createDeck(mockDb.current!, 'Broken', 'gone.set');
    await updateSlot(mockDb.current!, broken.id, 'leader', 'gone.set/old');
    await legacyMixedDeck('Mixed');

    await launch();
    expect(await screen.findByText('Complete one')).toBeOnTheScreen();
    expect(screen.getAllByText('Leader: Press Diamonds 2')).toHaveLength(2);
    expect(screen.getByText(/Complete$/)).toBeOnTheScreen();
    expect(screen.getAllByText('Press Core · Press')).toHaveLength(2);
    expect(screen.getByText('Radio Core · Radio')).toBeOnTheScreen();

    expect(screen.getByText('No Leader yet')).toBeOnTheScreen();
    expect(screen.getByText('Leader missing: gone.set/old')).toBeOnTheScreen();
    expect(screen.getByText('gone.set (not installed)')).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete · 1 missing card/)).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete · 1 card from another set/)).toBeOnTheScreen();
  });
});

describe('deck editor and picker', () => {
  it("offers only the slot suit from the deck's set, and saves the choice", async () => {
    const deck = await createDeck(mockDb.current!, 'Mine', 'press.core');
    await launch(`/decks/${deck.id}`);

    await fireEvent.press(await slotRow('♥ Hearts Character'));
    expect(await screen.findByText('Press Hearts 1')).toBeOnTheScreen();
    expect(screen.getByText('Press Hearts 2')).toBeOnTheScreen();
    expect(screen.queryByText(/Radio/)).toBeNull();
    expect(screen.queryByText(/Spades/)).toBeNull();
    expect(screen.queryByText(/Ace/)).toBeNull();

    await fireEvent.press(screen.getByLabelText('Choose Press Hearts 1'));
    expect(await screen.findByText(/Incomplete: 1 of 9/)).toBeOnTheScreen();
    expect((await getDeck(mockDb.current!, deck.id))?.slots.hearts).toBe(
      'press.core/hearts-character-1',
    );
  });

  it('offers every suit for the Leader, except Characters already in the deck', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine', 'radio.core');
    await updateSlot(mockDb.current!, deck.id, 'spades', 'radio.core/spades-character-1');
    await launch(`/decks/${deck.id}/pick/leader`);

    expect(await screen.findByText('Radio Clubs 1')).toBeOnTheScreen();
    for (const s of SUITS) expect(screen.getByText(`Radio ${title(s)} 2`)).toBeOnTheScreen();
    expect(screen.queryByText('Radio Spades 1')).toBeNull();
    expect(screen.queryByText(/Press/)).toBeNull();
  });

  it('has no universe or set filters, searches within the set, and previews a card', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine', 'press.core');
    await launch(`/decks/${deck.id}/pick/leader`);

    expect(await screen.findByText("Cards from Press Core, this deck's set.")).toBeOnTheScreen();
    expect(screen.getByText('Press Clubs 1')).toBeOnTheScreen();
    expect(screen.queryByText('All universes')).toBeNull();
    expect(screen.queryByText('All sets')).toBeNull();

    await fireEvent.changeText(screen.getByLabelText('Search by name or tag'), 'clubs');
    await waitFor(() => expect(screen.queryByText('Press Hearts 1')).toBeNull());
    expect(screen.getByText('Press Clubs 2')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Search by name or tag'), 'radio-tag');
    expect(
      await screen.findByText(/No cards in this set fit this slot and match/),
    ).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Search by name or tag'), '');
    await fireEvent.press(await screen.findByLabelText('Press Clubs 1 details'));
    expect(await screen.findByTestId('card-view')).toBeOnTheScreen();

    // Opening and closing an ability leaves the preview open and chooses nothing.
    await fireEvent.press(screen.getByRole('button', { name: /^Tier 2, / }));
    expect(screen.getByTestId('ability-modal')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('ability-modal')).toBeNull();
    expect(screen.getByTestId('card-view')).toBeOnTheScreen();
    expect((await getDeck(mockDb.current!, deck.id))?.slots.leader).toBeNull();
  });

  it("says when the deck's set is not installed, and offers no cards", async () => {
    const deck = await createDeck(mockDb.current!, 'Mine', 'gone.set');
    await launch(`/decks/${deck.id}/pick/leader`);
    expect(
      await screen.findByText(/This deck's set, gone.set, is not installed/),
    ).toBeOnTheScreen();
    expect(screen.queryByText(/Press|Radio/)).toBeNull();
  });

  it('clears a slot', async () => {
    const deck = await createDeck(mockDb.current!, 'Mine', 'press.core');
    await updateSlot(mockDb.current!, deck.id, 'aceSpades', 'press.core/spades-ace');
    await launch(`/decks/${deck.id}`);

    await fireEvent.press(await slotRow('♠ Spades Ace'));
    await fireEvent.press(await screen.findByText('Clear this slot'));
    await screen.findByText(/0 of 9/);
    expect((await getDeck(mockDb.current!, deck.id))?.slots.aceSpades).toBeNull();
  });

  it('marks a complete deck, and a deck whose set was removed shows it and its missing slots', async () => {
    const deck = await completeDeck('Full');
    await launch(`/decks/${deck.id}`);
    expect(await screen.findByText(/Complete: ready for a duel/)).toBeOnTheScreen();

    await launch('/set/press.core');
    await fireEvent.press(await screen.findByText('Remove set'));
    expect(mockConfirm.mock.calls[0]?.[1]).toMatch(/1 deck uses its cards/);

    await launch(`/decks/${deck.id}`);
    expect(await screen.findByText('Set: press.core (not installed)')).toBeOnTheScreen();
    expect(screen.getByText(/Missing: press.core\/diamonds-character-2/)).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete: 0 of 9/)).toBeOnTheScreen();

    await install('press.core', 'press');
    await launch(`/decks/${deck.id}`);
    expect(await screen.findByText(/Complete: ready for a duel/)).toBeOnTheScreen();
    expect(screen.getByText('Set: Press Core · Press')).toBeOnTheScreen();
  });

  it('shows a card from another set in a deck saved before decks had a set', async () => {
    const deck = await legacyMixedDeck('Mixed');
    await launch(`/decks/${deck.id}`);
    expect(
      await screen.findByText(/Wrong set: radio.core\/clubs-character-1 is not from this deck/),
    ).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete: 8 of 9/)).toBeOnTheScreen();

    await fireEvent.press(await slotRow('♣ Clubs Character'));
    await fireEvent.press(await screen.findByLabelText('Choose Press Clubs 1'));
    expect(await screen.findByText(/Complete: ready for a duel/)).toBeOnTheScreen();
  });

  it('asks for a set first when a deck has none', async () => {
    await insertDeck(mockDb.current!, {
      id: 'no-set',
      name: 'Old empty',
      setId: null,
      slots: emptySlots(),
      createdAt: 0,
      updatedAt: 0,
    });
    await launch('/decks/no-set');
    expect(
      await screen.findByText(/Choose a set for this deck before adding cards/),
    ).toBeOnTheScreen();

    // A slot leads to choosing the set rather than to the picker.
    await fireEvent.press(await slotRow('Leader'));
    await fireEvent.press(await screen.findByText('Radio Core'));
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(await screen.findByText('Set: Radio Core · Radio')).toBeOnTheScreen();
    expect((await getDeck(mockDb.current!, 'no-set'))?.setId).toBe('radio.core');
  });

  it('changes the set of a deck with cards after confirming, emptying its slots', async () => {
    const deck = await completeDeck('Full');
    await launch(`/decks/${deck.id}`);
    await fireEvent.press(await screen.findByText('Change set'));
    expect(await screen.findByText(/Current set/)).toBeOnTheScreen();

    mockConfirm.mockImplementationOnce(async () => false);
    await fireEvent.press(screen.getByText('Radio Core'));
    expect(mockConfirm).toHaveBeenCalledWith(
      'Change set?',
      expect.stringMatching(/all nine slots will be emptied/),
      'Change set',
      true,
    );
    expect(await getDeck(mockDb.current!, deck.id)).toMatchObject({
      setId: 'press.core',
      slots: { leader: 'press.core/diamonds-character-2' },
    });

    await fireEvent.press(screen.getByText('Radio Core'));
    expect(await screen.findByText('Set: Radio Core · Radio')).toBeOnTheScreen();
    expect(screen.getByText(/Incomplete: 0 of 9/)).toBeOnTheScreen();
    expect(await getDeck(mockDb.current!, deck.id)).toMatchObject({
      setId: 'radio.core',
      slots: emptySlots(),
    });
  });

  it('changes the set of an empty deck without confirming', async () => {
    const deck = await createDeck(mockDb.current!, 'Empty', 'press.core');
    await launch(`/decks/${deck.id}`);
    await fireEvent.press(await screen.findByText('Change set'));
    await fireEvent.press(await screen.findByText('Radio Core'));
    expect(await screen.findByText('Set: Radio Core · Radio')).toBeOnTheScreen();
    expect(mockConfirm).not.toHaveBeenCalled();
  });

  it('renames inline, refusing an empty name', async () => {
    const deck = await createDeck(mockDb.current!, 'Old', 'press.core');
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
    expect(decks[1]!.setId).toBe('press.core');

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
    await updateSlot(mockDb.current!, deck.id, 'aceClubs', 'press.core/gone-ace');
    await launch(`/decks/${deck.id}/reference`);
    const clubs = within(await screen.findByTestId('reference-clubs'));
    expect(clubs.getByText(/press\.core\/gone-ace is not installed/)).toBeOnTheScreen();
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
