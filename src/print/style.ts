/**
 * The shared Samizdat look of every PDF the app and the scripts write (the set print sheet and the rules),
 * taken from the typewriter-key logo in `assets/logo/icon.svg`: ink on white, a press red
 * accent, the key's ring and face as tints, and a typewriter monospace face.
 *
 * The fonts and logo are passed in, because Node reads them from files and the app bundles them.
 * The app loads this module only when it draws a PDF, as pdfkit is large.
 */
import PDFDocument from 'pdfkit';

export type PaperSize = 'a4' | 'letter';
export const PAPER_SIZES: readonly PaperSize[] = ['a4', 'letter'];

export const PALETTE = {
  /** Body text and lines. */
  ink: '#1C1A17',
  /** Secondary text: details, labels, page numbers. */
  muted: '#5A554D',
  /** The only accent: rules under headings, red suits. */
  red: '#C8321E',
  /** The key's outer ring: hairlines and the badge rim. */
  ring: '#D9D3C5',
  /** The key's face: panels and badge centres. */
  keyFace: '#F3EDDF',
  white: '#FFFFFF',
} as const;

export type FontName = 'regular' | 'bold' | 'italic' | 'boldItalic';
/**
 * The bytes of DejaVu Sans Mono: a typewriter face that covers the suit symbols, Latin, Greek
 * and Cyrillic.
 */
export type Fonts = Record<FontName, Uint8Array>;

export interface PrintResources {
  fonts: Fonts;
  logo: Logo;
}

/** 18 mm, in points. */
export const MARGIN = 51;
const HEADER_LOGO = 14;
const HEADER_TOP = 20;
const FOOTER_SIZE = 8;

// --- Tracing ------------------------------------------------------------------------------------

/**
 * What a document drew, for tests: pdfkit subsets fonts and writes glyph ids, so the text of a
 * PDF can't be searched. Only recorded when a trace is passed to `newDocument`.
 */
export type TraceEvent =
  | {
      type: 'text';
      page: number;
      text: string;
      x: number;
      y: number;
      width?: number;
      /** The PostScript name of the font, such as `DejaVuSansMono-Bold`. */
      font?: string;
      size?: number;
      align?: string;
    }
  | {
      type: 'card';
      page: number;
      x: number;
      y: number;
      w: number;
      h: number;
      preview: boolean;
      /** Every string drawn on the card. */
      texts: string[];
    }
  | { type: 'cutmark'; page: number; x1: number; y1: number; x2: number; y2: number }
  | { type: 'header'; page: number; title: string }
  | { type: 'pageNumber'; page: number; x: number; y: number; text: string };

export interface Trace {
  events: TraceEvent[];
}

interface DocState {
  logo: Logo;
  page: number;
  trace?: Trace;
  /** Pages without a running header, whose number is centred on `centerX` at `y` instead. */
  gridPages: Map<number, { centerX: number; y: number }>;
  /** Pages opened by a title block, which replaces the running header. */
  titlePages: Set<number>;
}
const states = new WeakMap<PDFKit.PDFDocument, DocState>();
const stateOf = (doc: PDFKit.PDFDocument) => states.get(doc)!;

/** The index of the page being drawn, from 0. */
export const pageIndex = (doc: PDFKit.PDFDocument) => stateOf(doc).page;

export function record(doc: PDFKit.PDFDocument, event: TraceEvent): void {
  stateOf(doc).trace?.events.push(event);
}

// --- Documents ----------------------------------------------------------------------------------

export interface StyledDocument {
  doc: PDFKit.PDFDocument;
  /** Draws headers and page numbers on every page, ends the document and resolves its bytes. */
  finish: () => Promise<Uint8Array>;
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

export function newDocument({
  resources,
  title,
  paper = 'a4',
  creator,
  trace,
}: {
  resources: PrintResources;
  title: string;
  paper?: PaperSize;
  creator: string;
  trace?: Trace;
}): StyledDocument {
  const doc = new PDFDocument({
    size: paper === 'a4' ? 'A4' : 'LETTER',
    margin: MARGIN,
    bufferPages: true,
    info: { Title: title, Creator: creator },
    displayTitle: true,
    // No default font: pdfkit's browser build doesn't include Helvetica.
    font: null as unknown as string,
  });
  for (const [name, bytes] of Object.entries(resources.fonts)) {
    doc.registerFont(name, bytes as Buffer);
  }
  doc.font('regular').fillColor(PALETTE.ink);

  const state: DocState = {
    logo: resources.logo,
    page: 0,
    trace,
    gridPages: new Map(),
    titlePages: new Set(),
  };
  states.set(doc, state);
  doc.on('pageAdded', () => {
    state.page = doc.bufferedPageRange().count - 1;
  });
  if (trace) {
    const text = doc.text.bind(doc);
    doc.text = ((value: string, x?: number | object, y?: number, options?: object) => {
      const opts = (typeof x === 'object' ? x : options) as
        { width?: number; align?: string } | undefined;
      const at = typeof x === 'number' ? { x, y: y ?? doc.y } : { x: doc.x, y: doc.y };
      trace.events.push({
        type: 'text',
        page: state.page,
        text: String(value),
        ...at,
        width: opts?.width,
        font: (doc as unknown as { _font?: { name?: string } })._font?.name,
        size: (doc as unknown as { _fontSize?: number })._fontSize,
        align: opts?.align,
      });
      return typeof x === 'object' ? text(value, x) : text(value, x, y, options);
    }) as typeof doc.text;
  }

  const chunks: Uint8Array[] = [];
  doc.on('data', (chunk: Uint8Array) => chunks.push(chunk));
  const done = new Promise<Uint8Array>((resolve, reject) => {
    doc.on('end', () => resolve(concat(chunks)));
    doc.on('error', reject);
  });

  const finish = () => {
    decoratePages(doc, title);
    doc.end();
    return done;
  };
  return { doc, finish };
}

/**
 * Marks the current page as a full-page grid: no running header, and its page number centred
 * on `centerX` with its top at `y`, instead of in the bottom margin.
 */
export function markGridPage(
  doc: PDFKit.PDFDocument,
  pageNumberAt: { centerX: number; y: number },
) {
  stateOf(doc).gridPages.set(pageIndex(doc), pageNumberAt);
}

/** Draws text outside the margins without pdfkit starting a new page. */
function inMargin(doc: PDFKit.PDFDocument, draw: () => void) {
  const { top, bottom } = doc.page.margins;
  doc.page.margins.top = 0;
  doc.page.margins.bottom = 0;
  draw();
  doc.page.margins.top = top;
  doc.page.margins.bottom = bottom;
}

function decoratePages(doc: PDFKit.PDFDocument, title: string) {
  const state = stateOf(doc);
  const { start, count } = doc.bufferedPageRange();
  for (let i = start; i < start + count; i++) {
    doc.switchToPage(i);
    state.page = i;
    const { width, height } = doc.page;
    const grid = state.gridPages.get(i);
    inMargin(doc, () => {
      if (i > 0 && !grid && !state.titlePages.has(i)) {
        drawLogo(doc, MARGIN, HEADER_TOP, HEADER_LOGO);
        doc.font('regular').fontSize(8).fillColor(PALETTE.muted);
        doc.text(title, MARGIN + HEADER_LOGO + 6, HEADER_TOP + 3, {
          width: width - 2 * MARGIN - HEADER_LOGO - 6,
          height: 10,
          lineBreak: false,
          ellipsis: true,
        });
        doc
          .moveTo(MARGIN, HEADER_TOP + HEADER_LOGO + 5)
          .lineTo(width - MARGIN, HEADER_TOP + HEADER_LOGO + 5)
          .lineWidth(0.5)
          .strokeColor(PALETTE.ring)
          .stroke();
        record(doc, { type: 'header', page: i, title });
      }
      const label = `— ${i + 1} —`;
      doc
        .font('regular')
        .fontSize(grid ? 7 : FOOTER_SIZE)
        .fillColor(PALETTE.muted);
      const x = (grid ? grid.centerX * 2 : width) / 2 - doc.widthOfString(label) / 2;
      const y = grid ? grid.y : height - MARGIN / 2 - FOOTER_SIZE / 2;
      doc.text(label, x, y, { lineBreak: false });
      record(doc, { type: 'pageNumber', page: i, x, y, text: label });
    });
  }
  doc.fillColor(PALETTE.ink);
}

// --- Contrast -----------------------------------------------------------------------------------

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** The WCAG contrast ratio of two `#RRGGBB` colours. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

// --- Logo ---------------------------------------------------------------------------------------

type Transform = { type: 'translate'; x: number; y: number } | { type: 'scale'; s: number };

export type LogoNode =
  | { type: 'rect'; x: number; y: number; width: number; height: number; rx: number; fill?: string }
  | { type: 'circle'; cx: number; cy: number; r: number; fill?: string }
  | { type: 'path'; d: string; fill?: string }
  | { type: 'g'; transforms: Transform[]; fill?: string; children: LogoNode[] };

export interface Logo {
  /** The viewBox's width; the mark is square. */
  size: number;
  nodes: LogoNode[];
}

const TAG = /<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z-]+="[^"]*")*)\s*(\/?)>/g;
const ATTR = /([a-zA-Z-]+)="([^"]*)"/g;

function parseTransforms(value: string): Transform[] {
  const out: Transform[] = [];
  for (const m of value.matchAll(/(translate|scale)\(([^)]*)\)/g)) {
    const n = m[2]!
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (m[1] === 'translate') out.push({ type: 'translate', x: n[0]!, y: n[1] ?? 0 });
    else out.push({ type: 'scale', s: n[0]! });
  }
  if (out.length === 0 && value.trim()) throw new Error(`Unsupported logo transform: ${value}`);
  return out;
}

/**
 * Parses the logo SVG. Only the elements the mark uses are understood (`svg`, `g` with
 * translate/scale, `rect`, `circle`, `path`); anything else throws, so a changed icon fails
 * loudly instead of drawing wrong.
 */
export function parseLogo(svg: string): Logo {
  const root: LogoNode & { type: 'g' } = { type: 'g', transforms: [], children: [] };
  const stack = [root];
  let size: number | undefined;
  const leftover = svg.replace(
    TAG,
    (_, close: string, name: string, rawAttrs: string, selfClose: string) => {
      const attrs = Object.fromEntries([...rawAttrs.matchAll(ATTR)].map((m) => [m[1]!, m[2]!]));
      const num = (k: string) => {
        const v = Number(attrs[k] ?? 0);
        if (!Number.isFinite(v)) throw new Error(`Bad logo attribute ${k}="${attrs[k]}"`);
        return v;
      };
      const parent = stack.at(-1)!;
      if (close) {
        if (name !== 'svg' && name !== 'g') throw new Error(`Unexpected </${name}> in the logo`);
        if (name === 'g') stack.pop();
        return '';
      }
      switch (name) {
        case 'svg': {
          const box = (attrs.viewBox ?? '').split(/\s+/).map(Number);
          if (box.length !== 4 || box[2] !== box[3]) throw new Error('The logo must be square');
          size = box[2];
          return '';
        }
        case 'g': {
          const g: LogoNode = {
            type: 'g',
            transforms: parseTransforms(attrs.transform ?? ''),
            fill: attrs.fill,
            children: [],
          };
          parent.children.push(g);
          if (!selfClose) stack.push(g);
          return '';
        }
        case 'rect':
          parent.children.push({
            type: 'rect',
            x: num('x'),
            y: num('y'),
            width: num('width'),
            height: num('height'),
            rx: num('rx'),
            fill: attrs.fill,
          });
          return '';
        case 'circle':
          parent.children.push({
            type: 'circle',
            cx: num('cx'),
            cy: num('cy'),
            r: num('r'),
            fill: attrs.fill,
          });
          return '';
        case 'path':
          if (!attrs.d) throw new Error('A logo path has no d');
          parent.children.push({ type: 'path', d: attrs.d, fill: attrs.fill });
          return '';
        default:
          throw new Error(`Unsupported element <${name}> in the logo`);
      }
    },
  );
  if (leftover.trim())
    throw new Error(`Unexpected content in the logo: ${leftover.trim().slice(0, 40)}`);
  if (size === undefined) throw new Error('The logo has no <svg viewBox>');
  return { size, nodes: root.children };
}

function drawNodes(doc: PDFKit.PDFDocument, nodes: LogoNode[], inherited: string) {
  for (const node of nodes) {
    const fill = node.fill ?? inherited;
    switch (node.type) {
      case 'rect':
        if (node.rx > 0) doc.roundedRect(node.x, node.y, node.width, node.height, node.rx);
        else doc.rect(node.x, node.y, node.width, node.height);
        doc.fill(fill);
        break;
      case 'circle':
        doc.circle(node.cx, node.cy, node.r).fill(fill);
        break;
      case 'path':
        doc.path(node.d).fill(fill);
        break;
      case 'g':
        doc.save();
        for (const t of node.transforms) {
          if (t.type === 'translate') doc.translate(t.x, t.y);
          else doc.scale(t.s);
        }
        drawNodes(doc, node.children, fill);
        doc.restore();
        break;
    }
  }
}

/** Draws the logo mark as vectors, `size` points square, with rounded corners like the icon. */
export function drawLogo(doc: PDFKit.PDFDocument, x: number, y: number, size: number) {
  const mark = stateOf(doc).logo;
  doc.save();
  doc.roundedRect(x, y, size, size, size * 0.22).clip();
  doc.translate(x, y).scale(size / mark.size);
  drawNodes(doc, mark.nodes, '#000000');
  doc.restore();
}

// --- Headings and title block -------------------------------------------------------------------

/** The page's usable width. */
export const contentWidth = (doc: PDFKit.PDFDocument) => doc.page.width - 2 * MARGIN;

/**
 * Draws a title block at the top of the current page, in place of its running header: the logo and `samizdat` wordmark, the document title, an
 * optional lead paragraph, the details beneath, and a red rule. Leaves `doc.y` under the rule.
 */
export function drawTitleBlock(
  doc: PDFKit.PDFDocument,
  title: string,
  details: string[],
  lead?: string,
) {
  stateOf(doc).titlePages.add(pageIndex(doc));
  const width = contentWidth(doc);
  const logoSize = 44;
  const top = doc.page.margins.top;
  drawLogo(doc, MARGIN, top, logoSize);
  doc.font('bold').fontSize(24).fillColor(PALETTE.ink);
  doc.text('samizdat', MARGIN + logoSize + 12, top + (logoSize - 24 * 1.16) / 2, {
    lineBreak: false,
  });

  doc.y = top + logoSize + 18;
  doc.x = MARGIN;
  doc.font('bold').fontSize(20).fillColor(PALETTE.ink).text(title, MARGIN, doc.y, { width });
  doc.y += 4;
  if (lead) {
    doc.font('regular').fontSize(10).fillColor(PALETTE.ink).text(lead, MARGIN, doc.y, { width });
    doc.y += 6;
  }
  doc.font('regular').fontSize(9).fillColor(PALETTE.muted);
  for (const line of details) doc.text(line, MARGIN, doc.y, { width, lineGap: 1.5 });
  doc.y += 8;
  rule(doc, PALETTE.red, 1.5);
  doc.y += 6;
  doc.fillColor(PALETTE.ink);
}

/** A full-width rule at `doc.y`. */
export function rule(doc: PDFKit.PDFDocument, color: string, width = 1) {
  doc
    .moveTo(MARGIN, doc.y)
    .lineTo(doc.page.width - MARGIN, doc.y)
    .lineWidth(width)
    .strokeColor(color)
    .stroke();
}

const BADGE = 22;
export const KEY_HEADING = { size: 14, height: BADGE + 10 } as const;

/** A round badge styled as the logo's typewriter key, holding `symbol`. */
export function drawKeyBadge(
  doc: PDFKit.PDFDocument,
  cx: number,
  cy: number,
  r: number,
  symbol: string,
  color: string,
) {
  // The logo's proportions: ring 66, ink 59, face 50.
  doc.circle(cx, cy, r).fill(PALETTE.ring);
  doc.circle(cx, cy, r * (59 / 66)).fill(PALETTE.ink);
  doc.circle(cx, cy, r * (50 / 66)).fill(PALETTE.keyFace);
  const size = r * (symbol.length > 1 ? 0.7 : 0.95);
  doc.font('bold').fontSize(size).fillColor(color);
  const w = doc.widthOfString(symbol);
  doc.text(symbol, cx - w / 2, cy - 0.6 * size, { lineBreak: false });
}

/**
 * Draws a section heading at `doc.y`: a key badge holding `symbol`, the heading text, and a thin
 * press-red rule beneath. Leaves `doc.y` under the rule.
 */
export function drawKeyBadgeHeading(
  doc: PDFKit.PDFDocument,
  symbol: string,
  text: string,
  symbolColor: string = PALETTE.ink,
) {
  const top = doc.y;
  drawKeyBadge(doc, MARGIN + BADGE / 2, top + BADGE / 2, BADGE / 2, symbol, symbolColor);
  doc.font('bold').fontSize(KEY_HEADING.size).fillColor(PALETTE.ink);
  const x = MARGIN + BADGE + 8;
  doc.text(text, x, top + (BADGE - KEY_HEADING.size * 1.16) / 2, {
    width: doc.page.width - MARGIN - x,
    lineBreak: false,
    ellipsis: true,
  });
  doc.y = top + BADGE + 4;
  rule(doc, PALETTE.red, 1);
  doc.y += 6;
  doc.x = MARGIN;
  doc.fillColor(PALETTE.ink);
}
