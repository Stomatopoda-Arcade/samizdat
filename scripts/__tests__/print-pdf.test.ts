/**
 * @jest-environment node
 */
import { setManifestSchema, type SetManifestInput } from '@/sets/schema';
import { buildPrintSheet } from '@/sets/printSheet';
import { character, manifest } from '@/test/setFixtures';

import { renderPdf, unprintableCharacters } from '../print-pdf';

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
