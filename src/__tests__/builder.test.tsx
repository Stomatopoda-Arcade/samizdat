import {
  act,
  cleanup,
  fireEvent,
  renderRouter,
  screen,
  waitFor,
  within,
} from 'expo-router/testing-library';

import { addCard, type Draft, type DraftContent } from '@/builder/draft';
import { buildDraft, countDrafts, getDraft, insertDraft, listDrafts } from '@/builder/repository';
import { useBuilderStore } from '@/builder/store';
import { createDeck, updateSlot } from '@/decks/repository';
import { createIdentity } from '@/identity/service';
import { useIdentityStore } from '@/identity/store';
import { readSetArchive } from '@/sets/archive';
import { DEMO_SET_ID } from '@/sets/demo';
import { installSet, removeSet } from '@/sets/installer';
import { resetLibraryStart, useLibraryStore } from '@/sets/library';
import { getInstalledSet, setAppState } from '@/sets/repository';
import { cardRef } from '@/sets/schema';
import { readyContent } from '@/test/draftFixtures';
import * as memory from '@/test/memorySecureStore';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { loadedSet, openMigratedDb } from '@/test/setDb';
import { WEBP_BYTES } from '@/test/setFixtures';

jest.mock('expo-secure-store', () => require('@/test/memorySecureStore').mockModule);
jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

const mockDb: { current: TestDb | null } = { current: null };
jest.mock('@/db', () => ({ getDb: async () => mockDb.current }));

const mockSets: { current: MemorySetStorage } = { current: null as never };
jest.mock('@/sets/expoStorage', () => ({
  get expoSetStorage() {
    return mockSets.current;
  },
}));
const mockDrafts: { current: MemorySetStorage } = { current: null as never };
jest.mock('@/builder/storage', () => ({
  ...jest.requireActual('@/builder/storage'),
  getDraftStorage: () => mockDrafts.current,
}));
jest.mock('@/sets/files', () => ({ pickSetFile: async () => null }));
jest.mock('@/sets/demoAsset', () => ({ loadDemoSetBytes: async () => new Uint8Array() }));

const mockConfirm = jest.fn(async (..._args: unknown[]) => true);
jest.mock('@/ui/confirm', () => ({ confirm: (...args: unknown[]) => mockConfirm(...args) }));
const mockChoose = jest.fn();
jest.mock('@/builder/images', () => ({ chooseImage: (...args: unknown[]) => mockChoose(...args) }));
const mockShare = jest.fn(async (..._args: unknown[]) => {});
jest.mock('@/builder/share', () => ({
  shareReleaseFile: (...args: unknown[]) => mockShare(...args),
}));

// pdfkit's Node build draws the real PDF; image conversion is native, and has its own tests.
jest.mock('pdfkit', () => jest.requireActual('../../node_modules/pdfkit/js/pdfkit.js'));
jest.mock('@/print/appFonts', () => ({
  loadAppFonts: async () => {
    const { readFileSync } = require('node:fs');
    const font = (style: string) =>
      new Uint8Array(readFileSync(`node_modules/dejavu-fonts-ttf/ttf/DejaVuSansMono${style}.ttf`));
    return {
      regular: font(''),
      bold: font('-Bold'),
      italic: font('-Oblique'),
      boldItalic: font('-BoldOblique'),
    };
  },
}));
const mockPrepare = jest.fn(async (..._args: unknown[]) => new Map());
jest.mock('@/print/appImages', () => ({
  prepareAppImages: (...args: unknown[]) => mockPrepare(...args),
}));

const db = () => mockDb.current!;

async function launch(initialUrl: string) {
  await cleanup();
  useIdentityStore.setState({ status: 'loading', identity: null, loadError: null });
  await renderRouter('./app', { initialUrl });
  await waitFor(() => expect(useIdentityStore.getState().status).toBe('ready'));
}

const addDraft = (content: DraftContent) => insertDraft(db(), buildDraft(content));
const saved = async (draft: Draft) => {
  await useBuilderStore.getState().flush();
  return (await getDraft(db(), draft.id))!.content;
};
const press = async (text: string | RegExp) => fireEvent.press(await screen.findByText(text));
const pressLabel = async (label: string) => fireEvent.press(await screen.findByLabelText(label));
const type = async (label: string, text: string) =>
  fireEvent.changeText(await screen.findByLabelText(label), text);

beforeEach(async () => {
  memory.reset();
  jest.clearAllMocks();
  mockConfirm.mockImplementation(async () => true);
  mockShare.mockImplementation(async () => {});
  await useBuilderStore.getState().close();
  mockDb.current = await openMigratedDb();
  mockSets.current = new MemorySetStorage();
  mockDrafts.current = new MemorySetStorage();
  resetLibraryStart();
  useLibraryStore.setState({ revision: 0, startError: null });
  await createIdentity(db(), 'Ada');
  await setAppState(db(), 'demo_set_offered', '1');
});
afterEach(async () => {
  await useBuilderStore.getState().close();
  db().close();
});

describe('starting a set', () => {
  it('is reached from an empty Library and starts in a new universe with the user as author', async () => {
    await launch('/');
    await press('Set builder');
    expect(await screen.findByText(/A set is a group of/)).toBeOnTheScreen();
    await press('New set');
    await press('Start set');
    expect(await screen.findByText(/Name the set and its universe/)).toBeOnTheScreen();
    await type('Set name', 'Harbour Nights');
    await type('Universe name', 'Harbour');
    await press('Start set');
    expect(await screen.findByText('Add Hearts Character')).toBeOnTheScreen();
    const [draft] = await listDrafts(db());
    expect(draft!.content).toMatchObject({
      name: 'Harbour Nights',
      authors: ['Ada'],
      universe: { name: 'Harbour' },
    });
  });

  it('can join the universe of an installed set or of another draft', async () => {
    await installSet(db(), mockSets.current, loadedSet());
    await addDraft(readyContent());
    await launch('/drafts/new');
    await type('Set name', 'Second');
    expect(await screen.findByText('Harbour')).toBeOnTheScreen();
    await press('Test Universe');
    await press('Start set');
    await screen.findByText('Add Hearts Character');
    const second = (await listDrafts(db())).find((d) => d.content.name === 'Second');
    expect(second!.content.universe.id).toBe('test');
  });

  it('keeps drafts out of search and the deck builder', async () => {
    await addDraft(readyContent());
    await launch('/search');
    await type('Search by name or tag', 'Sailor');
    expect(await screen.findByText('No cards match “Sailor”.')).toBeOnTheScreen();
    await launch('/decks/choose-set');
    expect(await screen.findByText(/Install a set before building a deck/)).toBeOnTheScreen();
  });

  it('lists drafts with their cards, release and problems', async () => {
    await addDraft(readyContent());
    const content = readyContent('Broken');
    content.aces[0]!.name = '';
    await insertDraft(db(), buildDraft(content, { version: '1.2.0', hash: 'x' }));
    await launch('/drafts');
    expect(await screen.findByText(/8 cards\s+Not released\s+✓ Ready/)).toBeOnTheScreen();
    expect(screen.getByText(/Version 1\.2\.0 released\s+⚠ 1 problem to fix/)).toBeOnTheScreen();
  });
});

describe('draft page', () => {
  it('lists problems, each opening the card to fix', async () => {
    const content = readyContent();
    content.characters[1]!.abilities.tier2 = { name: 'Two', text: '' };
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}`);
    await press('⚠ hearts Sailor: Tier 2 text is missing');
    expect(await screen.findByText('Tier 2 text is missing')).toBeOnTheScreen();
    await type('Tier 2 text', 'Draw a card.');
    await waitFor(() => expect(screen.queryByText('Tier 2 text is missing')).toBeNull());
    expect((await saved(draft)).characters[1]!.abilities.tier2.text).toBe('Draw a card.');
  });

  it('adds cards up to 8 per suit and type', async () => {
    let content = readyContent();
    for (let i = 0; i < 6; i++) content = addCard(content, 'character', 'spades').content;
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}`);
    await press('Add Spades Character');
    expect(await screen.findByLabelText('Base Attack: 0')).toBeOnTheScreen();
    expect((await saved(draft)).characters.filter((c) => c.suit === 'spades')).toHaveLength(8);
    await launch(`/drafts/${draft.id}`);
    expect(
      await screen.findByText(/Spades has 8 Characters\. A suit can have at most 8\./),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Add Spades Character')).toBeNull();
    expect(screen.getByText('Add Spades Ace')).toBeOnTheScreen();
  });

  it('deletes after confirming, and keeps a released set installed', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}/release`);
    await press('Release and share');
    await screen.findByText(/Version 1\.0\.0 is released/);
    await launch(`/drafts/${draft.id}`);
    mockConfirm.mockImplementationOnce(async () => false);
    await press('Delete draft');
    expect(await countDrafts(db())).toBe(1);
    await press('Delete draft');
    expect(await screen.findByText('New set')).toBeOnTheScreen();
    expect(await countDrafts(db())).toBe(0);
    expect(await getInstalledSet(db(), draft.content.setId)).not.toBeNull();
  });

  it('warns that a draft that was never released is lost', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}`);
    mockConfirm.mockImplementationOnce(async () => false);
    await press('Delete draft');
    expect(mockConfirm.mock.calls[0]![1]).toContain("can't be recovered");
  });

  it('edits the set and universe details', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}/details`);
    await type('Set description', 'About.');
    await type('Universe name', '');
    expect(await screen.findByText('Universe name is missing')).toBeOnTheScreen();
    await type('New author', 'Grace');
    await press('Add author');
    await pressLabel('Remove author Ada');
    expect(await saved(draft)).toMatchObject({
      description: 'About.',
      authors: ['Grace'],
      universe: { name: '' },
    });
    expect(screen.getByLabelText('Set description').props.maxLength).toBe(1000);
    expect(screen.getByText('6 / 1000')).toBeOnTheScreen();
  });

  it('says so when a change could not be saved', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}/details`);
    await screen.findByLabelText('Set name');
    await db().execAsync('ALTER TABLE set_drafts RENAME TO hidden');
    await type('Set name', 'Kept on screen');
    await act(() => useBuilderStore.getState().flush());
    expect(await screen.findByText(/latest changes aren't saved/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Set name').props.value).toBe('Kept on screen');
    await db().execAsync('ALTER TABLE hidden RENAME TO set_drafts');
  });
});

describe('card editor', () => {
  const open = async (content: DraftContent, cardId: string) => {
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}/card/${cardId}`);
    await screen.findByLabelText('Name');
    return draft;
  };

  it('edits every part of a Character', async () => {
    const content = readyContent();
    const draft = await open(content, content.characters[0]!.id);
    await type('Name', 'Pilot');
    await pressLabel('Hearts');
    expect(screen.getByLabelText('Decrease Base Attack')).toBeDisabled();
    expect(screen.getByLabelText('Decrease Base Defense')).toBeDisabled();
    for (let i = 0; i < 6; i++) await pressLabel('Increase Base Attack');
    expect(screen.getByLabelText('Increase Base Attack')).toBeDisabled();
    await type('Tier 3 name', 'Steer III');
    await type('Leader ability text', 'Lead on.');
    await type('New tag', 'sailor');
    await fireEvent(screen.getByLabelText('New tag'), 'endEditing');
    await type('Flavor text', 'Ahoy.');
    expect((await saved(draft)).characters[0]).toMatchObject({
      id: content.characters[0]!.id,
      name: 'Pilot',
      suit: 'hearts',
      baseAttack: 6,
      baseDefense: 1,
      abilities: { tier3: { name: 'Steer III' } },
      leader: { text: 'Lead on.' },
      tags: ['sailor'],
      flavor: 'Ahoy.',
    });
  });

  it('offers the standard Ace timings and custom text', async () => {
    const content = readyContent();
    content.aces[0]!.timing = 'During combat.';
    const draft = await open(content, content.aces[0]!.id);
    expect(screen.getByLabelText('Custom timing').props.value).toBe('During combat.');
    await press('After blockers are declared.');
    expect(screen.queryByLabelText('Custom timing')).toBeNull();
    expect((await saved(draft)).aces[0]!.timing).toBe('After blockers are declared.');
    await press('Custom');
    await type('Custom timing', 'At dawn.');
    await type('Effect name', 'Squall');
    expect((await saved(draft)).aces[0]).toMatchObject({
      timing: 'At dawn.',
      effect: { name: 'Squall', text: 'Draw a card.' },
    });
  });

  it('refuses to move a card into a full suit', async () => {
    let content = readyContent();
    for (let i = 0; i < 7; i++) content = addCard(content, 'ace', 'clubs').content;
    const draft = await open(content, content.aces[0]!.id);
    await pressLabel('Clubs');
    expect(screen.getByText('Clubs already has 8 Aces, the limit.')).toBeOnTheScreen();
    expect((await saved(draft)).aces[0]!.suit).toBe('spades');
  });

  it('previews an unfinished card with placeholders', async () => {
    const added = addCard(readyContent(), 'character', 'hearts');
    await open(added.content, added.cardId);
    await type('Name', 'Stowaway');
    await press('Preview card');
    const card = within(await screen.findByTestId('card-view'));
    expect(card.getByText('Stowaway')).toBeOnTheScreen();
    expect(card.getAllByText(/No name yet/)).toHaveLength(4);
  });

  it('chooses, keeps on failure and removes art', async () => {
    const content = readyContent();
    const draft = await open(content, content.aces[0]!.id);
    mockChoose.mockResolvedValueOnce({ bytes: WEBP_BYTES, extension: 'webp' });
    await press('Choose from photos');
    expect(await screen.findByTestId('image-art')).toBeOnTheScreen();
    expect(mockChoose).toHaveBeenCalledWith('photos', 'art');
    const { image } = (await saved(draft)).aces[0]!;
    mockChoose.mockRejectedValueOnce(new Error("couldn't be read"));
    await press('Choose from files');
    expect(await screen.findByText("couldn't be read")).toBeOnTheScreen();
    mockChoose.mockResolvedValueOnce(null);
    await press('Choose from files');
    await waitFor(() => expect(screen.queryByText("couldn't be read")).toBeNull());
    expect((await saved(draft)).aces[0]!.image).toBe(image);
    await press('Remove art');
    await waitFor(() => expect(screen.queryByTestId('image-art')).toBeNull());
    expect((await saved(draft)).aces[0]!.image).toBeNull();
  });

  it('removes the card after confirming', async () => {
    const content = readyContent();
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}`);
    await press('spades Storm');
    await press('Remove Ace');
    expect(await screen.findByText('hearts Storm')).toBeOnTheScreen();
    await waitFor(() => expect(screen.queryByText('spades Storm')).toBeNull());
    expect((await saved(draft)).aces).toHaveLength(3);
  });
});

it('sets a frame for one suit', async () => {
  const draft = await addDraft(readyContent());
  await launch(`/drafts/${draft.id}/frames`);
  mockChoose.mockResolvedValueOnce({ bytes: WEBP_BYTES, extension: 'webp' });
  const buttons = await screen.findAllByText('Choose from files');
  await fireEvent.press(buttons[3]!);
  expect(await screen.findByTestId('image-clubs')).toBeOnTheScreen();
  expect(mockChoose).toHaveBeenCalledWith('files', 'frame');
  expect(Object.keys((await saved(draft)).frames)).toEqual(['clubs']);
});

describe('editing a copy', () => {
  it('starts a new release, then reopens the same draft', async () => {
    await installSet(db(), mockSets.current, loadedSet({ version: '1.2.0' }));
    await launch('/set/test.set');
    await press('Edit a copy');
    expect(await screen.findByText(/For a set you wrote\..*replaces/)).toBeOnTheScreen();
    await press('Start a new release');
    expect(await screen.findByText(/Version 1\.2\.0 released/)).toBeOnTheScreen();
    await launch('/copy/test.set');
    await press('Open your draft');
    await screen.findByText(/Version 1\.2\.0 released/);
    expect(await countDrafts(db())).toBe(1);
  });

  it('starts a separate set with a name', async () => {
    await installSet(db(), mockSets.current, loadedSet({ authors: ['Grace'] }));
    await launch('/copy/test.set');
    await type("New set's name", 'Mine');
    await press('Start a new set');
    expect(await screen.findByText(/Not released yet/)).toBeOnTheScreen();
    const [draft] = await listDrafts(db());
    expect(draft!.content).toMatchObject({ name: 'Mine', authors: ['Grace', 'Ada'] });
    expect(draft!.content.setId).not.toBe('test.set');
  });

  it('only offers a new set for the demo set', async () => {
    await installSet(db(), mockSets.current, loadedSet({ id: DEMO_SET_ID }));
    // The bundled demo in this test is empty, so the upgrade check at launch is skipped.
    await launch(`/copy/${DEMO_SET_ID}`);
    expect(await screen.findByText('Start a new set')).toBeOnTheScreen();
    expect(screen.queryByText('Start a new release')).toBeNull();
  });
});

describe('releasing', () => {
  const zipOf = (call: number) => readSetArchive(mockShare.mock.calls[call]![0] as Uint8Array);

  it('installs and shares version 1.0.0, then suggests 1.1.0', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}/release`);
    expect(await screen.findByText(/Everyone who receives the set/)).toBeOnTheScreen();
    expect(screen.getByText('Ada')).toBeOnTheScreen();
    expect(screen.queryByText('Share set file')).toBeNull();
    await press('Release and share');
    expect(await screen.findByText(/Version 1\.0\.0 is released/)).toBeOnTheScreen();
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    expect(mockShare.mock.calls[0]!.slice(1)).toEqual(['Harbour Nights', '1.0.0', 'zip']);
    const installed = await getInstalledSet(db(), draft.content.setId);
    expect(zipOf(0).contentHash).toBe(installed!.contentHash);
    await waitFor(() => expect(screen.getByLabelText('Version').props.value).toBe('1.1.0'));
    await type('Version', '1.0.0');
    expect(await screen.findByText('The version must be higher than 1.0.0.')).toBeOnTheScreen();
  });

  it('shares the same release again after edits, until its set is removed', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}/release`);
    await press('Release and share');
    await screen.findByText('Share set file');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    await act(async () => useBuilderStore.getState().edit((c) => ({ ...c, name: 'Edited' })));
    await press('Share set file');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(2));
    expect(zipOf(1).contentHash).toBe(zipOf(0).contentHash);
    expect(zipOf(1).manifest.name).toBe('Harbour Nights');

    await removeSet(db(), mockSets.current, draft.content.setId);
    await launch(`/drafts/${draft.id}/release`);
    await screen.findByText('Release and share');
    expect(screen.queryByText('Share set file')).toBeNull();
  });

  it('counts as released even when sharing fails', async () => {
    const draft = await addDraft(readyContent());
    mockShare.mockRejectedValueOnce(new Error('no share sheet'));
    await launch(`/drafts/${draft.id}/release`);
    await press('Release and share');
    expect(await screen.findByText('no share sheet')).toBeOnTheScreen();
    expect(screen.getByText(/Version 1\.0\.0 is released/)).toBeOnTheScreen();
    expect((await getDraft(db(), draft.id))!.releasedVersion).toBe('1.0.0');
  });

  it('asks before decks lose cards', async () => {
    const content = readyContent();
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}/release`);
    await press('Release and share');
    await screen.findByText('Share set file');
    const deck = await createDeck(db(), 'Mine', content.setId);
    await updateSlot(db(), deck.id, 'aceSpades', cardRef(content.setId, content.aces[0]!.id));
    await act(async () =>
      useBuilderStore.getState().edit((c) => ({ ...c, aces: readyContent().aces })),
    );
    mockConfirm.mockImplementationOnce(async () => false);
    await press('Release and share');
    await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(1));
    expect(mockConfirm.mock.calls[0]![1]).toContain('1 deck on this device uses cards');
    expect((await getInstalledSet(db(), content.setId))!.version).toBe('1.0.0');
  });

  it('lists the problems of a draft that is not ready', async () => {
    const content = readyContent();
    content.aces[0]!.effect.text = '';
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}/release`);
    expect(await screen.findByText(/spades Storm: Effect text is missing/)).toBeOnTheScreen();
    expect(screen.queryByText('Release and share')).toBeNull();
  });
});

describe('backup notice', () => {
  it('says drafts are not in the backup only when there are some', async () => {
    await launch('/profile/export');
    await screen.findByText('Export backup');
    expect(screen.queryByText(/Set drafts aren't in the backup/)).toBeNull();
    await addDraft(readyContent());
    await launch('/profile/export');
    expect(await screen.findByText(/Set drafts aren't in the backup/)).toBeOnTheScreen();
  });
});

describe('exporting a PDF', () => {
  const shared = () => mockShare.mock.calls.at(-1) as [Uint8Array, string, string, string];
  const pageSizes = (pdf: Uint8Array) => [
    ...new Set(
      Buffer.from(pdf)
        .toString('latin1')
        .match(/\/MediaBox \[[^\]]+\]/g),
    ),
  ];

  it('exports an imported set from its page, in A4', async () => {
    await installSet(db(), mockSets.current, loadedSet({ version: '1.2.0', name: 'Imported' }));
    await launch('/set/test.set');
    await press('Export PDF');
    const { contentHash } = (await getInstalledSet(db(), 'test.set'))!;
    expect(await screen.findByText(contentHash.slice(0, 12))).toBeOnTheScreen();
    await press('Export and share PDF');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    const [pdf, ...rest] = shared();
    expect(rest).toEqual(['Imported', '1.2.0', 'pdf']);
    expect(Buffer.from(pdf.subarray(0, 5)).toString()).toBe('%PDF-');
    expect(pageSizes(pdf)).toEqual(['/MediaBox [0 0 595.28 841.89]']);
  });

  it('exports in US Letter', async () => {
    await installSet(db(), mockSets.current, loadedSet());
    await launch('/print/test.set');
    await press('US Letter');
    await press('Export and share PDF');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    expect(pageSizes(shared()[0])).toEqual(['/MediaBox [0 0 612 792]']);
  });

  it('is offered for the demo set', async () => {
    await installSet(db(), mockSets.current, loadedSet({ id: DEMO_SET_ID }));
    await launch(`/set/${DEMO_SET_ID}`);
    expect(await screen.findByText('Export PDF')).toBeOnTheScreen();
  });

  it('is offered for a release, not its later edits, and not before one', async () => {
    const draft = await addDraft(readyContent());
    await launch(`/drafts/${draft.id}/release`);
    await screen.findByText('Release and share');
    expect(screen.queryByText('Export PDF')).toBeNull();
    await press('Release and share');
    await screen.findByText('Share set file');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    await act(async () => useBuilderStore.getState().edit((c) => ({ ...c, name: 'Edited' })));
    await press('Export PDF');
    await press('Export and share PDF');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(2));
    expect(shared().slice(1)).toEqual(['Harbour Nights', '1.0.0', 'pdf']);
  });

  it('names characters it cannot print before exporting anyway', async () => {
    const content = readyContent();
    content.aces[0]!.flavor = 'Big 🌊 wave';
    const draft = await addDraft(content);
    await launch(`/drafts/${draft.id}/release`);
    await press('Release and share');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    await launch(`/print/${content.setId}`);
    await press('Export and share PDF');
    expect(await screen.findByText(/Storm: Flavor text has 🌊/)).toBeOnTheScreen();
    expect(mockShare).toHaveBeenCalledTimes(1);
    await press('Export anyway');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(2));
  });

  it('shows an error and keeps the set when it fails', async () => {
    await installSet(db(), mockSets.current, loadedSet());
    mockPrepare.mockRejectedValueOnce(new Error('bad image'));
    await launch('/print/test.set');
    await press('Export and share PDF');
    expect(await screen.findByText('bad image')).toBeOnTheScreen();
    expect(mockShare).not.toHaveBeenCalled();
    expect(await getInstalledSet(db(), 'test.set')).not.toBeNull();
  });
});
