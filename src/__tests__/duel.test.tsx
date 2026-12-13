import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { Alert, Linking } from 'react-native';

import { resetCounters, stepLeader } from '@/counters/model';
import { loadCounters, saveCounters } from '@/counters/repository';
import { useCountersStore } from '@/counters/store';
import { getInstalledSet, setAppState } from '@/sets/repository';
import { createDeck, getDeck, insertDeck, updateSlot } from '@/decks/repository';
import { ACE_SLOT, CHARACTER_SLOT, emptySlots, inferDeckSet } from '@/decks/slots';
import { useDecksStore } from '@/decks/store';
import { snapshotDeck } from '@/duel/deck';
import { decodeEnvelope, envelopeToText } from '@/duel/envelope';
import { buildAccept, buildOffer, formatDuelId } from '@/duel/handshake';
import { buildCountersign, buildResult, parseCountersign } from '@/duel/settlement';
import { confirmLoss, joinDuel, scanResult } from '@/duel/machine';
import { useDuelStore } from '@/duel/store';
import { createIdentity, loadSigningSeed, type Identity } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import { getTotals, listRows } from '@/ledger/repository';
import { useLedgerStore } from '@/ledger/store';
import { installSet } from '@/sets/installer';
import { resetLibraryStart, useLibraryStore } from '@/sets/library';
import { SUITS } from '@/sets/schema';
import { player } from '@/test/duelFixtures';
import * as memory from '@/test/memorySecureStore';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
import { ace, character, manifest } from '@/test/setFixtures';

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

// QR codes render as their text, so the test can "scan" them from the screen.
jest.mock('react-native-qrcode-svg', () => {
  const { Text } = require('react-native');
  return function MockQRCode({ value, ecl }: { value: string; ecl: string }) {
    return <Text testID={`qr-value-${ecl}`}>{value}</Text>;
  };
});

// The camera is a stand-in whose scan handler the test calls with a code's text.
const mockCamera: {
  onScan: ((e: { data: string }) => Promise<void>) | null;
  permission: { granted: boolean; canAskAgain: boolean };
} = { onScan: null, permission: { granted: true, canAskAgain: true } };
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [mockCamera.permission, async () => mockCamera.permission],
  CameraView: ({
    onBarcodeScanned,
  }: {
    onBarcodeScanned: (e: { data: string }) => Promise<void>;
  }) => {
    mockCamera.onScan = onBarcodeScanned;
    return null;
  },
}));

/** Two Characters and one Ace per suit. */
function testManifest(id: string, universe: string) {
  const title = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;
  return manifest({
    id,
    name: `${title(universe)} Core`,
    universe: { id: universe, name: title(universe) },
    characters: SUITS.flatMap((s) =>
      [1, 2].map((n) => ({ ...character(s, n), name: `${title(universe)} ${title(s)} ${n}` })),
    ),
    aces: SUITS.map((s) => ({ ...ace(s), name: `${title(universe)} ${title(s)} Ace` })),
  });
}

const install = (id: string, universe: string) =>
  installSet(mockDb.current!, mockStorage.current, loadedSet(testManifest(id, universe)));

/**
 * A full deck whose Leader comes from `leaderSet` and other cards from `setId`. When the two
 * differ, it is a mixed-set deck saved before decks had a set, with the set it was upgraded to.
 */
async function deck(name: string, leaderSet: string, setId = 'press.core') {
  const db = mockDb.current!;
  const slots = emptySlots();
  slots.leader = `${leaderSet}/diamonds-character-2`;
  for (const s of SUITS) {
    slots[CHARACTER_SLOT[s]] = `${setId}/${s}-character-1`;
    slots[ACE_SLOT[s]] = `${setId}/${s}-ace`;
  }
  if (leaderSet !== setId) {
    const legacy = {
      id: name,
      name,
      setId: inferDeckSet(slots),
      slots,
      createdAt: 0,
      updatedAt: 0,
    };
    await insertDeck(db, legacy);
    return legacy;
  }
  const created = await createDeck(db, name, setId);
  for (const [slot, ref] of Object.entries(slots)) {
    await updateSlot(db, created.id, slot as keyof typeof slots, ref);
  }
  return created;
}

/** Bob's deck, from the radio set, which this phone also has installed. */
async function bobDeck() {
  const radio = await getInstalledSet(mockDb.current!, 'radio.core');
  const slots = {
    leader: 'radio.core/diamonds-character-2',
    ...Object.fromEntries(
      SUITS.flatMap((s) => [
        [CHARACTER_SLOT[s], `radio.core/${s}-character-1`],
        [ACE_SLOT[s], `radio.core/${s}-ace`],
      ]),
    ),
  } as Parameters<typeof snapshotDeck>[0];
  return snapshotDeck(slots, () => radio);
}

async function launch(initialUrl = '/duel') {
  useIdentityStore.setState({ status: 'loading', identity: null, loadError: null });
  await renderRouter('./app', { initialUrl });
  await waitFor(() => expect(useIdentityStore.getState().status).toBe('ready'));
}

async function scan(text: string) {
  await waitFor(() => expect(mockCamera.onScan).not.toBeNull());
  await act(async () => {
    await mockCamera.onScan!({ data: text });
  });
}

/** Counters left over from an earlier game, saved and shown, so a duel start must reset them. */
async function useCounters() {
  const used = stepLeader(resetCounters(), -9);
  await saveCounters(mockDb.current!, used);
  useCountersStore.setState({ status: 'ready', counters: used, error: null });
}

const qrText = async () => (await screen.findByTestId(/qr-value/)).props.children as string;

let me: Identity;
const bob = player('Bob');

beforeEach(async () => {
  memory.reset();
  mockConfirm.mockClear();
  mockConfirm.mockImplementation(async () => true);
  mockKeepAwake.active.clear();
  mockCamera.onScan = null;
  mockCamera.permission = { granted: true, canAskAgain: true };
  mockDb.current = await openMigratedDb();
  mockStorage.current = new MemorySetStorage();
  resetLibraryStart();
  useLibraryStore.setState({ revision: 0, startError: null });
  useDecksStore.setState({ revision: 0 });
  useLedgerStore.setState({ revision: 0 });
  useDuelStore.setState({ status: 'loading', duel: null, error: null, notice: null });
  useCountersStore.setState({ status: 'loading', counters: resetCounters(), error: null });
  me = await createIdentity(mockDb.current, 'Ada');
  await setAppState(mockDb.current, 'demo_set_offered', '1');
  await install('press.core', 'press');
  await install('radio.core', 'radio');
});

afterEach(() => mockDb.current?.close());

describe('Duel tab', () => {
  it('hosts, completes the handshake and records a confirmed win', async () => {
    await deck('Press deck', 'press.core');
    await deck('Mixed deck', 'radio.core');
    await useCounters();
    await launch();

    await fireEvent.press(await screen.findByText('Host a duel'));
    // Only complete single-set decks can be chosen: a mixed-set deck saved before decks had a
    // set is incomplete, because its Leader is from the wrong set.
    expect(
      await screen.findByText(/Unavailable\. Incomplete: only complete decks can be used/),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Press deck'));

    expect(await screen.findByText('Have your opponent scan this')).toBeOnTheScreen();
    const offer = await qrText();
    expect(offer).toMatch(/^SZ1:/);
    expect(screen.getByTestId('qr-value-M')).toBeOnTheScreen();

    // Bob joins from another set and shows his accept code.
    const accept = buildAccept(bob, await bobDeck(), decodeBytes(offer));
    await fireEvent.press(screen.getByText('Scan their code'));
    await scan(envelopeToText(accept));

    expect(await screen.findByText('vs Bob')).toBeOnTheScreen();
    const duel = useDuelStore.getState().duel!;
    expect(duel.state).toBe('active');
    expect(mockKeepAwake.active.has('duel-session')).toBe(true);
    // Completing the handshake starts the duel with fresh counters.
    expect(useCountersStore.getState().counters).toEqual(resetCounters());
    if (duel.state === 'hosting') throw new Error('unreachable');
    expect(screen.getByText(formatDuelId(duel.duelId))).toBeOnTheScreen();
    // The opponent view shows Bob's cards, resolved from the installed radio set.
    expect(await screen.findByText('Radio Diamonds 2')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('I won'));
    expect(await screen.findByText('You won')).toBeOnTheScreen();
    const result = await qrText();

    // Bob confirms and shows his countersignature.
    const resultBytes = decodeBytes(result);
    const countersign = envelopeToText(buildCountersign(bob.seed, resultBytes));
    await fireEvent.press(screen.getByText('Scan their countersignature'));
    await scan(countersign);

    expect(await screen.findByText('Confirmed win recorded against Bob.')).toBeOnTheScreen();
    expect(await getTotals(mockDb.current!)).toEqual({ wins: 1, losses: 0, unconfirmed: 0 });
  });

  it('cancels hosting and returns to idle', async () => {
    await deck('Press deck', 'press.core');
    await launch();
    await fireEvent.press(await screen.findByText('Host a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    await fireEvent.press(await screen.findByText('Cancel'));
    expect(await screen.findByText('Start a duel')).toBeOnTheScreen();
    expect(useDuelStore.getState().duel).toBeNull();
    expect(await listRows(mockDb.current!)).toEqual([]);
  });

  it('joins, rejects bad codes inline, and confirms a loss with a countersignature', async () => {
    await deck('Press deck', 'press.core');
    await useCounters();
    await launch();

    await fireEvent.press(await screen.findByText('Join a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    await scan('https://example.com');
    expect(await screen.findByText('This is not a Samizdat duel code.')).toBeOnTheScreen();
    const ownOffer = envelopeToText(
      buildOffer({ seed: await loadSeed(), displayName: 'Ada' }, await bobDeck()),
    );
    await scan(ownOffer);
    expect(await screen.findByText('You cannot duel yourself.')).toBeOnTheScreen();

    const offerBytes = buildOffer(bob, await bobDeck());
    await scan(envelopeToText(offerBytes));
    expect(await screen.findByText('Have Bob scan this')).toBeOnTheScreen();
    const accept = await qrText();
    // Joining starts the duel with fresh counters.
    expect(useCountersStore.getState().counters).toEqual(resetCounters());
    expect(decodeBytes(accept).length).toBeGreaterThan(0);

    await fireEvent.press(screen.getByText('Go to the duel'));
    expect(await screen.findByText('vs Bob')).toBeOnTheScreen();
    const duel = useDuelStore.getState().duel!;
    if (duel.state === 'hosting') throw new Error('unreachable');

    // Bob won and shows his result.
    const resultBytes = buildResult(bob.seed, duel.duelId, me.publicKey, 1000);
    await fireEvent.press(screen.getByText('I lost: scan their result'));
    await scan(envelopeToText(resultBytes));
    expect(await screen.findByText('Bob says they won')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Confirm my loss'));
    expect(await screen.findByText(/Your loss is recorded/)).toBeOnTheScreen();
    const countersign = await qrText();
    expect(() => parseCountersign(countersign, resultBytes, me.publicKey)).not.toThrow();
    expect(await getTotals(mockDb.current!)).toEqual({ wins: 0, losses: 1, unconfirmed: 0 });
  });

  it('declines a result, keeping the duel active', async () => {
    await deck('Press deck', 'press.core');
    await launch();
    await fireEvent.press(await screen.findByText('Join a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    await scan(envelopeToText(buildOffer(bob, await bobDeck())));
    await fireEvent.press(await screen.findByText('Go to the duel'));
    const duel = useDuelStore.getState().duel!;
    if (duel.state === 'hosting') throw new Error('unreachable');

    await fireEvent.press(await screen.findByText('I lost: scan their result'));
    await scan(envelopeToText(buildResult(bob.seed, duel.duelId, me.publicKey, 1)));
    await fireEvent.press(await screen.findByText('Decline'));
    await waitFor(() => expect(useDuelStore.getState().duel?.state).toBe('active'));
    expect(await listRows(mockDb.current!)).toEqual([]);
  });

  it('re-shows the accept code until the duel ends', async () => {
    await deck('Press deck', 'press.core');
    await launch();
    await fireEvent.press(await screen.findByText('Join a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    await scan(envelopeToText(buildOffer(bob, await bobDeck())));
    await screen.findByText('Have Bob scan this');
    const accept = await qrText();
    await fireEvent.press(screen.getByText('Go to the duel'));
    await fireEvent.press(await screen.findByText('Show my duel code again'));
    expect(await screen.findByText('Have Bob scan this')).toBeOnTheScreen();
    expect(await qrText()).toBe(accept);
  });

  it('reopens a saved duel after a restart and records an unconfirmed loss', async () => {
    // The app starts with a duel already saved, as after closing it mid-duel.
    const db = mockDb.current!;
    const press = await getInstalledSet(db, 'press.core');
    const stored = await deck('Press deck', 'press.core');
    const mine = snapshotDeck((await getDeck(db, stored.id))!.slots, () => press);
    await joinDuel(
      db,
      { seed: await loadSeed(), displayName: 'Ada' },
      'Press deck',
      mine,
      envelopeToText(buildOffer(bob, await bobDeck())),
    );
    // Editing the deck mid-duel doesn't change the duel's frozen copy.
    await updateSlot(db, stored.id, 'leader', 'press.core/hearts-character-2');

    await launch();
    expect(await screen.findByText('vs Bob')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('You · Press deck'));
    expect(await screen.findByText('Press Diamonds 2')).toBeOnTheScreen();
    expect(screen.queryByText('Press Hearts 2')).toBeNull();

    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      buttons?.find((b) => b.text === 'I lost')?.onPress?.();
    });
    await fireEvent.press(screen.getByText('Record without the other player'));
    expect(await screen.findByText('Unconfirmed loss recorded against Bob.')).toBeOnTheScreen();
    alert.mockRestore();
    expect(await getTotals(db)).toEqual({ wins: 0, losses: 0, unconfirmed: 1 });
  });

  it('shows a mixed-set deck saved before decks had a set as unavailable for joining', async () => {
    await deck('Mixed deck', 'radio.core');
    await launch();
    await fireEvent.press(await screen.findByText('Join a duel'));
    expect(
      await screen.findByText(/Unavailable\. Incomplete: only complete decks can be used/),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Mixed deck'));
    expect(screen.queryByText('Scan their offer')).toBeNull();
  });

  it('abandons a duel without an entry', async () => {
    await deck('Press deck', 'press.core');
    await launch();
    await fireEvent.press(await screen.findByText('Join a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    await scan(envelopeToText(buildOffer(bob, await bobDeck())));
    await fireEvent.press(await screen.findByText('Go to the duel'));
    await fireEvent.press(await screen.findByText('Abandon duel'));
    expect(await screen.findByText('Start a duel')).toBeOnTheScreen();
    expect(mockConfirm).toHaveBeenCalledWith(
      'Abandon this duel?',
      expect.any(String),
      'Abandon',
      true,
    );
    expect(await listRows(mockDb.current!)).toEqual([]);
  });

  it('points to Settings when camera access is denied for good', async () => {
    mockCamera.permission = { granted: false, canAskAgain: false };
    await deck('Press deck', 'press.core');
    await launch();
    await fireEvent.press(await screen.findByText('Join a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    expect(await screen.findByText(/Camera access is turned off/)).toBeOnTheScreen();
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await fireEvent.press(screen.getByText('Open Settings'));
    await waitFor(() => expect(openSettings).toHaveBeenCalled());
    openSettings.mockRestore();
  });
});

describe('Ledger tab', () => {
  it('shows totals, history, detail and re-shows a countersignature; verifies the ledger', async () => {
    // A confirmed loss to Bob, settled through the state machine.
    const db = mockDb.current!;
    const seed = await loadSeed();
    const press = await getInstalledSet(db, 'press.core');
    const mine = snapshotDeck(
      (await getDeck(db, (await deck('Press deck', 'press.core')).id))!.slots,
      () => press,
    );
    const joined = await joinDuel(
      db,
      { seed, displayName: 'Ada' },
      'Press deck',
      mine,
      envelopeToText(buildOffer(bob, await bobDeck())),
    );
    const resultBytes = buildResult(bob.seed, joined.duelId, me.publicKey, 1000);
    await scanResult(db, me.publicKey, envelopeToText(resultBytes));
    const { countersign } = await confirmLoss(db, seed);

    await launch('/ledger');
    expect(await screen.findByLabelText('Losses: 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Wins: 0')).toBeOnTheScreen();
    expect(screen.getByLabelText('Unconfirmed: 0')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Verify ledger'));
    expect(await screen.findByText(/Your ledger is intact: 1 entry checked/)).toBeOnTheScreen();

    // An outcome edited in the database fails the check at that entry.
    await db.runAsync("UPDATE ledger_entries SET outcome = 'win'");
    await fireEvent.press(screen.getByText('Verify ledger'));
    expect(
      await screen.findByText(/Entry #1 failed the check\. Its contents do not match its hash\./),
    ).toBeOnTheScreen();
    await db.runAsync("UPDATE ledger_entries SET outcome = 'loss'");

    await fireEvent.press(screen.getByText(/vs Bob/));
    expect(await screen.findByText('Show countersignature')).toBeOnTheScreen();
    expect(screen.getByText(formatDuelId(joined.duelId))).toBeOnTheScreen();
    expect(screen.getAllByText('Radio Diamonds 2').length).toBeGreaterThan(0);
    expect(screen.getByText('radio.core 1.0.0')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Show countersignature'));
    expect(await qrText()).toBe(envelopeToText(countersign));
  });

  it('shows an empty ledger', async () => {
    await launch('/ledger');
    expect(await screen.findByText(/No duels yet/)).toBeOnTheScreen();
  });
});

function decodeBytes(text: string): Uint8Array {
  return decodeEnvelope(text).bytes;
}

function loadSeed(): Promise<Uint8Array> {
  return loadSigningSeed(mockDb.current!);
}

describe('Counters', () => {
  const press = (label: string) => fireEvent.press(screen.getByLabelText(label));
  const shown = (label: string) => screen.getByLabelText(label);

  it('opens without a duel, counts, saves, and resets only when confirmed', async () => {
    await launch();
    await fireEvent.press(await screen.findByText('Counters'));
    expect(await screen.findByLabelText('Leader 20 HP')).toBeOnTheScreen();
    for (const name of ['Spades', 'Hearts', 'Diamonds', 'Clubs']) {
      expect(shown(`${name} 0 Attack, 1 Defense`)).toBeOnTheScreen();
    }
    expect(mockKeepAwake.active.has('counters')).toBe(true);

    // Suits count up with the main control and correct down with the other.
    await press('Hearts Attack, add 1');
    expect(shown('Hearts 1 Attack, 1 Defense')).toBeOnTheScreen();
    expect(screen.getByText('1/1')).toBeOnTheScreen();
    await press('Clubs Attack, add 1');
    await press('Clubs Attack, add 1');
    await press('Clubs Defense, add 1');
    await press('Clubs Attack, subtract 1');
    expect(shown('Clubs 1 Attack, 2 Defense')).toBeOnTheScreen();
    await press('Diamonds Defense, subtract 1');
    await press('Diamonds Defense, subtract 1');
    expect(shown('Diamonds 0 Attack, 0 Defense')).toBeOnTheScreen();

    // The Leader counts down, and never goes above 20.
    await press('Leader HP, add 1');
    expect(shown('Leader 20 HP')).toBeOnTheScreen();
    for (let i = 0; i < 3; i++) await press('Leader HP, subtract 1');
    expect(shown('Leader 17 HP')).toBeOnTheScreen();

    await useCountersStore.getState().flush();
    const saved = await loadCounters(mockDb.current!);
    expect(saved.leader).toBe(17);
    expect(saved.suits.hearts).toEqual({ attack: 1, defense: 1 });

    // Cancelled reset keeps the values.
    mockConfirm.mockImplementationOnce(async () => false);
    await fireEvent.press(screen.getByText('Reset counters'));
    expect(shown('Leader 17 HP')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Reset counters'));
    expect(await screen.findByLabelText('Leader 20 HP')).toBeOnTheScreen();
    expect(shown('Hearts 0 Attack, 1 Defense')).toBeOnTheScreen();
    expect(shown('Clubs 0 Attack, 1 Defense')).toBeOnTheScreen();
    expect(shown('Diamonds 0 Attack, 1 Defense')).toBeOnTheScreen();
  });

  it('shows saved values after a restart, and a defeated Leader at 0', async () => {
    let used = resetCounters();
    used = { ...used, leader: 1, suits: { ...used.suits, spades: { attack: 2, defense: 1 } } };
    await saveCounters(mockDb.current!, used);
    await launch('/duel/counters');
    expect(await screen.findByLabelText('Leader 1 HP')).toBeOnTheScreen();
    expect(shown('Spades 2 Attack, 1 Defense')).toBeOnTheScreen();
    expect(screen.queryByText('Leader defeated')).toBeNull();

    await press('Leader HP, subtract 1');
    await press('Leader HP, subtract 1');
    expect(shown('Leader 0 HP')).toBeOnTheScreen();
    expect(screen.getByText('Leader defeated')).toBeOnTheScreen();
  });

  it('opens from an active duel and goes back to it, leaving the duel active', async () => {
    const db = mockDb.current!;
    const pressSet = await getInstalledSet(db, 'press.core');
    const stored = await deck('Press deck', 'press.core');
    await joinDuel(
      db,
      { seed: await loadSeed(), displayName: 'Ada' },
      'Press deck',
      snapshotDeck((await getDeck(db, stored.id))!.slots, () => pressSet),
      envelopeToText(buildOffer(bob, await bobDeck())),
    );
    await launch();
    expect(await screen.findByText('vs Bob')).toBeOnTheScreen();

    await fireEvent.press(screen.getByText('Counters'));
    expect(await screen.findByLabelText('Leader 20 HP')).toBeOnTheScreen();
    for (let i = 0; i < 20; i++) await press('Leader HP, subtract 1');
    expect(screen.getByText('Leader defeated')).toBeOnTheScreen();

    await act(() => router.back());
    expect(await screen.findByText('vs Bob')).toBeOnTheScreen();
    expect(useDuelStore.getState().duel?.state).toBe('active');
    expect(await listRows(db)).toEqual([]);
  });

  it('is not offered while hosting', async () => {
    await deck('Press deck', 'press.core');
    await launch();
    await fireEvent.press(await screen.findByText('Host a duel'));
    await fireEvent.press(await screen.findByText('Press deck'));
    expect(await screen.findByText('Have your opponent scan this')).toBeOnTheScreen();
    expect(screen.queryByText('Counters')).toBeNull();
  });
});
