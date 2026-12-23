import type { Db } from '@/db/types';
import { countDecksLosingCards } from '@/decks/repository';
import { ARCHIVE_LIMITS, UnsafeArchiveError } from '@/sets/archive';
import { commitSetImport, prepareLoadedSet, type PreparedSetImport } from '@/sets/importer';
import { packSet, type PackResult } from '@/sets/pack';
import { getInstalledSet, type InstalledSet } from '@/sets/repository';
import { MANIFEST_PATH, referencedImages, setManifestSchema } from '@/sets/schema';
import { compareVersions } from '@/sets/semver';
import type { SetStorage } from '@/sets/storage';

import { checkDraft, toProblem, type Problem } from './check';
import { imagePaths, toManifest, type Draft } from './draft';
import { recordRelease } from './repository';

const TOO_LARGE = 'This set is too large to share. Use fewer images, or smaller ones.';

/** The higher of the draft's latest release and the installed version of its set, if any. */
function highestVersion(released: string | null, installed: string | null): string | null {
  if (!released || !installed) return released ?? installed;
  return compareVersions(released, installed) >= 0 ? released : installed;
}

/** 1.0.0 for a first release, otherwise the next minor version. */
export function suggestVersion(released: string | null, installed: string | null): string {
  const highest = highestVersion(released, installed);
  if (!highest) return '1.0.0';
  const [major, minor] = highest.split(/[-+]/)[0]!.split('.').map(Number);
  return `${major}.${minor! + 1}.0`;
}

/** Why a version can't be released, or null if it can. */
export function versionProblem(
  version: string,
  released: string | null,
  installed: string | null,
): string | null {
  const parsed = setManifestSchema.shape.version.safeParse(version);
  if (!parsed.success) return 'Use three numbers, such as 1.0.0.';
  const highest = highestVersion(released, installed);
  try {
    if (highest && compareVersions(version, highest) <= 0) {
      return `The version must be higher than ${highest}.`;
    }
  } catch {
    return 'Use smaller numbers.';
  }
  return null;
}

export interface PreparedRelease {
  draftId: string;
  version: string;
  zip: Uint8Array;
  prepared: PreparedSetImport;
  /** Decks on this device using cards that this release no longer has. */
  decksLosingCards: number;
}

export type ReleaseCheck =
  { ok: true; release: PreparedRelease } | { ok: false; error: string; problems: Problem[] };

/** Packs `set.json` and images already in memory. Images are stored, not compressed again. */
function pack(files: ReadonlyMap<string, Uint8Array>): PackResult {
  let total = 0;
  for (const bytes of files.values()) total += bytes.length;
  if (total > ARCHIVE_LIMITS.archiveBytes) throw new Error(TOO_LARGE);
  try {
    return packSet((path) => files.get(path) ?? null, { storeImages: true });
  } catch (error) {
    if (error instanceof UnsafeArchiveError) throw new Error(TOO_LARGE);
    throw error;
  }
}

async function readFiles(storage: SetStorage, dir: string, paths: Iterable<string>) {
  const files = new Map<string, Uint8Array>();
  for (const path of paths) {
    const bytes = await storage.readFile(dir, path);
    if (bytes) files.set(path, bytes);
  }
  return files;
}

/** Checks a saved draft and packs it. Writes nothing: `commitRelease` does. */
export async function prepareRelease(
  db: Db,
  drafts: SetStorage,
  draft: Draft,
  version: string,
): Promise<ReleaseCheck> {
  const fail = (error: string, problems: Problem[] = []): ReleaseCheck => ({
    ok: false,
    error,
    problems,
  });
  const { content } = draft;
  const problems = checkDraft(content);
  if (problems.length > 0) return fail('Fix these problems before releasing:', problems);
  const installed = await getInstalledSet(db, content.setId);
  const wrongVersion = versionProblem(version, draft.releasedVersion, installed?.version ?? null);
  if (wrongVersion) return fail(wrongVersion);

  const files = await readFiles(drafts, draft.id, imagePaths(content));
  const manifest = JSON.stringify(toManifest(content, version), null, 2);
  files.set(MANIFEST_PATH, new TextEncoder().encode(`${manifest}\n`));
  const packed = pack(files);
  if (!packed.ok) {
    const found = packed.issues.map((issue) => toProblem(content, issue));
    return fail('Fix these problems before releasing:', found);
  }
  const prepared = await prepareLoadedSet(db, packed.loaded);
  const decksLosingCards = installed ? await countDecksLosingCards(db, packed.manifest) : 0;
  return {
    ok: true,
    release: { draftId: draft.id, version, zip: packed.zip, prepared, decksLosingCards },
  };
}

/**
 * Installs a prepared release in the Library, then records it on the draft. If installing fails,
 * nothing has changed and the same version can be tried again.
 */
export async function commitRelease(
  db: Db,
  sets: SetStorage,
  { draftId, version, prepared }: PreparedRelease,
): Promise<InstalledSet> {
  const installed = await commitSetImport(db, sets, prepared);
  await recordRelease(db, draftId, version, installed.contentHash);
  return installed;
}

/** The installed set, if it is still exactly the draft's latest release. */
export async function getLatestRelease(db: Db, draft: Draft): Promise<InstalledSet | null> {
  if (!draft.releasedHash) return null;
  const installed = await getInstalledSet(db, draft.content.setId);
  return installed?.contentHash === draft.releasedHash ? installed : null;
}

/** Reads every file of an installed set: its original `set.json` and its images. */
export function readInstalledFiles(
  sets: SetStorage,
  installed: InstalledSet,
): Promise<Map<string, Uint8Array>> {
  const images = referencedImages(installed.manifest).map((ref) => ref.path);
  return readFiles(sets, installed.dir, new Set([MANIFEST_PATH, ...images]));
}

/** Packs an installed set again, with the same content hash. */
export async function packInstalled(
  sets: SetStorage,
  installed: InstalledSet,
): Promise<Uint8Array> {
  const packed = pack(await readInstalledFiles(sets, installed));
  if (!packed.ok || packed.contentHash !== installed.contentHash) {
    throw new Error("This release's files are damaged. Release a new version instead.");
  }
  return packed.zip;
}
