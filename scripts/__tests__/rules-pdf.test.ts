/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildRules } from '@/rules/build';

import { MARGIN, type Trace, type TraceEvent } from '../print-style';
import { joinWords, renderRulesPdf } from '../rules-pdf-render';

type Text = Extract<TraceEvent, { type: 'text' }>;

const rulesMarkdown = (body: string, version = '9.9.9') =>
  `---\nversion: ${version}\n---\n\n# Test Rules\n\n${body}\n\n## Quick Reference\n\nDone.\n`;

async function texts(markdown: string, paper: 'a4' | 'letter' = 'a4') {
  const trace: Trace = { events: [] };
  const pdf = await renderRulesPdf(markdown, paper, { trace });
  return { pdf, trace, texts: trace.events.filter((e): e is Text => e.type === 'text') };
}

const FIXTURE = rulesMarkdown(
  [
    '## Setup',
    '',
    // Emphasis before the code span: marked's Jest build drops emphasis after one (tsx is fine).
    'The **Leader** goes first. Read *slowly* and ***carefully***. Roll a `D20`, then wait.',
    '',
    '1. One',
    '2. Two',
    '3. Three',
    '',
    '- Outer',
    '  - Inner',
  ].join('\n'),
);

describe('renderRulesPdf', () => {
  it('shows the rules version and title on the first page', async () => {
    const { texts: drawn } = await texts(FIXTURE);
    const first = drawn.filter((t) => t.page === 0).map((t) => t.text);
    expect(first).toEqual(
      expect.arrayContaining(['samizdat', 'Test Rules', 'Rules version 9.9.9']),
    );
  });

  it('numbers each section except the quick reference on a key badge', async () => {
    const { texts: drawn } = await texts(FIXTURE);
    const names = drawn.map((t) => t.text);
    expect(names.indexOf('1')).toBeGreaterThan(-1);
    expect(names.indexOf('1')).toBeLessThan(names.indexOf('Setup'));
    expect(names).not.toContain('2');
  });

  it.each(['a4', 'letter'] as const)(
    'puts the quick reference on one %s page of its own, last, with a full header',
    async (paper) => {
      const markdown = readFileSync(join(__dirname, '..', '..', 'docs', 'rules.md'), 'utf8');
      const { trace, texts: drawn } = await texts(markdown, paper);
      const title = drawn.find((t) => t.text === 'Quick Reference')!;
      const page = drawn.filter((t) => t.page === title.page);
      expect(page[0]!.text).toBe('samizdat');
      expect(page[1]).toBe(title);
      expect(title.page).toBe(Math.max(...drawn.map((t) => t.page)));
      const headers = trace.events.filter((e) => e.type === 'header').map((e) => e.page);
      expect(headers).toEqual(Array.from({ length: title.page - 1 }, (_, i) => i + 1));
    },
  );

  it('draws bold, italic and code without Markdown syntax', async () => {
    const { texts: drawn } = await texts(FIXTURE);
    const font = (text: string) => drawn.find((t) => t.text === text)?.font;
    expect(font('Leader')).toBe('DejaVuSansMono-Bold');
    expect(font('The ')).toBe('DejaVuSansMono');
    expect(font('D20,')).toBe('DejaVuSansMono-Bold');
    expect(font('slowly')).toBe('DejaVuSansMono-Oblique');
    // Punctuation straight after a run stays with it, so it can't wrap onto a line alone.
    expect(font('carefully.')).toBe('DejaVuSansMono-BoldOblique');
    for (const t of drawn) expect(t.text).not.toMatch(/\*|`/);
  });

  it('numbers ordered lists and indents nested lists', async () => {
    const { texts: drawn } = await texts(FIXTURE);
    const names = drawn.map((t) => t.text);
    const [one, two, three] = ['1.', '2.', '3.'].map((m) => names.indexOf(m));
    expect(one).toBeGreaterThan(-1);
    expect(one).toBeLessThan(two!);
    expect(two).toBeLessThan(three!);
    const x = (text: string) => drawn.find((t) => t.text === text)!.x;
    expect(x('Inner')).toBeGreaterThan(x('Outer'));
    expect(x('One')).toBeGreaterThan(x('1.'));
  });

  it('never leaves a heading at the bottom of a page', async () => {
    let movedToNextPage = 0;
    for (let lines = 20; lines <= 60; lines++) {
      const filler = Array.from({ length: lines }, (_, i) => `Filler paragraph ${i}.`).join('\n\n');
      const { texts: drawn } = await texts(
        rulesMarkdown(
          `## First\n\n${filler}\n\n### Sub heading\n\nAfter the sub heading.\n\n## Second\n\nAfter the section heading.`,
        ),
      );
      for (const [heading, after] of [
        ['Sub heading', 'After the sub heading.'],
        ['Second', 'After the section heading.'],
      ] as const) {
        const h = drawn.find((t) => t.text === heading)!;
        const a = drawn.find((t) => t.text === after)!;
        expect([heading, a.page]).toEqual([heading, h.page]);
        if (h.page > 0 && h.y < MARGIN + 12) movedToNextPage++;
      }
    }
    // The loop did put headings where they would have ended a page.
    expect(movedToNextPage).toBeGreaterThan(0);
  });

  it('writes Letter pages on request', async () => {
    const { pdf } = await texts(FIXTURE, 'letter');
    const boxes = [...pdf.toString('latin1').matchAll(/\/MediaBox \[([^\]]+)\]/g)];
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) expect(box[1]!.trim()).toBe('0 0 612 792');
  });

  it("throws the parser's message for a missing version", () => {
    expect(() => renderRulesPdf('---\ntitle: x\n---\n\n# T\n')).toThrow(
      'The rules front matter needs a version.',
    );
  });

  it('renders every section of docs/rules.md in order', async () => {
    const markdown = readFileSync(join(__dirname, '..', '..', 'docs', 'rules.md'), 'utf8');
    const { texts: drawn } = await texts(markdown);
    const names = drawn.map((t) => t.text);
    const positions = buildRules(markdown).sections.map((s) => names.indexOf(s.title));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    for (const t of drawn) expect(t.text).not.toContain('**');
  });
});

describe('joinWords', () => {
  const run = (text: string, bold = false) => ({ text, bold, italic: false });

  it('moves punctuation after a run onto that run', () => {
    expect(joinWords([run('phases', true), run(', not once')])).toEqual([
      run('phases,', true),
      run(' not once'),
    ]);
  });

  it('leaves words in their own style', () => {
    expect(joinWords([run('('), run('Recruit', true), run(')')])).toEqual([
      run('('),
      run('Recruit)', true),
    ]);
  });

  it('drops runs left empty', () => {
    expect(joinWords([run('end', true), run('.'), run('')])).toEqual([run('end.', true)]);
  });
});
