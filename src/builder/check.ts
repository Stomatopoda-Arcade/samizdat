import { MAX_CARDS_PER_SUIT, SUITS, type CardKind, type Suit } from '@/sets/schema';
import { SUIT_LABEL } from '@/sets/suits';
import { validateManifest, type SetIssue } from '@/sets/validate';

import { countInSuit, toManifest, type DraftContent } from './draft';

/** Where in the builder a problem is fixed. */
export type ProblemPlace =
  | { screen: 'card'; cardId: string }
  | { screen: 'details' }
  | { screen: 'frames' }
  /** The draft's own page, for problems with its list of cards. */
  | { screen: 'cards' };

export interface Problem {
  place: ProblemPlace;
  /** The field within its screen, such as `abilities.tier2.text`. */
  field: string;
  /** What the field is called on screen, such as `Tier 2 text`. */
  label: string;
  /** Such as `is missing`. */
  message: string;
  /** The whole problem in one line, naming the card. */
  text: string;
}

const CARD_FIELDS: Record<string, string> = {
  id: 'Card id',
  name: 'Name',
  suit: 'Suit',
  baseAttack: 'Base Attack',
  baseDefense: 'Base Defense',
  'abilities.tier1.name': 'Tier 1 name',
  'abilities.tier1.text': 'Tier 1 text',
  'abilities.tier2.name': 'Tier 2 name',
  'abilities.tier2.text': 'Tier 2 text',
  'abilities.tier3.name': 'Tier 3 name',
  'abilities.tier3.text': 'Tier 3 text',
  'leader.name': 'Leader ability name',
  'leader.text': 'Leader ability text',
  'effect.name': 'Effect name',
  'effect.text': 'Effect text',
  timing: 'Timing',
  tags: 'Tags',
  flavor: 'Flavor text',
  image: 'Art',
};

const SET_FIELDS: Record<string, string> = {
  id: 'Set id',
  version: 'Version',
  name: 'Set name',
  description: 'Set description',
  authors: 'Authors',
  license: 'License',
  'universe.id': 'Universe id',
  'universe.name': 'Universe name',
  'universe.description': 'Universe description',
};

const LIST_FIELDS: Record<string, string> = { characters: 'Characters', aces: 'Aces' };

const MISSING = new Set(['must not be blank', 'must not be empty', 'is required']);

/** The label for a field, treating one item of a list, such as `tags[2]`, as the list. */
const labelIn = (fields: Record<string, string>, field: string) =>
  fields[field] ?? fields[field.replace(/\[\d+\]$/, '')];

/** What a field of a card, or of the set, is called on screen. Unknown fields keep their path. */
export const fieldLabel = (field: string, of: 'card' | 'set') =>
  labelIn(of === 'card' ? CARD_FIELDS : SET_FIELDS, field) ?? field;

/** Puts a validator issue, whose path points into the manifest, in the builder's terms. */
export function toProblem(content: DraftContent, issue: SetIssue): Problem {
  const message = MISSING.has(issue.message) ? 'is missing' : issue.message;
  const make = (place: ProblemPlace, field: string, label: string, owner?: string): Problem => ({
    place,
    field,
    label,
    message,
    text: `${owner ? `${owner}: ` : ''}${label} ${message}`,
  });

  const onCard = /^(characters|aces)\[(\d+)\]\.(.+)$/.exec(issue.path);
  if (onCard) {
    const list = onCard[1] as 'characters' | 'aces';
    const card = content[list][Number(onCard[2])];
    const label = labelIn(CARD_FIELDS, onCard[3]!);
    if (card && label) {
      const unnamed = `Unnamed ${SUIT_LABEL[card.suit]} ${list === 'aces' ? 'Ace' : 'Character'}`;
      const owner = card.name.trim() || unnamed;
      return make({ screen: 'card', cardId: card.id }, onCard[3]!, label, owner);
    }
  }
  const frame = /^frames\.(\w+)$/.exec(issue.path);
  if (frame && frame[1]! in SUIT_LABEL) {
    return make({ screen: 'frames' }, issue.path, `${SUIT_LABEL[frame[1] as Suit]} frame`);
  }
  const list = LIST_FIELDS[issue.path];
  if (list) return { ...make({ screen: 'cards' }, issue.path, list), text: `${list}: ${message}` };
  // Anything unmapped is still shown, by its path, so nothing blocks a release silently.
  const label = labelIn(SET_FIELDS, issue.path) ?? issue.path;
  return make({ screen: 'details' }, issue.path, label);
}

function sizeProblems(content: DraftContent): Problem[] {
  const problems: Problem[] = [];
  for (const [kind, field] of [
    ['character', 'characters'],
    ['ace', 'aces'],
  ] as [CardKind, 'characters' | 'aces'][]) {
    for (const suit of SUITS) {
      const count = countInSuit(content, kind, suit);
      if (count <= MAX_CARDS_PER_SUIT) continue;
      const label = LIST_FIELDS[field]!;
      const message = `${SUIT_LABEL[suit]} has ${count}, and a suit can have at most ${MAX_CARDS_PER_SUIT}`;
      const place = { screen: 'cards' } as const;
      problems.push({ place, field, label, message, text: `${label}: ${message}` });
    }
  }
  return problems;
}

/**
 * Everything that stops a draft from being released, found with the same rules as importing a
 * set, plus the builder's set size limit. Missing image files are only found when releasing.
 */
export function checkDraft(content: DraftContent): Problem[] {
  const result = validateManifest(toManifest(content, '0.0.0'));
  const issues = result.ok ? [] : result.issues;
  return [...issues.map((issue) => toProblem(content, issue)), ...sizeProblems(content)];
}
