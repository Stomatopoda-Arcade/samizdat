import { shortHash } from './hash';
import { SUITS, type Ace, type Character, type SetManifest, type Suit } from './schema';
import { SUIT_LABEL, SUIT_SYMBOL } from './suits';

/**
 * The print sheet: a printable reference of every card in a set, written beside the zip by
 * `npm run set:pack`. `buildPrintSheet` fixes its content and order once; the Markdown renderer
 * below and the PDF renderer in `scripts/` both walk the same model, so the two never drift.
 *
 * Pure and dependency-free so it can be tested in Jest. Never imported by the app.
 */

/** Timing the rules use for an Ace that doesn't declare one. */
export const DEFAULT_ACE_TIMING = 'Your Main Phase.';

/** Where a piece of sheet text came from in `set.json`, for warnings. */
export interface SheetSource {
  /** The card id, or undefined for set-level fields. */
  card?: string;
  field: string;
}

export interface SheetText {
  text: string;
  source: SheetSource;
}

/** A labelled block of card text, such as `Tier 1 · Steady Hands` or `Timing`. */
export interface SheetField {
  label: string;
  /** The ability or effect name, shown after the label. */
  name?: SheetText;
  text: SheetText;
}

/**
 * What a cut-out card shows besides its frame, art, name and tags: never a Character's
 * ability text, which stays in the entries.
 */
export interface SheetCutout {
  /** A Character's base Attack and Defense, shown as `2/3` in the bottom-right corner. */
  stats?: { attack: number; defense: number };
  /**
   * Labelled ability names: Tier 1, Tier 2, Tier 3 and Leader for a Character, or `Effect` and
   * the effect's name, if it has one, for an Ace.
   */
  lines: { label: string; name?: SheetText }[];
  /** An Ace's effect text, in full, under its effect line. */
  text?: SheetText;
}

export interface SheetEntry {
  cardId: string;
  kind: 'character' | 'ace';
  suit: Suit;
  name: SheetText;
  /** One line such as `Character · ♠ Spades · Attack 0 · Defense 1`. Never contains set text. */
  summary: string;
  tags: SheetText[];
  fields: SheetField[];
  flavor?: SheetText;
  /** Path of the card's art in the set, for the PDF. Not set text. */
  art?: string;
  cutout: SheetCutout;
}

export interface SheetSection {
  suit: Suit;
  /** Such as `♠ Spades`. */
  heading: string;
  /** Path of the suit's frame image in the set, for the PDF. Not set text. */
  frame?: string;
  entries: SheetEntry[];
}

export interface PrintSheet {
  title: SheetText;
  description?: SheetText;
  /** Label/value lines: version, universe, content hash, authors, license. */
  details: { label: string; value: SheetText }[];
  sections: SheetSection[];
}

const setText = (text: string, field: string): SheetText => ({ text, source: { field } });

function cardText(card: string, text: string, field: string): SheetText {
  return { text, source: { card, field } };
}

function common(card: Character | Ace, summary: string) {
  return {
    cardId: card.id,
    suit: card.suit,
    art: card.image,
    name: cardText(card.id, card.name, 'name'),
    summary,
    tags: (card.tags ?? []).map((tag, i) => cardText(card.id, tag, `tags[${i}]`)),
    flavor: card.flavor?.trim() ? cardText(card.id, card.flavor, 'flavor') : undefined,
  };
}

function characterEntry(c: Character): SheetEntry {
  const suit = `${SUIT_SYMBOL[c.suit]} ${SUIT_LABEL[c.suit]}`;
  const ability = (label: string, key: string, a: { name: string; text: string }) => ({
    label,
    name: cardText(c.id, a.name, `${key}.name`),
    text: cardText(c.id, a.text, `${key}.text`),
  });
  const fields = [
    ability('Tier 1', 'abilities.tier1', c.abilities.tier1),
    ability('Tier 2', 'abilities.tier2', c.abilities.tier2),
    ability('Tier 3', 'abilities.tier3', c.abilities.tier3),
    ability('Leader', 'leader', c.leader),
  ];
  return {
    kind: 'character',
    ...common(c, `Character · ${suit} · Attack ${c.baseAttack} · Defense ${c.baseDefense}`),
    fields,
    cutout: {
      stats: { attack: c.baseAttack, defense: c.baseDefense },
      lines: fields.map((f) => ({ label: f.label, name: f.name })),
    },
  };
}

function aceEntry(a: Ace): SheetEntry {
  const timing =
    a.timing === undefined
      ? { text: DEFAULT_ACE_TIMING, source: { card: a.id, field: 'timing' } }
      : cardText(a.id, a.timing, 'timing');
  const effectName =
    a.effect.name === undefined ? undefined : cardText(a.id, a.effect.name, 'effect.name');
  const effectText = cardText(a.id, a.effect.text, 'effect.text');
  return {
    kind: 'ace',
    ...common(a, `Ace · ${SUIT_SYMBOL[a.suit]} ${SUIT_LABEL[a.suit]}`),
    fields: [
      { label: 'Timing', text: timing },
      { label: 'Effect', name: effectName, text: effectText },
    ],
    cutout: { lines: [{ label: 'Effect', name: effectName }], text: effectText },
  };
}

/** Builds the print sheet of a validated manifest (defaults already filled in). */
export function buildPrintSheet(manifest: SetManifest, contentHash: string): PrintSheet {
  const details: PrintSheet['details'] = [
    { label: 'Version', value: setText(manifest.version, 'version') },
    { label: 'Universe', value: setText(manifest.universe.name, 'universe.name') },
    { label: 'Content hash', value: setText(shortHash(contentHash), 'contentHash') },
  ];
  if (manifest.authors?.length) {
    details.push({ label: 'Authors', value: setText(manifest.authors.join(', '), 'authors') });
  }
  if (manifest.license !== undefined) {
    details.push({ label: 'License', value: setText(manifest.license, 'license') });
  }
  return {
    title: setText(manifest.name, 'name'),
    description: manifest.description?.trim()
      ? setText(manifest.description, 'description')
      : undefined,
    details,
    sections: SUITS.map((suit) => ({
      suit,
      heading: `${SUIT_SYMBOL[suit]} ${SUIT_LABEL[suit]}`,
      frame: manifest.frames?.[suit],
      entries: [
        ...manifest.characters.filter((c) => c.suit === suit).map(characterEntry),
        ...manifest.aces.filter((a) => a.suit === suit).map(aceEntry),
      ],
    })).filter((section) => section.entries.length > 0),
  };
}

/** Every piece of set text on the sheet, in sheet order. */
export function sheetTexts(sheet: PrintSheet): SheetText[] {
  const texts: SheetText[] = [sheet.title];
  if (sheet.description) texts.push(sheet.description);
  for (const d of sheet.details) texts.push(d.value);
  for (const section of sheet.sections) {
    for (const entry of section.entries) {
      texts.push(entry.name, ...entry.tags);
      for (const field of entry.fields) {
        if (field.name) texts.push(field.name);
        texts.push(field.text);
      }
      if (entry.flavor) texts.push(entry.flavor);
    }
  }
  return texts;
}

// Characters that can start inline markup anywhere in a line. `&` starts entity references;
// a trailing `#` would close an ATX heading.
const INLINE_SPECIAL = /[\\`*_[\]<>&~|#]/g;
// Characters that start block markup at the beginning of a line: headings, lists, quotes,
// thematic breaks, setext underlines and ordered list markers such as `1.` or `2)`.
const LINE_START = /^([ \t]*)([>+=-]|\d+(?=[.)]))/;

/**
 * Escapes plain text so CommonMark shows it literally. Line breaks become hard breaks, and
 * leading spaces are kept as non-breaking spaces so indentation survives. Pass
 * `midLine: true` when the text follows other content on its first line, such as a heading
 * marker or `**Label:**`, so its first line needs no block-marker escapes.
 */
export function escapeMarkdown(text: string, { midLine = false } = {}): string {
  return text
    .split('\n')
    .map((line, index) => {
      let escaped = line.replace(INLINE_SPECIAL, (c) => `\\${c}`);
      if (midLine && index === 0) return escaped;
      const start = LINE_START.exec(escaped);
      if (start) {
        const [, indent, marker] = start;
        const at = indent!.length;
        // Escape the list number's `.` or `)` rather than the digits, which can't be escaped.
        escaped = /^\d/.test(marker!)
          ? `${escaped.slice(0, at + marker!.length)}\\${escaped.slice(at + marker!.length)}`
          : `${escaped.slice(0, at)}\\${escaped.slice(at)}`;
      }
      return escaped.replace(/^[ \t]+/, (ws) => '&nbsp;'.repeat(ws.replace(/\t/g, '  ').length));
    })
    .join('\\\n');
}

const md = (t: SheetText) => escapeMarkdown(t.text);
const mdInline = (t: SheetText) => escapeMarkdown(t.text, { midLine: true });

/** Renders the sheet as CommonMark. */
export function renderMarkdown(sheet: PrintSheet): string {
  const blocks: string[] = [`# ${mdInline(sheet.title)}`];
  if (sheet.description) blocks.push(md(sheet.description));
  blocks.push(sheet.details.map((d) => `- **${d.label}:** ${mdInline(d.value)}`).join('\n'));

  for (const section of sheet.sections) {
    blocks.push(`## ${section.heading}`);
    for (const entry of section.entries) {
      blocks.push(`### ${mdInline(entry.name)}`);
      const meta = [escapeMarkdown(entry.summary)];
      if (entry.tags.length > 0) meta.push(`Tags: ${entry.tags.map(mdInline).join(', ')}`);
      blocks.push(meta.join('\\\n'));
      for (const field of entry.fields) {
        const title = field.name ? `${field.label} · ${mdInline(field.name)}` : field.label;
        blocks.push(`**${title}**\\\n${md(field.text)}`);
      }
      // Emphasis can't close after whitespace, so trailing spaces (invisible anyway) are dropped.
      if (entry.flavor) blocks.push(`*${escapeMarkdown(entry.flavor.text.trimEnd())}*`);
    }
  }
  return `${blocks.join('\n\n')}\n`;
}
