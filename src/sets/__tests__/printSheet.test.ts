import { marked, type Tokens } from 'marked';

import { ace, character, manifest } from '@/test/setFixtures';

import {
  buildPrintSheet,
  DEFAULT_ACE_TIMING,
  escapeMarkdown,
  renderMarkdown,
  sheetTexts,
  type PrintSheet,
} from '../printSheet';
import { setManifestSchema, type SetManifestInput } from '../schema';

const HASH = 'abcdef0123456789'.repeat(4);

/** Parses with the schema only (defaults applied), so tests can skip the suit balance rule. */
function sheetOf(overrides: Partial<SetManifestInput> = {}): PrintSheet {
  return buildPrintSheet(setManifestSchema.parse(manifest(overrides)), HASH);
}

/** The text a reader sees when the Markdown is rendered: tags stripped, entities decoded. */
function rendered(markdown: string): string {
  const html = marked.parse(markdown, { async: false });
  return html
    .replace(/<br>\n?/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

describe('buildPrintSheet', () => {
  it('starts with the set header and the short content hash', () => {
    const sheet = sheetOf({
      description: 'About the set.',
      authors: ['Ann', 'Bo'],
      license: 'CC-BY-4.0',
    });
    expect(sheet.title.text).toBe('Test Set');
    expect(sheet.description?.text).toBe('About the set.');
    expect(sheet.details.map((d) => [d.label, d.value.text])).toEqual([
      ['Version', '1.0.0'],
      ['Universe', 'Test Universe'],
      ['Content hash', HASH.slice(0, 12)],
      ['Authors', 'Ann, Bo'],
      ['License', 'CC-BY-4.0'],
    ]);
  });

  it('leaves out optional header fields the set lacks', () => {
    const sheet = sheetOf();
    expect(sheet.description).toBeUndefined();
    expect(sheet.details.map((d) => d.label)).toEqual(['Version', 'Universe', 'Content hash']);
  });

  it('groups by suit in Spades, Hearts, Diamonds, Clubs order, Characters before Aces', () => {
    const sheet = sheetOf({
      characters: [
        character('clubs'),
        character('hearts'),
        character('spades', 2),
        character('diamonds'),
        character('spades', 1),
      ],
      aces: [ace('hearts'), ace('spades'), ace('clubs'), ace('diamonds')],
    });
    expect(sheet.sections.map((s) => s.heading)).toEqual([
      '♠ Spades',
      '♥ Hearts',
      '♦ Diamonds',
      '♣ Clubs',
    ]);
    expect(sheet.sections[0]!.entries.map((e) => e.cardId)).toEqual([
      'spades-character-2',
      'spades-character-1',
      'spades-ace',
    ]);
  });

  it('shows Character stats with defaults and all four abilities', () => {
    const entry = sheetOf().sections[0]!.entries[0]!;
    expect(entry.kind).toBe('character');
    expect(entry.summary).toBe('Character · ♠ Spades · Attack 0 · Defense 1');
    expect(entry.fields.map((f) => [f.label, f.name?.text])).toEqual([
      ['Tier 1', 'First'],
      ['Tier 2', 'Second'],
      ['Tier 3', 'Third'],
      ['Leader', 'Lead'],
    ]);
    expect(entry.fields[0]!.text.text).toBe('First does something.');
  });

  it('shows explicit stats, tags and flavor', () => {
    const sheet = sheetOf({
      characters: [
        { ...character('spades'), baseAttack: 2, baseDefense: 3, tags: ['a', 'b'], flavor: 'Hi.' },
        character('hearts'),
        character('diamonds'),
        character('clubs'),
      ],
    });
    const entry = sheet.sections[0]!.entries[0]!;
    expect(entry.summary).toBe('Character · ♠ Spades · Attack 2 · Defense 3');
    expect(entry.tags.map((t) => t.text)).toEqual(['a', 'b']);
    expect(entry.flavor).toEqual({
      text: 'Hi.',
      source: { card: 'spades-character-1', field: 'flavor' },
    });
  });

  it('shows the default Ace timing, or the declared one, and the effect name', () => {
    const sheet = sheetOf({
      aces: [
        { ...ace('spades'), timing: 'When an opposing Character attacks.' },
        { ...ace('hearts'), effect: { name: 'Boom', text: 'Deal 1 damage.' } },
        ace('diamonds'),
        ace('clubs'),
      ],
    });
    const [spades, hearts] = sheet.sections.map((s) => s.entries[1]!);
    expect(spades!.summary).toBe('Ace · ♠ Spades');
    expect(spades!.fields[0]).toMatchObject({
      label: 'Timing',
      text: { text: 'When an opposing Character attacks.' },
    });
    expect(hearts!.fields[0]!.text.text).toBe(DEFAULT_ACE_TIMING);
    expect(hearts!.fields[1]).toMatchObject({
      label: 'Effect',
      name: { text: 'Boom' },
      text: { text: 'Deal 1 damage.' },
    });
  });

  it('carries frame and art paths for the PDF, apart from set text', () => {
    const sheet = sheetOf({
      frames: { hearts: 'frames/hearts.png' },
      characters: [
        { ...character('spades'), image: 'art/spades.webp' },
        character('hearts'),
        character('diamonds'),
        character('clubs'),
      ],
    });
    expect(sheet.sections.map((s) => s.frame)).toEqual([
      undefined,
      'frames/hearts.png',
      undefined,
      undefined,
    ]);
    expect(sheet.sections[0]!.entries[0]!.art).toBe('art/spades.webp');
    expect(sheet.sections[0]!.entries[1]!.art).toBeUndefined();
    const texts = sheetTexts(sheet).map((t) => t.text);
    expect(texts).not.toContain('art/spades.webp');
    expect(texts).not.toContain('frames/hearts.png');
    expect(renderMarkdown(sheet)).not.toMatch(/spades\.webp|hearts\.png/);
  });

  it("gives a Character's cut-out its stats and four labelled ability names", () => {
    const entry = sheetOf().sections[0]!.entries[0]!;
    expect(entry.suit).toBe('spades');
    expect(entry.cutout.stats).toEqual({ attack: 0, defense: 1 });
    expect(entry.cutout.text).toBeUndefined();
    expect(entry.cutout.lines.map((l) => [l.label, l.name?.text])).toEqual([
      ['Tier 1', 'First'],
      ['Tier 2', 'Second'],
      ['Tier 3', 'Third'],
      ['Leader', 'Lead'],
    ]);
    // The same SheetText objects as the fields, so the glyph check sees each name once.
    expect(entry.cutout.lines[0]!.name).toBe(entry.fields[0]!.name);
  });

  it("gives an Ace's cut-out its effect name, if any, and its full effect text", () => {
    const sheet = sheetOf({
      aces: [
        { ...ace('spades'), effect: { name: 'Boom', text: 'Deal 1 damage.' } },
        ace('hearts'),
        ace('diamonds'),
        ace('clubs'),
      ],
    });
    const [named, plain] = sheet.sections.map((s) => s.entries[1]!);
    expect(named!.cutout).toEqual({
      lines: [
        {
          label: 'Effect',
          name: { text: 'Boom', source: { card: 'spades-ace', field: 'effect.name' } },
        },
      ],
      text: { text: 'Deal 1 damage.', source: { card: 'spades-ace', field: 'effect.text' } },
    });
    expect(plain!.cutout).toEqual({
      lines: [{ label: 'Effect', name: undefined }],
      text: { text: 'Draw a card.', source: { card: 'hearts-ace', field: 'effect.text' } },
    });
    expect(plain!.cutout.stats).toBeUndefined();
  });

  it('records where every piece of text came from', () => {
    const texts = sheetTexts(sheetOf());
    expect(texts[0]!.source).toEqual({ field: 'name' });
    expect(texts).toContainEqual({
      text: 'Lead does something.',
      source: { card: 'clubs-character-1', field: 'leader.text' },
    });
  });
});

describe('escapeMarkdown', () => {
  it.each([
    'Deal **2** damage_now',
    '<b>bold</b> & `code` [link](x) ~~gone~~ | pipe # hash \\ slash',
    '# Not a heading',
    '- not a list',
    '+ not a list',
    '1. not a list',
    '12) not a list',
    '> not a quote',
    '---',
    '===',
    'Ends with #',
    '&amp; stays literal',
    '*',
  ])('shows %j literally', (text) => {
    expect(rendered(escapeMarkdown(text))).toBe(text);
  });

  it('keeps line breaks, including blank lines', () => {
    const text = 'First line\nSecond *line*\n\nAfter a gap';
    expect(rendered(escapeMarkdown(text))).toBe(text);
  });

  it('skips block-marker escapes on a first line that follows other content', () => {
    expect(escapeMarkdown('3.7.0', { midLine: true })).toBe('3.7.0');
    expect(escapeMarkdown('1. a\n1. b', { midLine: true })).toBe('1. a\\\n1\\. b');
    expect(rendered(`**Version:** ${escapeMarkdown('- 1. # x', { midLine: true })}`)).toBe(
      'Version: - 1. # x',
    );
  });

  it('keeps indentation as non-breaking spaces', () => {
    expect(rendered(escapeMarkdown('a\n    - b'))).toBe('a\n\u00a0\u00a0\u00a0\u00a0- b');
  });
});

describe('renderMarkdown', () => {
  it('renders the whole sheet with set text shown literally', () => {
    const sheet = sheetOf({
      description: 'A *set*.',
      characters: [
        {
          ...character('spades'),
          name: '# Hash_name',
          flavor: 'Two\nlines_ ',
          abilities: {
            tier1: { name: 'Bold', text: 'Deal **2** damage_now' },
            tier2: { name: 'Two', text: 'Line one\nLine two' },
            tier3: { name: 'Three', text: 'x' },
          },
          tags: ['a_b'],
        },
        character('hearts'),
        character('diamonds'),
        character('clubs'),
      ],
    });
    const markdown = renderMarkdown(sheet);
    const tokens = marked.lexer(markdown);
    const headings = tokens.filter((t): t is Tokens.Heading => t.type === 'heading');
    expect(headings.slice(0, 3).map((h) => [h.depth, rendered(h.raw)])).toEqual([
      [1, 'Test Set'],
      [2, '♠ Spades'],
      [3, '# Hash_name'],
    ]);
    const text = rendered(markdown);
    expect(text).toContain('A *set*.');
    expect(text).toContain('Character · ♠ Spades · Attack 0 · Defense 1\nTags: a_b');
    expect(text).toContain('Tier 1 · Bold\nDeal **2** damage_now');
    expect(text).toContain('Tier 2 · Two\nLine one\nLine two');
    expect(text).toContain('Two\nlines_');
    expect(text).toContain(`Content hash: ${HASH.slice(0, 12)}`);
    // Flavor is italic; nothing else in the card text is.
    expect(marked.parse(markdown, { async: false }).match(/<em>/g)).toHaveLength(1);
    expect(markdown).not.toMatch(/<strong>Deal/);
  });

  it('includes every piece of set text in sheet order', () => {
    const sheet = sheetOf({ description: 'Desc', authors: ['A'], license: 'L' });
    const text = rendered(renderMarkdown(sheet));
    let at = 0;
    for (const piece of sheetTexts(sheet)) {
      const found = text.indexOf(piece.text, at);
      expect(found).toBeGreaterThanOrEqual(0);
      at = found;
    }
  });
});
