import { createDeck, updateSlot } from '@/decks/repository';
import { readSetArchive } from '@/sets/archive';
import { packSet } from '@/sets/pack';
import { getInstalledSet } from '@/sets/repository';
import { cardRef, MANIFEST_PATH } from '@/sets/schema';
import { readyContent } from '@/test/draftFixtures';
import { MemorySetStorage } from '@/test/memorySetStorage';
import type { TestDb } from '@/test/nodeSqlite';
import { openMigratedDb } from '@/test/setDb';
import { json, manifest, PNG_BYTES } from '@/test/setFixtures';

import { removeCard, updateAce, type Draft } from '../draft';
import {
  commitRelease,
  getLatestRelease,
  packInstalled,
  prepareRelease,
  suggestVersion,
  versionProblem,
} from '../release';
import { buildDraft, getDraft, insertDraft, saveContent } from '../repository';
import { writeDraftFile } from '../storage';

jest.mock('expo-crypto', () => require('@/test/mockExpoCrypto').mockModule);

let db: TestDb;
let sets: MemorySetStorage;
let drafts: MemorySetStorage;
let draft: Draft;

beforeEach(async () => {
  db = await openMigratedDb();
  sets = new MemorySetStorage();
  drafts = new MemorySetStorage();
  const content = readyContent();
  content.aces[0]!.image = 'art/used.png';
  draft = await insertDraft(db, buildDraft(content));
  await writeDraftFile(drafts, draft.id, 'art/used.png', PNG_BYTES);
  await writeDraftFile(drafts, draft.id, 'art/unused.png', PNG_BYTES);
});
afterEach(() => db.close());

const reload = async () => (draft = (await getDraft(db, draft.id))!);

async function prepare(version = '1.0.0') {
  const result = await prepareRelease(db, drafts, draft, version);
  if (!result.ok) throw new Error(`${result.error} ${result.problems.map((p) => p.text)}`);
  return result.release;
}
async function release(version = '1.0.0') {
  const prepared = await prepare(version);
  await commitRelease(db, sets, prepared);
  await reload();
  return prepared;
}

describe('versions', () => {
  it.each([
    [null, null, '1.0.0'],
    ['1.2.3', null, '1.3.0'],
    ['1.2.3', '2.0.0', '2.1.0'],
    ['1.2.3', '1.0.0', '1.3.0'],
    ['1.2.0-beta.1', null, '1.3.0'],
  ])('after %s, with %s installed, suggests %s', (released, installed, expected) => {
    expect(suggestVersion(released, installed)).toBe(expected);
    expect(versionProblem(expected, released, installed)).toBeNull();
  });

  it('must be valid and higher than the latest release and the installed set', () => {
    expect(versionProblem('1.2.4', '1.2.3', null)).toBeNull();
    expect(versionProblem('1.2.0', '1.2.3', null)).toContain('higher than 1.2.3');
    expect(versionProblem('1.2.3', '1.2.3', null)).toContain('higher than 1.2.3');
    expect(versionProblem('1.3.0', '1.2.3', '2.0.0')).toContain('higher than 2.0.0');
    expect(versionProblem('v1', null, null)).toContain('three numbers');
    expect(versionProblem('99999999999999999999.0.0', '1.0.0', null)).not.toBeNull();
  });
});

describe('packing', () => {
  it('gives the same content hash with stored and compressed images', () => {
    const files: Record<string, Uint8Array> = {
      [MANIFEST_PATH]: json(manifest({ frames: { clubs: 'c.png' } })),
      'c.png': PNG_BYTES,
    };
    const read = (path: string) => files[path] ?? null;
    const [a, b] = [packSet(read), packSet(read, { storeImages: true })];
    if (!a.ok || !b.ok) throw new Error('invalid');
    expect(b.contentHash).toBe(a.contentHash);
    expect(b.loaded.contentHash).toBe(a.contentHash);
  });
});

describe('releasing', () => {
  it('makes a valid zip with only the images in use, installs it and records it', async () => {
    const { zip } = await release();
    const loaded = readSetArchive(zip);
    expect([...loaded.files.keys()].sort()).toEqual(['art/used.png', 'set.json']);
    expect(loaded.manifest).toMatchObject({ name: 'Harbour Nights', version: '1.0.0' });
    const installed = await getInstalledSet(db, draft.content.setId);
    expect(installed?.contentHash).toBe(loaded.contentHash);
    expect(draft).toMatchObject({ releasedVersion: '1.0.0', releasedHash: loaded.contentHash });
  });

  it('refuses a draft with problems, a version that is too low and a missing image', async () => {
    await release();
    expect(await prepareRelease(db, drafts, draft, '1.0.0')).toMatchObject({
      ok: false,
      error: 'The version must be higher than 1.0.0.',
    });
    await drafts.removeFile(draft.id, 'art/used.png');
    expect(await prepareRelease(db, drafts, draft, '1.1.0')).toMatchObject({
      ok: false,
      problems: [expect.objectContaining({ label: 'Art' })],
    });
    const broken = updateAce(draft.content, draft.content.aces[0]!.id, { name: '' });
    expect(await prepareRelease(db, drafts, { ...draft, content: broken }, '1.1.0')).toMatchObject({
      ok: false,
      problems: [expect.objectContaining({ label: 'Name' })],
    });
  });

  it('changes nothing when installing fails, and allows the same version again', async () => {
    const first = await release();
    const next = await prepare('1.1.0');
    sets.failOn('writeFile');
    await expect(commitRelease(db, sets, next)).rejects.toThrow('simulated');
    await reload();
    expect(draft.releasedVersion).toBe('1.0.0');
    expect((await getInstalledSet(db, draft.content.setId))?.contentHash).toBe(
      first.prepared.set.contentHash,
    );
    await release('1.1.0');
    expect(draft.releasedVersion).toBe('1.1.0');
  });

  it('counts decks that lose cards', async () => {
    await release();
    const { setId, aces } = draft.content;
    const deck = await createDeck(db, 'Mine', setId);
    await updateSlot(db, deck.id, 'aceSpades', cardRef(setId, aces[0]!.id));
    let content = draft.content;
    for (const a of aces) content = removeCard(content, a.id);
    const replacement = readyContent();
    await saveContent(db, draft.id, { ...content, aces: replacement.aces });
    await reload();
    expect((await prepare('1.1.0')).decksLosingCards).toBe(1);
  });

  it('refuses images too large to share', async () => {
    const content = readyContent('Big');
    const big = new Uint8Array(4 * 1024 * 1024);
    big.set(PNG_BYTES);
    content.characters = content.characters.flatMap((c) =>
      Array.from({ length: 4 }, (_, i) => ({ ...c, id: `${c.id}-${i}`, image: `${c.id}${i}.png` })),
    );
    const heavy = await insertDraft(db, buildDraft(content));
    for (const c of content.characters) await writeDraftFile(drafts, heavy.id, c.image!, big);
    await expect(prepareRelease(db, drafts, heavy, '1.0.0')).rejects.toThrow('too large');
  });
});

describe('sharing the latest release again', () => {
  it('gives the released set, whatever happened to the draft since', async () => {
    const { prepared } = await release();
    await saveContent(db, draft.id, { ...draft.content, name: 'Changed' });
    await reload();
    const latest = (await getLatestRelease(db, draft))!;
    const loaded = readSetArchive(await packInstalled(sets, latest));
    expect(loaded.contentHash).toBe(prepared.set.contentHash);
    expect(loaded.manifest.name).toBe('Harbour Nights');
  });

  it('is not possible once the set is gone or replaced', async () => {
    await release();
    expect(await getLatestRelease(db, { ...draft, releasedHash: 'other' })).toBeNull();
    await db.runAsync('DELETE FROM sets');
    expect(await getLatestRelease(db, draft)).toBeNull();
  });
});
