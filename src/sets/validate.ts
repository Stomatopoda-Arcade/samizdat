import type { z } from 'zod';

import {
  referencedImages,
  SET_FORMAT,
  SET_FORMAT_VERSION,
  setManifestSchema,
  SUITS,
  type SetManifest,
  type Suit,
} from './schema';

/** One problem found in a set, with the manifest field (and card, when there is one) it concerns. */
export interface SetIssue {
  /** Field path such as `characters[3].abilities.tier2.text`, or an archive path. */
  path: string;
  message: string;
  /** The id of the card the issue concerns, when it concerns one. */
  card?: string;
}

/** Thrown when a file is not a Samizdat set at all. */
export class NotASetError extends Error {
  override name = 'NotASetError';
  constructor(detail = 'This file is not a Samizdat set.') {
    super(detail);
  }
}

/** Thrown when a set uses a newer format than this app understands. */
export class UnsupportedSetFormatError extends Error {
  override name = 'UnsupportedSetFormatError';
  constructor(version: number) {
    super(
      `This set uses format version ${version}, which this version of Samizdat doesn't support. ` +
        'Update the app to import it.',
    );
  }
}

/** Thrown when a set fails validation. Carries every issue found, not just the first. */
export class SetValidationError extends Error {
  override name = 'SetValidationError';
  constructor(readonly issues: readonly SetIssue[]) {
    super(
      issues.length === 1
        ? `This set has a problem: ${formatIssue(issues[0]!)}`
        : `This set has ${issues.length} problems.`,
    );
  }
}

export function formatIssue(issue: SetIssue): string {
  const where = issue.card ? `${issue.path} (card "${issue.card}")` : issue.path;
  return `${where}: ${issue.message}`;
}

export function formatPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const key of path) {
    if (typeof key === 'number') out += `[${key}]`;
    else out += out ? `.${String(key)}` : String(key);
  }
  return out || '(manifest)';
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The id of the card at `characters[i]` / `aces[i]`, read leniently from unvalidated input. */
function cardIdAt(raw: unknown, path: readonly PropertyKey[]): string | undefined {
  const [list, index] = path;
  if ((list !== 'characters' && list !== 'aces') || typeof index !== 'number') return undefined;
  if (!isRecord(raw)) return undefined;
  const items = raw[list];
  if (!Array.isArray(items)) return undefined;
  const item: unknown = items[index];
  return isRecord(item) && typeof item.id === 'string' && item.id ? item.id : undefined;
}

function issueMessage(issue: z.core.$ZodIssue): string {
  switch (issue.code) {
    case 'invalid_type':
      if (issue.input === undefined) return 'is required';
      return `must be ${issue.expected === 'int' ? 'a whole number' : `a${/^[aeiou]/.test(issue.expected) ? 'n' : ''} ${issue.expected}`}`;
    case 'invalid_value':
      return issue.values.length === 1
        ? `must be ${JSON.stringify(issue.values[0])}`
        : `must be one of ${issue.values.map((v) => JSON.stringify(v)).join(', ')}`;
    default:
      return issue.message;
  }
}

/** Converts zod issues to SetIssues, splitting unknown-key issues into one per key. */
function toSetIssues(raw: unknown, issues: readonly z.core.$ZodIssue[]): SetIssue[] {
  const out: SetIssue[] = [];
  for (const issue of issues) {
    const card = cardIdAt(raw, issue.path);
    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        out.push({ path: formatPath([...issue.path, key]), message: 'is not a known field', card });
      }
      continue;
    }
    out.push({ path: formatPath(issue.path), message: issueMessage(issue), card });
  }
  return out;
}

/**
 * Cross-field rules that a per-field schema can't express: card ids unique across Characters
 * and Aces, and suit balance. Reads the input leniently so these run even when some fields
 * are invalid, and every problem is reported in one pass.
 */
export function checkCrossFieldRules(raw: unknown): SetIssue[] {
  if (!isRecord(raw)) return [];
  const issues: SetIssue[] = [];

  const seen = new Map<string, string>();
  for (const list of ['characters', 'aces'] as const) {
    const items = raw[list];
    if (!Array.isArray(items)) continue;
    items.forEach((item: unknown, i) => {
      if (!isRecord(item) || typeof item.id !== 'string' || !item.id) return;
      const path = `${list}[${i}].id`;
      const first = seen.get(item.id);
      if (first) {
        issues.push({
          path,
          card: item.id,
          message: `duplicates the card id "${item.id}" already used at ${first}`,
        });
      } else {
        seen.set(item.id, path);
      }
    });
  }

  for (const [list, label] of [
    ['characters', 'Characters'],
    ['aces', 'Aces'],
  ] as const) {
    const items = raw[list];
    if (!Array.isArray(items)) continue;
    if (items.length === 0) {
      issues.push({ path: list, message: `a set needs ${label} in every suit, but has none` });
      continue;
    }
    const counts = new Map<string, number>(SUITS.map((s) => [s, 0]));
    for (const item of items) {
      if (isRecord(item) && typeof item.suit === 'string' && counts.has(item.suit)) {
        counts.set(item.suit, counts.get(item.suit)! + 1);
      }
    }
    if (new Set(counts.values()).size > 1) {
      const summary = SUITS.map((s) => `${s} ${counts.get(s)}`).join(', ');
      issues.push({
        path: list,
        message: `every suit needs the same number of ${label} (found ${summary})`,
      });
    }
  }
  return issues;
}

/**
 * The images a manifest references, read leniently from unvalidated input so missing or
 * disguised images are reported alongside other problems.
 */
export function referencedImagesOf(raw: unknown): ReturnType<typeof referencedImages> {
  if (!isRecord(raw)) return [];
  const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
  const cards = (v: unknown) =>
    (Array.isArray(v) ? v : []).map((item: unknown) => ({
      id: isRecord(item) ? (str(item.id) ?? '') : '',
      image: isRecord(item) ? str(item.image) : undefined,
    }));
  const frames: Partial<Record<Suit, string>> = {};
  if (isRecord(raw.frames)) for (const suit of SUITS) frames[suit] = str(raw.frames[suit]);
  return referencedImages({
    frames,
    characters: cards(raw.characters),
    aces: cards(raw.aces),
  }).map((ref) => (ref.card ? ref : { path: ref.path, field: ref.field }));
}

export type ManifestResult =
  { ok: true; manifest: SetManifest } | { ok: false; issues: SetIssue[] };

/**
 * Validates a parsed `set.json`. Throws NotASetError or UnsupportedSetFormatError when the
 * input isn't a set this app can read at all; otherwise returns the manifest or every issue.
 */
export function validateManifest(raw: unknown): ManifestResult {
  if (!isRecord(raw) || raw.format !== SET_FORMAT) throw new NotASetError();
  const version = raw.formatVersion;
  if (typeof version === 'number' && Number.isInteger(version) && version > SET_FORMAT_VERSION) {
    throw new UnsupportedSetFormatError(version);
  }

  const parsed = setManifestSchema.safeParse(raw, { reportInput: true });
  const issues = [
    ...(parsed.success ? [] : toSetIssues(raw, parsed.error.issues)),
    ...checkCrossFieldRules(raw),
  ];
  if (issues.length > 0 || !parsed.success) return { ok: false, issues };
  return { ok: true, manifest: parsed.data };
}

/** Parses `set.json` text. A UTF-8 byte order mark is tolerated. */
export function parseManifestText(text: string): unknown {
  try {
    return JSON.parse(text.replace(/^﻿/, ''));
  } catch (error) {
    throw new NotASetError(
      `This file is not a valid Samizdat set: set.json is not valid JSON (${
        error instanceof Error ? error.message : String(error)
      }).`,
    );
  }
}
