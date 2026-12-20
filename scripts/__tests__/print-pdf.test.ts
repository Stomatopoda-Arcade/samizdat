/**
 * @jest-environment node
 */
import { inflateSync } from 'node:zlib';

import { buildPrintSheet } from '@/sets/printSheet';
import { SUITS, setManifestSchema, type SetManifestInput } from '@/sets/schema';
import { ace, character, manifest } from '@/test/setFixtures';

import { ART_RATIO, CARD, PREVIEW, renderPdf, unprintableCharacters } from '../print-pdf';
import { PALETTE, type Trace, type TraceEvent } from '../print-style';

const HASH = '0'.repeat(64);
const sheetOf = (overrides: Partial<SetManifestInput> = {}) =>
  buildPrintSheet(setManifestSchema.parse(manifest(overrides)), HASH);

/** Page sizes from every page's /MediaBox, in points. */
function mediaBoxes(pdf: Buffer): number[][] {
  const text = pdf.toString('latin1');
  return [...text.matchAll(/\/MediaBox \[([^\]]+)\]/g)].map((m) =>
    m[1]!.trim().split(/\s+/).map(Number),
  );
}

describe('renderPdf', () => {
  it('writes an A4 PDF by default', async () => {
    const pdf = await renderPdf(sheetOf());
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const boxes = mediaBoxes(pdf);
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) expect(box).toEqual([0, 0, 595.28, 841.89]);
  });

  it('writes US Letter pages on request', async () => {
    for (const box of mediaBoxes(await renderPdf(sheetOf(), 'letter'))) {
      expect(box).toEqual([0, 0, 612, 792]);
    }
  });

  it('flows a long set across several pages', async () => {
    const long = 'Long ability text. '.repeat(30);
    const characters = (['spades', 'hearts', 'diamonds', 'clubs'] as const).flatMap((suit) =>
      [1, 2, 3].map((n) => {
        const c = character(suit, n);
        const ability = { name: 'Long', text: long };
        return { ...c, abilities: { tier1: ability, tier2: ability, tier3: ability } };
      }),
    );
    expect(mediaBoxes(await renderPdf(sheetOf({ characters }))).length).toBeGreaterThan(3);
  });
});

/** Every fill and stroke colour the PDF's content streams set, as `#RRGGBB`. */
function colours(pdf: Buffer): Set<string> {
  const text = pdf.toString('latin1');
  const found = new Set<string>();
  for (const m of text.matchAll(/stream\r?\n/g)) {
    const start = m.index + m[0].length;
    let content: string;
    try {
      content = inflateSync(pdf.subarray(start, text.indexOf('endstream', start))).toString(
        'latin1',
      );
    } catch {
      continue; // Not a Flate stream, such as a JPEG.
    }
    for (const c of content.matchAll(/\n([\d.]+) ([\d.]+) ([\d.]+) (?:scn|SCN)\n/g)) {
      const hex = [c[1], c[2], c[3]].map((v) =>
        Math.round(Number(v) * 255)
          .toString(16)
          .padStart(2, '0'),
      );
      found.add(`#${hex.join('').toUpperCase()}`);
    }
  }
  return found;
}

type Card = Extract<TraceEvent, { type: 'card' }>;
type CutMark = Extract<TraceEvent, { type: 'cutmark' }>;

async function traced(overrides: Partial<SetManifestInput> = {}, paper: 'a4' | 'letter' = 'a4') {
  const trace: Trace = { events: [] };
  const pdf = await renderPdf(sheetOf(overrides), paper, { trace });
  const cards = trace.events.filter((e): e is Card => e.type === 'card');
  const previews = cards.filter((c) => c.preview);
  const cutouts = cards.filter((c) => !c.preview);
  const firstCutoutPage = Math.min(...cutouts.map((c) => c.page));
  const texts = trace.events.filter(
    (e): e is Extract<TraceEvent, { type: 'text' }> => e.type === 'text',
  );
  return { pdf, trace, previews, cutouts, firstCutoutPage, texts };
}

/** Eleven cards: two Characters in three suits, one in Clubs, and an Ace per suit. */
const elevenCards = {
  characters: [
    ...(['spades', 'hearts', 'diamonds'] as const).flatMap((suit) => [
      character(suit, 1),
      character(suit, 2),
    ]),
    character('clubs'),
  ],
};

describe('renderPdf print style', () => {
  it('uses the logo palette, with red and ink suits', async () => {
    const used = colours(await renderPdf(sheetOf()));
    for (const c of [PALETTE.ink, PALETTE.red, PALETTE.keyFace, PALETTE.ring, PALETTE.muted]) {
      expect(used).toContain(c);
    }
  });

  it('draws the title block and a key-badge heading per suit', async () => {
    const { texts, firstCutoutPage } = await traced();
    const reference = texts.filter((t) => t.page < firstCutoutPage).map((t) => t.text);
    expect(reference.slice(0, 2)).toEqual(['samizdat', 'Test Set']);
    for (const suit of ['Spades', 'Hearts', 'Diamonds', 'Clubs']) expect(reference).toContain(suit);
    for (const symbol of ['♠', '♥', '♦', '♣']) expect(reference).toContain(symbol);
  });
});

describe('renderPdf card previews', () => {
  it('previews each entry with its 4:3 art box alone: no frame, no text', async () => {
    const { previews, firstCutoutPage } = await traced();
    expect(previews).toHaveLength(8);
    expect(PREVIEW.width / PREVIEW.height).toBeCloseTo(ART_RATIO);
    for (const preview of previews) {
      expect(preview.page).toBeLessThan(firstCutoutPage);
      expect([preview.w, preview.h]).toEqual([PREVIEW.width, PREVIEW.height]);
      // Without art, the box holds the suit symbol once; no frame corners, no name.
      expect(preview.texts).toHaveLength(1);
      expect(['♠', '♥', '♦', '♣']).toContain(preview.texts[0]);
    }
  });

  it('keeps each entry whole, with its preview, on one page', async () => {
    const long = 'Long ability text. '.repeat(12);
    const characters = SUITS.flatMap((suit) =>
      [1, 2, 3].map((n) => {
        const c = character(suit, n);
        const ability = { name: 'Long', text: long };
        return {
          ...c,
          abilities: { tier1: ability, tier2: ability, tier3: ability },
          flavor: `Flavor of ${c.id}`,
        };
      }),
    );
    const aces = SUITS.map((suit) => ({ ...ace(suit), effect: { text: `Effect of ${suit}` } }));
    const { texts, previews, firstCutoutPage } = await traced({ characters, aces });
    expect(firstCutoutPage).toBeGreaterThan(3);
    const pageOf = (text: string) =>
      texts.find((t) => t.text === text && t.page < firstCutoutPage)!.page;
    const entries = SUITS.flatMap((suit) => [
      ...characters.filter((c) => c.suit === suit),
      aces.find((a) => a.suit === suit)!,
    ]);
    entries.forEach((entry, i) => {
      const first = pageOf(entry.name);
      const last = 'flavor' in entry ? pageOf(entry.flavor) : pageOf(entry.effect.text);
      expect([entry.name, last]).toEqual([entry.name, first]);
      expect(previews[i]!.page).toBe(first);
    });
  });
});

describe('renderPdf cut-out sheet', () => {
  it.each(['a4', 'letter'] as const)(
    'tiles playing-card-size cards nine to a page on %s',
    async (paper) => {
      const { cutouts, trace } = await traced(elevenCards, paper);
      expect(cutouts).toHaveLength(11);
      for (const card of cutouts) {
        expect([card.w, card.h]).toEqual([180, 252]); // 63.5 × 88.9 mm
      }
      const pages = [...new Set(cutouts.map((c) => c.page))];
      expect(pages).toHaveLength(2);
      expect(cutouts.filter((c) => c.page === pages[0])).toHaveLength(9);
      // In reference order: Spades first.
      expect(cutouts[0]!.texts).toContain('spades Character 1');

      const [width, height] = paper === 'a4' ? [595.28, 841.89] : [612, 792];
      for (const card of cutouts) {
        expect(card.x).toBeGreaterThanOrEqual(0);
        expect(card.y).toBeGreaterThanOrEqual(0);
        expect(card.x + card.w).toBeLessThanOrEqual(width);
        expect(card.y + card.h).toBeLessThanOrEqual(height);
      }

      const marks = trace.events.filter((e): e is CutMark => e.type === 'cutmark');
      expect(marks.length).toBeGreaterThan(0);
      for (const m of marks) {
        for (const card of cutouts.filter((c) => c.page === m.page)) {
          const overlaps =
            Math.max(m.x1, m.x2) > card.x + 0.01 &&
            Math.min(m.x1, m.x2) < card.x + card.w - 0.01 &&
            Math.max(m.y1, m.y2) > card.y + 0.01 &&
            Math.min(m.y1, m.y2) < card.y + card.h - 0.01;
          expect(overlaps).toBe(false);
        }
        expect(Math.min(m.x1, m.x2, m.y1, m.y2)).toBeGreaterThanOrEqual(0);
      }

      // No running header on cut-out pages; a page number on each.
      for (const page of pages) {
        expect(trace.events).not.toContainEqual(expect.objectContaining({ type: 'header', page }));
        expect(trace.events).toContainEqual(expect.objectContaining({ type: 'pageNumber', page }));
      }
    },
  );

  it("shows tags, ability names and corner stats, but never a Character's ability text", async () => {
    const characters = (['spades', 'hearts', 'diamonds', 'clubs'] as const).flatMap((suit) =>
      [1, 2].map((n) => ({
        ...character(suit, n),
        ...(suit === 'spades' && n === 1 ? { tags: ['printer', 'night'] } : {}),
      })),
    );
    const { cutouts, texts, firstCutoutPage } = await traced({
      characters,
      aces: [
        { ...ace('spades'), effect: { name: 'Boom', text: 'Deal 1 damage.' } },
        ace('hearts'),
        ace('diamonds'),
        ace('clubs'),
      ],
    });
    // The default frame's corners, the name, the empty art box's symbol, the tags in the
    // lighter face, the ability names, then Attack/Defense.
    expect(cutouts[0]!.texts).toEqual([
      '♠',
      '♠',
      'spades Character 1',
      '♠',
      'printer, night',
      'Tier 1 First',
      'Tier 2 Second',
      'Tier 3 Third',
      'Leader Lead',
      '0/1',
    ]);
    const onFirst = texts.filter((t) => t.page === firstCutoutPage);
    const tags = onFirst.find((t) => t.text === 'printer, night')!;
    expect(tags.font).toBe('DejaVuSansMono');
    expect(tags.align).toBe('center');
    // Stats sit in the bottom-right corner, below the ability names and left of the corner symbol.
    const stats = onFirst.find((t) => t.text === '0/1')!;
    const leader = onFirst.find((t) => t.text === 'Leader ')!;
    expect(stats.font).toBe('DejaVuSansMono-Bold');
    expect(stats.y).toBeGreaterThan(leader.y + 10);
    expect(stats.y).toBeGreaterThan(CARD.height - 40);
    expect(stats.x).toBeGreaterThan(CARD.width / 2);
    const statsWidth = stats.text.length * (1233 / 2048) * stats.size!; // monospaced advance
    expect(stats.x + statsWidth).toBeCloseTo(CARD.width - 24, 1);
    for (const text of texts.filter((t) => t.page >= firstCutoutPage).map((t) => t.text)) {
      expect(text).not.toMatch(/does something|Attack|Defense|Main Phase/);
    }
  });

  it("shows an Ace's effect name, if any, then its full effect text", async () => {
    const { cutouts } = await traced({
      aces: [
        { ...ace('spades'), effect: { name: 'Boom', text: 'Deal 1 damage.' } },
        ace('hearts'),
        ace('diamonds'),
        ace('clubs'),
      ],
    });
    const named = cutouts.find((c) => c.texts.includes('spades Ace'))!;
    expect(named.texts.filter((t) => t !== '♠')).toEqual([
      'spades Ace',
      'Effect Boom',
      'Deal 1 damage.',
    ]);
    const unnamed = cutouts.find((c) => c.texts.includes('hearts Ace'))!;
    expect(unnamed.texts.filter((t) => t !== '♥')).toEqual([
      'hearts Ace',
      'Effect',
      'Draw a card.',
    ]);
    // Aces have no stats.
    for (const card of [named, unnamed]) {
      expect(card.texts.some((t) => /^\d+\/\d+$/.test(t))).toBe(false);
    }
  });

  it('centres the ability names', async () => {
    const { texts, firstCutoutPage } = await traced();
    const onCard = texts.filter((t) => t.page === firstCutoutPage);
    // Each line is a bold label, then the name in regular, side by side.
    const advance = 1233 / 2048; // DejaVu Sans Mono's advance width, in ems.
    let checked = 0;
    onCard.forEach((label, i) => {
      if (!/^(Tier \d |Leader |Effect )/.test(label.text)) return;
      const name = onCard[i + 1]!;
      if (name) expect(name.x).toBeCloseTo(label.x + label.text.length * advance * label.size!, 1);
      const chars = label.text.length + (name?.text.length ?? 0);
      const centre = label.x + (chars * advance * label.size!) / 2;
      expect(centre).toBeCloseTo(CARD.width / 2, 0);
      checked++;
    });
    expect(checked).toBeGreaterThanOrEqual(5);
  });

  it('draws a full-width 4:3 art box under the name', async () => {
    const { texts, firstCutoutPage } = await traced();
    // The first card's third ♠, after the default frame's two corners, is the art box's.
    const symbol = texts.filter((t) => t.page === firstCutoutPage && t.text === '♠')[2]!;
    const name = texts.find((t) => t.page === firstCutoutPage && t.text === 'spades Character 1')!;
    expect(symbol.y).toBeGreaterThan(name.y);
    // The box is centred and 148 pt wide (16 pt in from each side), so its symbol is centred.
    expect(symbol.x).toBeGreaterThan(CARD.width / 2 - 30);
    expect(symbol.x).toBeLessThan(CARD.width / 2);
  });

  it('fits the longest ability name inside the card', async () => {
    const name = 'An ability name that runs right up to the limit!';
    expect(name).toHaveLength(48);
    const long = {
      ...character('spades'),
      name: 'Comrade Ludmila Ekaterina Vasilievna-Petrovskaya',
    };
    long.abilities = { ...long.abilities, tier1: { name, text: 'x' } };
    const { cutouts, texts, firstCutoutPage } = await traced({
      characters: [long, character('hearts'), character('diamonds'), character('clubs')],
    });
    expect(cutouts[0]!.texts).toContain(`Tier 1 ${name}`);
    expect(cutouts[0]!.texts).toContain(long.name);
    // Card text is drawn in the card's own coordinates: inside the 16 pt inset, above the bottom.
    const onCard = texts.filter((t) => t.page === firstCutoutPage && t.width !== undefined);
    expect(onCard.length).toBeGreaterThan(0);
    for (const t of onCard) {
      expect(t.x).toBeGreaterThanOrEqual(16);
      expect(t.x + t.width!).toBeLessThanOrEqual(CARD.width - 16);
      expect(t.y).toBeLessThan(CARD.height - 20);
    }
  });
});

describe('unprintableCharacters', () => {
  it('accepts suit symbols, accents, Greek and Cyrillic', () => {
    const sheet = sheetOf({
      name: 'Самиздат Éditions Ωmega ♠♥♦♣',
      characters: [
        { ...character('spades'), flavor: 'Line one\n\tTabbed' },
        character('hearts'),
        character('diamonds'),
        character('clubs'),
      ],
    });
    expect(unprintableCharacters(sheet)).toEqual([]);
  });

  it('names the card and field of each emoji', () => {
    const sheet = sheetOf({
      characters: [
        { ...character('spades'), flavor: 'Hot off the press 🔥🔥 and 📰' },
        character('hearts'),
        character('diamonds'),
        character('clubs'),
      ],
    });
    expect(unprintableCharacters(sheet)).toEqual([
      { card: 'spades-character-1', field: 'flavor', chars: ['🔥', '📰'] },
    ]);
  });
});
