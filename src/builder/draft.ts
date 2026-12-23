import type { InstalledSet } from '@/sets/repository';
import {
  DEFAULT_BASE_ATTACK,
  DEFAULT_BASE_DEFENSE,
  MAX_CARDS_PER_SUIT,
  SET_FORMAT,
  SET_FORMAT_VERSION,
  SUITS,
  type Ability,
  type CardKind,
  type SetManifest,
  type SetManifestInput,
  type Suit,
} from '@/sets/schema';

import { newCardId, newNamedId } from './ids';

/** The Ace timings the rules recognise, in the exact words cards use. */
export const ACE_TIMINGS = [
  'Your Main Phase.',
  'When an opposing Character attacks.',
  'After blockers are declared.',
] as const;

export const TIERS = ['tier1', 'tier2', 'tier3'] as const;

interface DraftCardBase {
  id: string;
  name: string;
  suit: Suit;
  tags: string[];
  flavor: string;
  /** Path of the art in the draft's directory, which is also its path in a release. */
  image: string | null;
}

export interface DraftCharacter extends DraftCardBase {
  baseAttack: number;
  baseDefense: number;
  abilities: Record<(typeof TIERS)[number], Ability>;
  leader: Ability;
}

export interface DraftAce extends DraftCardBase {
  effect: Ability;
  timing: string;
}

export type DraftCard = ({ kind: 'character' } & DraftCharacter) | ({ kind: 'ace' } & DraftAce);

/** A set manifest in progress: the same content, but any text may still be empty. */
export interface DraftContent {
  setId: string;
  name: string;
  description: string;
  authors: string[];
  license: string;
  universe: { id: string; name: string; description: string };
  frames: Partial<Record<Suit, string>>;
  characters: DraftCharacter[];
  aces: DraftAce[];
}

export interface Draft {
  id: string;
  content: DraftContent;
  /** The latest release, or the installed set this draft continues. */
  releasedVersion: string | null;
  releasedHash: string | null;
  createdAt: number;
  updatedAt: number;
}

export type DraftUniverse = DraftContent['universe'];

export function newUniverse(name: string): DraftUniverse {
  return { id: newNamedId('universe', name), name: name.trim(), description: '' };
}

export function newContent(name: string, universe: DraftUniverse, author: string): DraftContent {
  return {
    setId: newNamedId('set', name),
    name: name.trim(),
    description: '',
    authors: author ? [author] : [],
    license: '',
    universe,
    frames: {},
    characters: [],
    aces: [],
  };
}

const cardBase = (card: SetManifest['characters'][number] | SetManifest['aces'][number]) => ({
  id: card.id,
  name: card.name,
  suit: card.suit,
  tags: [...(card.tags ?? [])],
  flavor: card.flavor ?? '',
  image: card.image ?? null,
});

/** Everything in an installed set, as draft content with the same ids and image paths. */
export function contentFromSet({ manifest }: Pick<InstalledSet, 'manifest'>): DraftContent {
  return {
    setId: manifest.id,
    name: manifest.name,
    description: manifest.description ?? '',
    authors: [...(manifest.authors ?? [])],
    license: manifest.license ?? '',
    universe: { ...manifest.universe, description: manifest.universe.description ?? '' },
    frames: { ...manifest.frames },
    characters: manifest.characters.map((c) => ({
      ...cardBase(c),
      baseAttack: c.baseAttack,
      baseDefense: c.baseDefense,
      abilities: c.abilities,
      leader: c.leader,
    })),
    aces: manifest.aces.map((a) => ({
      ...cardBase(a),
      effect: { name: a.effect.name ?? '', text: a.effect.text },
      timing: a.timing ?? '',
    })),
  };
}

// --- Cards --------------------------------------------------------------------------------------

export function draftCards(content: DraftContent): DraftCard[] {
  return [
    ...content.characters.map((c) => ({ kind: 'character' as const, ...c })),
    ...content.aces.map((a) => ({ kind: 'ace' as const, ...a })),
  ];
}

export function findCard(content: DraftContent, cardId: string): DraftCard | null {
  return draftCards(content).find((c) => c.id === cardId) ?? null;
}

export function countInSuit(content: DraftContent, kind: CardKind, suit: Suit): number {
  const cards = kind === 'character' ? content.characters : content.aces;
  return cards.filter((c) => c.suit === suit).length;
}

export function isSuitFull(content: DraftContent, kind: CardKind, suit: Suit): boolean {
  return countInSuit(content, kind, suit) >= MAX_CARDS_PER_SUIT;
}

const blank = (): Ability => ({ name: '', text: '' });

/** Adds an empty card. Throws if the suit already has as many as it can. */
export function addCard(
  content: DraftContent,
  kind: CardKind,
  suit: Suit,
): { content: DraftContent; cardId: string } {
  if (isSuitFull(content, kind, suit)) throw new Error('This suit is full.');
  const base = { id: newCardId(kind), name: '', suit, tags: [], flavor: '', image: null };
  if (kind === 'ace') {
    const ace: DraftAce = { ...base, effect: blank(), timing: ACE_TIMINGS[0] };
    return { content: { ...content, aces: [...content.aces, ace] }, cardId: base.id };
  }
  const character: DraftCharacter = {
    ...base,
    baseAttack: DEFAULT_BASE_ATTACK,
    baseDefense: DEFAULT_BASE_DEFENSE,
    abilities: { tier1: blank(), tier2: blank(), tier3: blank() },
    leader: blank(),
  };
  return {
    content: { ...content, characters: [...content.characters, character] },
    cardId: base.id,
  };
}

export function updateCharacter(
  content: DraftContent,
  cardId: string,
  change: Partial<Omit<DraftCharacter, 'id' | 'suit'>>,
): DraftContent {
  const update = (c: DraftCharacter) => (c.id === cardId ? { ...c, ...change } : c);
  return { ...content, characters: content.characters.map(update) };
}

export function updateAce(
  content: DraftContent,
  cardId: string,
  change: Partial<Omit<DraftAce, 'id' | 'suit'>>,
): DraftContent {
  const update = (a: DraftAce) => (a.id === cardId ? { ...a, ...change } : a);
  return { ...content, aces: content.aces.map(update) };
}

/** Changes a field every card has. */
export function updateCard(
  content: DraftContent,
  cardId: string,
  change: Partial<Pick<DraftCardBase, 'name' | 'tags' | 'flavor' | 'image'>>,
): DraftContent {
  return updateAce(updateCharacter(content, cardId, change), cardId, change);
}

/** Moves a card to another suit. Throws if that suit is full for its type. */
export function changeSuit(content: DraftContent, cardId: string, suit: Suit): DraftContent {
  const card = findCard(content, cardId);
  if (!card || card.suit === suit) return content;
  if (isSuitFull(content, card.kind, suit)) throw new Error('This suit is full.');
  const move = <T extends DraftCardBase>(c: T): T => (c.id === cardId ? { ...c, suit } : c);
  return { ...content, characters: content.characters.map(move), aces: content.aces.map(move) };
}

export function removeCard(content: DraftContent, cardId: string): DraftContent {
  return {
    ...content,
    characters: content.characters.filter((c) => c.id !== cardId),
    aces: content.aces.filter((a) => a.id !== cardId),
  };
}

/** Every distinct image path the draft uses. */
export function imagePaths(content: DraftContent): Set<string> {
  const paths = [
    ...SUITS.map((suit) => content.frames[suit]),
    ...draftCards(content).map((c) => c.image),
  ];
  return new Set(paths.filter((p): p is string => Boolean(p)));
}

// --- Manifest -----------------------------------------------------------------------------------

const isBlank = (text: string) => text.trim() === '';
/** Leaves out an optional field that has nothing in it. */
const optional = <K extends string>(key: K, text: string) =>
  (isBlank(text) ? {} : { [key]: text }) as Partial<Record<K, string>>;
const lines = <K extends string>(key: K, items: string[]) => {
  const filled = items.map((item) => item.trim()).filter(Boolean);
  return (filled.length > 0 ? { [key]: filled } : {}) as Partial<Record<K, string[]>>;
};
const ability = ({ name, text }: Ability): Ability => ({ name: name.trim(), text });

/**
 * The manifest a release of this draft would have. Names lose surrounding spaces, and empty
 * optional fields and default stats are left out. Missing required text stays as an empty string,
 * for the validator to report. Cards keep their order, so issue paths map back to the draft.
 */
export function toManifest(content: DraftContent, version: string): SetManifestInput {
  const extras = (card: DraftCardBase) => ({
    ...lines('tags', card.tags),
    ...optional('flavor', card.flavor),
    ...(card.image ? { image: card.image } : {}),
  });
  const { universe } = content;
  return {
    format: SET_FORMAT,
    formatVersion: SET_FORMAT_VERSION,
    id: content.setId,
    version,
    name: content.name.trim(),
    ...optional('description', content.description),
    ...lines('authors', content.authors),
    ...optional('license', content.license.trim()),
    universe: {
      id: universe.id,
      name: universe.name.trim(),
      ...optional('description', universe.description),
    },
    ...(SUITS.some((s) => content.frames[s]) ? { frames: content.frames } : {}),
    characters: content.characters.map((c) => ({
      id: c.id,
      name: c.name.trim(),
      suit: c.suit,
      ...(c.baseAttack === DEFAULT_BASE_ATTACK ? {} : { baseAttack: c.baseAttack }),
      ...(c.baseDefense === DEFAULT_BASE_DEFENSE ? {} : { baseDefense: c.baseDefense }),
      abilities: {
        tier1: ability(c.abilities.tier1),
        tier2: ability(c.abilities.tier2),
        tier3: ability(c.abilities.tier3),
      },
      leader: ability(c.leader),
      ...extras(c),
    })),
    aces: content.aces.map((a) => ({
      id: a.id,
      name: a.name.trim(),
      suit: a.suit,
      effect: { ...optional('name', a.effect.name.trim()), text: a.effect.text },
      ...optional('timing', a.timing),
      ...extras(a),
    })),
  };
}
