/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';

import {
  contrastRatio,
  drawKeyBadgeHeading,
  drawLogo,
  drawTitleBlock,
  LOGO_PATH,
  markGridPage,
  newDocument,
  PALETTE,
  parseLogo,
  type LogoNode,
  type Trace,
} from '../print-style';

function flatten(nodes: LogoNode[]): LogoNode[] {
  return nodes.flatMap((n) => (n.type === 'g' ? [n, ...flatten(n.children)] : [n]));
}

describe('parseLogo', () => {
  it('reads the typewriter-key mark from assets/logo/icon.svg', () => {
    const logo = parseLogo(readFileSync(LOGO_PATH, 'utf8'));
    expect(logo.size).toBe(200);
    const all = flatten(logo.nodes);
    expect(all.map((n) => n.type)).toEqual([
      'rect',
      'rect',
      'circle',
      'circle',
      'circle',
      'g',
      'path',
      'rect',
      'circle',
      'circle',
      'circle',
    ]);
    // Press red ground, ink stem, key ring, ink rim, key face; the cap inherits ink.
    expect(all.slice(0, 5).map((n) => n.fill)).toEqual([
      PALETTE.red,
      PALETTE.ink,
      PALETTE.ring,
      PALETTE.ink,
      PALETTE.keyFace,
    ]);
    const cap = all[5] as Extract<LogoNode, { type: 'g' }>;
    expect(cap.fill).toBe(PALETTE.ink);
    expect(cap.transforms).toEqual([
      { type: 'translate', x: 100, y: 96 },
      { type: 'scale', s: 0.42 },
      { type: 'translate', x: -100, y: -86 },
    ]);
  });

  it('throws on an element it does not understand', () => {
    expect(() =>
      parseLogo('<svg viewBox="0 0 10 10"><ellipse cx="1" cy="1" rx="1" ry="1"/></svg>'),
    ).toThrow(/ellipse/);
  });

  it('throws on a transform it does not understand', () => {
    expect(() =>
      parseLogo(
        '<svg viewBox="0 0 10 10"><g transform="rotate(4)"><rect width="1" height="1"/></g></svg>',
      ),
    ).toThrow(/transform/);
  });
});

describe('palette contrast', () => {
  it.each([
    ['ink on white', PALETTE.ink, PALETTE.white],
    ['ink on key face', PALETTE.ink, PALETTE.keyFace],
    ['muted on white', PALETTE.muted, PALETTE.white],
    ['muted on key face', PALETTE.muted, PALETTE.keyFace],
    ['red on white', PALETTE.red, PALETTE.white],
    ['red on key face', PALETTE.red, PALETTE.keyFace],
  ])('%s is at least 4.5:1', (_, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('newDocument', () => {
  async function threePages(trace: Trace, grid = false) {
    const { doc, finish } = newDocument({ title: 'My Doc', creator: 'test', trace });
    drawTitleBlock(doc, 'My Doc', ['Version: 1']);
    drawKeyBadgeHeading(doc, '1', 'First');
    drawLogo(doc, 100, 400, 40);
    doc.addPage();
    doc.text('Two');
    doc.addPage();
    if (grid) markGridPage(doc, { centerX: 300, y: 800 });
    doc.text('Three');
    return finish();
  }

  it('heads every page but the first and numbers every page', async () => {
    const trace: Trace = { events: [] };
    const pdf = await threePages(trace);
    expect(pdf.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    const headers = trace.events.filter((e) => e.type === 'header');
    expect(headers.map((e) => e.page)).toEqual([1, 2]);
    expect(headers.every((e) => e.type === 'header' && e.title === 'My Doc')).toBe(true);
    const numbers = trace.events.filter((e) => e.type === 'pageNumber');
    expect(numbers.map((e) => e.type === 'pageNumber' && e.text)).toEqual([
      '— 1 —',
      '— 2 —',
      '— 3 —',
    ]);
  });

  it('shows the wordmark on the first page', async () => {
    const trace: Trace = { events: [] };
    await threePages(trace);
    expect(trace.events).toContainEqual(
      expect.objectContaining({ type: 'text', page: 0, text: 'samizdat' }),
    );
  });

  it('leaves the header off grid pages and centres their number where asked', async () => {
    const trace: Trace = { events: [] };
    await threePages(trace, true);
    expect(trace.events.filter((e) => e.type === 'header').map((e) => e.page)).toEqual([1]);
    const number = trace.events.find((e) => e.type === 'pageNumber' && e.page === 2);
    expect(number).toMatchObject({ y: 800, text: '— 3 —' });
    expect(number!.type === 'pageNumber' && number!.x).toBeCloseTo(300 - (5 * 7 * 0.602) / 2, 0);
  });

  it('adds no pages while decorating', async () => {
    const trace: Trace = { events: [] };
    const pdf = await threePages(trace);
    expect(pdf.toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(3);
  });
});
