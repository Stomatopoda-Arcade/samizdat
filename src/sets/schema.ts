import { z } from 'zod';

/**
 * The Samizdat set format, version 1. This schema is the single source of truth: the app's
 * importer, the `set:pack` creator script and `docs/set-format/set.schema.json` all use it.
 *
 * Objects are strict: unknown keys are rejected so typos surface. New fields arrive in a
 * later `formatVersion`.
 */

export const SET_FORMAT = 'samizdat-set';
export const SET_FORMAT_VERSION = 1;
export const MANIFEST_PATH = 'set.json';

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'] as const;
export type Suit = (typeof SUITS)[number];

export const LIMITS = {
  idLength: 64,
  cardIdLength: 32,
  nameLength: 48,
  abilityTextLength: 600,
  flavorLength: 300,
  tags: 8,
  tagLength: 24,
  descriptionLength: 1000,
  authors: 16,
  authorLength: 64,
  licenseLength: 64,
  versionLength: 64,
  imagePathLength: 128,
  minStat: 0,
  /** A Character can't start at 0 Defense: the rules would defeat it on summoning. */
  minDefense: 1,
  /** The rules cap a Character's total Attack and total Defense at 6. */
  maxStat: 6,
} as const;

/**
 * The most Characters, and the most Aces, a suit can have in a set made with the in-app builder.
 * Not part of format version 1: importing and `set:pack` still accept larger sets.
 */
export const MAX_CARDS_PER_SUIT = 8;

export const DEFAULT_BASE_ATTACK = 0;
export const DEFAULT_BASE_DEFENSE = 1;

// Set and universe ids: lowercase letters, digits, `.` and `-`.
const ID_PATTERN = /^[a-z0-9.-]+$/;
// Card ids: lowercase letters, digits and `-`.
const CARD_ID_PATTERN = /^[a-z0-9-]+$/;
// https://semver.org/#is-there-a-suggested-regular-expression-regex-to-check-a-semver-string
const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
// Archive paths: `/`-separated segments of letters, digits, `.`, `_` and `-`. A segment can't
// start with `.`, which rules out `..`, `.` and hidden files.
const IMAGE_PATH_PATTERN = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(?:\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
// Plain text: no control characters (Unicode category Cc: U+0000–U+001F and U+007F–U+009F).
// Long texts may also contain line breaks and tabs. Spelled out rather than `\p{Cc}` so the
// pattern is the same in Hermes, Node and the generated JSON Schema.
const SINGLE_LINE_PATTERN = /^[^\u0000-\u001f\u007f-\u009f]*$/;
const MULTI_LINE_PATTERN = /^[^\u0000-\u0008\u000b-\u001f\u007f-\u009f]*$/;
const NOT_BLANK_PATTERN = /\S/;

const id = (max: number, pattern: RegExp, allowed: string) =>
  z
    .string()
    .min(1, 'must not be empty')
    .max(max, `must be at most ${max} characters`)
    .regex(pattern, `may only contain ${allowed}`);

export const setOrUniverseId = id(
  LIMITS.idLength,
  ID_PATTERN,
  'lowercase letters, digits, "." and "-"',
);
const cardId = id(LIMITS.cardIdLength, CARD_ID_PATTERN, 'lowercase letters, digits and "-"');

const singleLine = (max: number) =>
  z
    .string()
    .max(max, `must be at most ${max} characters`)
    .regex(SINGLE_LINE_PATTERN, 'must be a single line of plain text');

const multiLine = (max: number) =>
  z
    .string()
    .max(max, `must be at most ${max} characters`)
    .regex(MULTI_LINE_PATTERN, 'must be plain text');

const name = singleLine(LIMITS.nameLength).regex(NOT_BLANK_PATTERN, 'must not be blank');
const text = (max: number) => multiLine(max).regex(NOT_BLANK_PATTERN, 'must not be blank');

const imagePath = z
  .string()
  .max(LIMITS.imagePathLength, `must be at most ${LIMITS.imagePathLength} characters`)
  .regex(
    IMAGE_PATH_PATTERN,
    'must be a relative path of letters, digits, ".", "_" and "-" segments, none starting with "."',
  )
  .refine((path) => path !== MANIFEST_PATH, `must not be ${MANIFEST_PATH}`);

const stat = (fallback: number, min: number = LIMITS.minStat) =>
  z
    .number()
    .int('must be a whole number')
    .min(min, `must be at least ${min}`)
    .max(LIMITS.maxStat, `must be at most ${LIMITS.maxStat}`)
    .default(fallback);

const tags = z
  .array(singleLine(LIMITS.tagLength).regex(NOT_BLANK_PATTERN, 'must not be blank'))
  .max(LIMITS.tags, `must have at most ${LIMITS.tags} tags`);

export const suitSchema = z.enum(SUITS);

export const abilitySchema = z.strictObject({
  name,
  text: text(LIMITS.abilityTextLength),
});

export const characterSchema = z.strictObject({
  id: cardId,
  name,
  suit: suitSchema,
  baseAttack: stat(DEFAULT_BASE_ATTACK),
  baseDefense: stat(DEFAULT_BASE_DEFENSE, LIMITS.minDefense),
  abilities: z.strictObject({
    tier1: abilitySchema,
    tier2: abilitySchema,
    tier3: abilitySchema,
  }),
  leader: abilitySchema,
  tags: tags.optional(),
  flavor: multiLine(LIMITS.flavorLength).optional(),
  image: imagePath.optional(),
});

export const aceSchema = z.strictObject({
  id: cardId,
  name,
  suit: suitSchema,
  effect: z.strictObject({
    name: name.optional(),
    text: text(LIMITS.abilityTextLength),
  }),
  timing: text(LIMITS.abilityTextLength).optional(),
  tags: tags.optional(),
  flavor: multiLine(LIMITS.flavorLength).optional(),
  image: imagePath.optional(),
});

export const universeSchema = z.strictObject({
  id: setOrUniverseId,
  name,
  description: multiLine(LIMITS.descriptionLength).optional(),
});

export const framesSchema = z.strictObject({
  spades: imagePath.optional(),
  hearts: imagePath.optional(),
  diamonds: imagePath.optional(),
  clubs: imagePath.optional(),
});

export const setManifestSchema = z.strictObject({
  $schema: z.string().optional().describe('Optional editor hint; ignored by Samizdat.'),
  format: z.literal(SET_FORMAT),
  formatVersion: z.literal(SET_FORMAT_VERSION),
  id: setOrUniverseId,
  version: z
    .string()
    .max(LIMITS.versionLength, `must be at most ${LIMITS.versionLength} characters`)
    .regex(SEMVER_PATTERN, 'must be a semantic version such as 1.0.0'),
  name,
  description: multiLine(LIMITS.descriptionLength).optional(),
  authors: z
    .array(singleLine(LIMITS.authorLength).regex(NOT_BLANK_PATTERN, 'must not be blank'))
    .max(LIMITS.authors, `must have at most ${LIMITS.authors} authors`)
    .optional(),
  license: singleLine(LIMITS.licenseLength).optional(),
  universe: universeSchema,
  frames: framesSchema.optional(),
  characters: z.array(characterSchema),
  aces: z.array(aceSchema),
});

export type SetManifest = z.output<typeof setManifestSchema>;
export type SetManifestInput = z.input<typeof setManifestSchema>;
export type Character = z.output<typeof characterSchema>;
export type Ace = z.output<typeof aceSchema>;
export type Ability = z.output<typeof abilitySchema>;
export type Universe = z.output<typeof universeSchema>;

export type Card = ({ kind: 'character' } & Character) | ({ kind: 'ace' } & Ace);
export type CardKind = Card['kind'];

/** The cross-device reference to a card: independent of the set's version. */
export function cardRef(setId: string, cardId: string): string {
  return `${setId}/${cardId}`;
}

export function parseCardRef(ref: string): { setId: string; cardId: string } | null {
  const slash = ref.indexOf('/');
  if (slash <= 0 || slash !== ref.lastIndexOf('/')) return null;
  const setId = ref.slice(0, slash);
  const cardIdPart = ref.slice(slash + 1);
  if (!setOrUniverseId.safeParse(setId).success || !cardId.safeParse(cardIdPart).success) {
    return null;
  }
  return { setId, cardId: cardIdPart };
}

/** Every archive path the manifest references, with the manifest field that references it. */
export function referencedImages(manifest: {
  frames?: Partial<Record<Suit, string | undefined>>;
  characters: readonly { id: string; image?: string }[];
  aces: readonly { id: string; image?: string }[];
}): { path: string; field: string; card?: string }[] {
  const refs: { path: string; field: string; card?: string }[] = [];
  for (const suit of SUITS) {
    const path = manifest.frames?.[suit];
    if (path) refs.push({ path, field: `frames.${suit}` });
  }
  manifest.characters.forEach((c, i) => {
    if (c.image) refs.push({ path: c.image, field: `characters[${i}].image`, card: c.id });
  });
  manifest.aces.forEach((a, i) => {
    if (a.image) refs.push({ path: a.image, field: `aces[${i}].image`, card: a.id });
  });
  return refs;
}
