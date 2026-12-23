/**
 * Renders the game rules (`docs/rules.md`) as a PDF in the shared print style, for
 * `npm run rules:pdf`. It reads the rules with the same parser as the app's Rules tab
 * (src/rules/build.ts) and draws the same token types, so the two show the same rules.
 * Node only: pdfkit and the fonts are devDependencies and never reach the app.
 */
import { buildRules } from '../src/rules/build';
import { QUICK_REFERENCE_SLUG, type RulesDocument, type RulesToken } from '../src/rules/types';

import {
  contentWidth,
  drawKeyBadgeHeading,
  drawTitleBlock,
  KEY_HEADING,
  MARGIN,
  newDocument,
  PALETTE,
  type FontName,
  type PaperSize,
  type Trace,
} from './print-style';

const SIZE = { body: 10, h3: 12, h4: 10.5 } as const;
const GAP = { line: 2, block: 6, item: 3, section: 18, subheading: 10 } as const;
/** How far each nested list is indented. */
const INDENT = 14;

/** A run of inline text in one style. */
interface Run {
  text: string;
  bold: boolean;
  italic: boolean;
}

const fallbackText = (token: RulesToken) => token.raw ?? token.text ?? '';

/** Flattens inline tokens into styled runs, as the app's `Inline` does. */
function runs(
  tokens: readonly RulesToken[] | undefined,
  text: string | undefined,
  style = { bold: false, italic: false },
): Run[] {
  if (!tokens) return text ? [{ text, ...style }] : [];
  return tokens.flatMap((token): Run[] => {
    switch (token.type) {
      case 'text':
        return runs(token.tokens, token.text, style);
      case 'strong':
        return runs(token.tokens, token.text, { ...style, bold: true });
      case 'em':
        return runs(token.tokens, token.text, { ...style, italic: true });
      case 'codespan':
        return [{ text: token.text ?? '', bold: true, italic: style.italic }];
      default:
        return [{ text: fallbackText(token), ...style }];
    }
  });
}

/**
 * pdfkit may break a line between two runs even inside a word, leaving `**bold**,` as "bold"
 * then "," on the next line. So punctuation that runs straight on from the previous run moves
 * to the end of that run (letters and digits keep their own style). Empty runs are dropped.
 */
export function joinWords(parts: Run[]): Run[] {
  const out: Run[] = [];
  for (const part of parts) {
    let run = { ...part };
    const prev = out.at(-1);
    if (prev && /\S$/.test(prev.text)) {
      const glued = /^[^\s\p{L}\p{N}]+/u.exec(run.text)?.[0] ?? '';
      prev.text += glued;
      run = { ...run, text: run.text.slice(glued.length) };
    }
    if (run.text.length > 0) out.push(run);
  }
  return out;
}

const fontOf = (run: { bold: boolean; italic: boolean }): FontName =>
  run.bold ? (run.italic ? 'boldItalic' : 'bold') : run.italic ? 'italic' : 'regular';

export interface RulesPdfOptions {
  /** Records what was drawn, for tests. */
  trace?: Trace;
}

/** Writes the rules as a PDF. Throws the parser's message if the rules are malformed. */
export function renderRulesPdf(
  markdown: string,
  paper: PaperSize = 'a4',
  options: RulesPdfOptions = {},
): Promise<Buffer> {
  return renderRulesDocument(buildRules(markdown), paper, options);
}

export function renderRulesDocument(
  rules: RulesDocument,
  paper: PaperSize = 'a4',
  { trace }: RulesPdfOptions = {},
): Promise<Buffer> {
  const { doc, finish } = newDocument({
    title: rules.title,
    paper,
    creator: 'Samizdat rules:pdf',
    trace,
  });
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const atPageTop = () => doc.y <= doc.page.margins.top + 0.5;
  const lineHeight = (size: number) =>
    doc.font('regular').fontSize(size).currentLineHeight(true) + GAP.line;
  /** Starts a new page unless `height` fits on the rest of this one. */
  const keep = (height: number) => {
    if (!atPageTop() && doc.y + height > bottom()) doc.addPage();
  };
  const space = (gap: number) => {
    if (!atPageTop()) doc.y += gap;
  };

  /** Draws styled runs as one wrapped paragraph at x. */
  const paragraph = (
    parts: Run[],
    x: number,
    width: number,
    size: number,
    color: string = PALETTE.ink,
  ) => {
    const drawn = joinWords(parts);
    if (drawn.length === 0) return;
    const options = { width, lineGap: GAP.line };
    doc.fontSize(size).fillColor(color);
    drawn.forEach((run, i) => {
      const continued = i < drawn.length - 1;
      doc.font(fontOf(run));
      if (i === 0) doc.text(run.text, x, doc.y, { ...options, continued });
      else doc.text(run.text, { ...options, continued });
    });
    doc.x = MARGIN;
  };

  const firstLine = (token: RulesToken | undefined) =>
    token?.type === 'heading' ? lineHeight(SIZE.h3) : lineHeight(SIZE.body);

  /** Draws block tokens at x, each separated by `gap`. */
  const blocks = (tokens: readonly RulesToken[], x: number, width: number, gap: number) => {
    let first = true;
    tokens.forEach((token, i) => {
      if (token.type === 'space') return;
      if (!first) space(gap);
      first = false;
      block(
        token,
        x,
        width,
        tokens.slice(i + 1).find((t) => t.type !== 'space'),
      );
    });
  };

  const block = (token: RulesToken, x: number, width: number, next: RulesToken | undefined) => {
    switch (token.type) {
      case 'heading': {
        const size = (token.depth ?? 3) <= 3 ? SIZE.h3 : SIZE.h4;
        // Never leave a heading as the last line on a page.
        keep(GAP.subheading + lineHeight(size) + GAP.block + firstLine(next));
        space(GAP.subheading - GAP.block);
        paragraph(
          runs(token.tokens, token.text).map((r) => ({ ...r, bold: true })),
          x,
          width,
          size,
        );
        return;
      }
      case 'paragraph':
      case 'text':
        keep(lineHeight(SIZE.body));
        paragraph(runs(token.tokens, token.text), x, width, SIZE.body);
        return;
      case 'list': {
        const start = typeof token.start === 'number' ? token.start : 1;
        const items = token.items ?? [];
        doc.font('regular').fontSize(SIZE.body);
        const markerWidth = Math.max(
          INDENT,
          doc.widthOfString(token.ordered ? `${start + items.length - 1}.` : '•') + 6,
        );
        items.forEach((item, i) => {
          if (i > 0) space(GAP.item);
          keep(lineHeight(SIZE.body));
          const marker = token.ordered ? `${start + i}.` : '•';
          const top = doc.y;
          doc.font('regular').fontSize(SIZE.body).fillColor(PALETTE.muted);
          doc.text(marker, x, top, { lineBreak: false });
          doc.y = top;
          blocks(item.tokens ?? [], x + markerWidth, width - markerWidth, GAP.item);
        });
        return;
      }
      default:
        keep(lineHeight(SIZE.body));
        paragraph([{ text: fallbackText(token), bold: false, italic: false }], x, width, SIZE.body);
    }
  };

  drawTitleBlock(doc, rules.title, [`Rules version ${rules.version}`]);
  const width = contentWidth(doc);
  const numbered = rules.sections.filter((s) => s.slug !== QUICK_REFERENCE_SLUG);
  numbered.forEach((section, i) => {
    const next = section.tokens.find((t) => t.type !== 'space');
    keep(GAP.section + KEY_HEADING.height + firstLine(next));
    space(GAP.section);
    drawKeyBadgeHeading(doc, String(i + 1), section.title);
    blocks(section.tokens, MARGIN, width, GAP.block);
  });

  // The quick reference is a page of its own at the end, so it can be used without the rest.
  const quickReference = rules.sections.find((s) => s.slug === QUICK_REFERENCE_SLUG);
  if (quickReference) {
    doc.addPage();
    drawTitleBlock(doc, quickReference.title, [`${rules.title}, version ${rules.version}`]);
    space(GAP.block);
    blocks(quickReference.tokens, MARGIN, width, GAP.block);
  }

  return finish();
}
