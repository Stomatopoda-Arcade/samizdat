/**
 * Renders a set's print sheet (src/sets/printSheet.ts) as a PDF, for the app and
 * `npm run set:pack`, in the shared print style (style.ts): a text reference with each card's art box beside
 * its entry, then a cut-out sheet of every card at playing-card size.
 * The caller converts the images, as Node and the app use different tools for that.
 */
import { create, type Font } from 'fontkit';

import { sheetTexts, type PrintSheet, type SheetEntry, type SheetSource } from '../sets/printSheet';
import type { Suit } from '../sets/schema';
import { SUIT_LABEL, SUIT_SYMBOL } from '../sets/suits';

import { imageKey, type PreparedImage, type WantedImage } from './images';
import {
  contentWidth,
  drawKeyBadgeHeading,
  drawTitleBlock,
  KEY_HEADING,
  MARGIN,
  markGridPage,
  newDocument,
  pageIndex,
  PALETTE,
  record,
  type FontName,
  type Fonts,
  type PaperSize,
  type PrintResources,
  type Trace,
} from './style';

const SIZE = { name: 12, body: 9, summary: 8.5 } as const;
const GAP = { line: 1.5, field: 4, entry: 10, section: 16 } as const;
/** Panel padding, 3 mm. */
const PAD = 8.5;
const PANEL_RADIUS = 6;

/** A standard playing card, 63.5 × 88.9 mm (2.5 × 3.5 in), in points. */
export const CARD = { width: 180, height: 252, radius: 8.5 } as const;
/** An entry's preview: the card's art box alone, 42 × 32 mm. */
export const PREVIEW = { width: 120, height: 90 } as const;
/** Space between an entry's text and its preview, 3 mm. */
const GUTTER = 8.5;
/** Cut-out pages: 3 × 3 cards with no gutter, so neighbours share cut lines. */
const GRID = { columns: 3, rows: 3 } as const;
const CUT_MARK = { offset: 3, length: 9, width: 0.25 } as const;

export const suitColor = (suit: Suit) =>
  suit === 'hearts' || suit === 'diamonds' ? PALETTE.red : PALETTE.ink;

/** One run of text in an entry, drawn top to bottom. */
interface Part {
  font: FontName;
  size: number;
  text: string;
  gapBefore: number;
  color: string;
}

function entryParts(entry: SheetEntry): Part[] {
  const { ink, muted } = PALETTE;
  const parts: Part[] = [
    { font: 'bold', size: SIZE.name, text: entry.name.text, gapBefore: 0, color: ink },
    { font: 'regular', size: SIZE.summary, text: entry.summary, gapBefore: 2, color: muted },
  ];
  if (entry.tags.length > 0) {
    const tags = `Tags: ${entry.tags.map((t) => t.text).join(', ')}`;
    parts.push({ font: 'regular', size: SIZE.summary, text: tags, gapBefore: 0, color: muted });
  }
  for (const field of entry.fields) {
    const title = field.name ? `${field.label} · ${field.name.text}` : field.label;
    parts.push({ font: 'bold', size: SIZE.body, text: title, gapBefore: GAP.field, color: ink });
    parts.push({
      font: 'regular',
      size: SIZE.body,
      text: field.text.text,
      gapBefore: 0,
      color: ink,
    });
  }
  if (entry.flavor) {
    parts.push({
      font: 'italic',
      size: SIZE.body,
      text: entry.flavor.text,
      gapBefore: GAP.field,
      color: muted,
    });
  }
  return parts;
}

/** Images opened by pdfkit, so one used on several cards is decoded and embedded once. */
type Images = Map<string, PDFKit.Mixins.ImageSrc>;

/** Every image the sheet shows, once each. */
export function wantedImages(sheet: PrintSheet): WantedImage[] {
  const wanted: WantedImage[] = [];
  for (const section of sheet.sections) {
    if (section.frame) wanted.push({ kind: 'frame', path: section.frame });
    for (const entry of section.entries) {
      if (entry.art) wanted.push({ kind: 'art', path: entry.art });
    }
  }
  return [...new Map(wanted.map((w) => [imageKey(w.kind, w.path), w])).values()];
}

// --- Cards --------------------------------------------------------------------------------------

/** The largest size from `max` down to `min` at which `text` fits on one line of `width`. */
function fitSize(
  doc: PDFKit.PDFDocument,
  font: FontName,
  text: string,
  width: number,
  max: number,
  min: number,
) {
  doc.font(font);
  for (let size = max; size > min; size -= 0.25) {
    if (doc.fontSize(size).widthOfString(text) <= width) return size;
  }
  return min;
}

/** A white panel at 85 % opacity, so labels stay legible on any frame. */
function labelPanel(doc: PDFKit.PDFDocument, x: number, y: number, w: number, h: number) {
  doc.save();
  doc.roundedRect(x, y, w, h, 3).fillOpacity(0.85).fill(PALETTE.white);
  doc.restore();
}

const NAME = { inset: 24, max: 9, min: 7 } as const;
const LINE = { max: 7, min: 6 } as const;
/** Attack/Defense in the bottom-right corner, right-aligned left of the frame's corner symbol. */
const STATS = { size: 11, right: 24 } as const;
/** Inside the frame: the default frame's border and most set frames fit within 16 pt. */
const INSET = { top: 13, side: 16, bottom: 20 } as const;
/** Art sits in a landscape box, like trading card games, not a playing-card-shaped window. */
export const ART_RATIO = 4 / 3;

/**
 * Draws a card's art box: the art cropped to fill it, or the suit symbol on `fill`, a tint that
 * sets the box off from what is behind it. Returns the strings drawn.
 */
function drawArtBox(
  doc: PDFKit.PDFDocument,
  entry: SheetEntry,
  images: Images,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
): string[] {
  const color = suitColor(entry.suit);
  const art = entry.art ? images.get(imageKey('art', entry.art)) : undefined;
  const texts: string[] = [];
  doc.save();
  doc.roundedRect(x, y, w, h, 4).clip();
  if (art) {
    doc.image(art, x, y, { cover: [w, h], align: 'center', valign: 'center' });
  } else {
    const symbol = SUIT_SYMBOL[entry.suit];
    doc.rect(x, y, w, h).fill(fill);
    const size = h * 0.55;
    doc.font('regular').fontSize(size).fillColor(color);
    texts.push(symbol);
    doc.text(symbol, x + (w - doc.widthOfString(symbol)) / 2, y + h / 2 - 0.62 * size, {
      lineBreak: false,
    });
  }
  doc.restore();
  doc.roundedRect(x, y, w, h, 4).lineWidth(0.75).strokeColor(color).stroke();
  doc.fillColor(PALETTE.ink);
  return texts;
}

/** Draws an entry's preview: its art box alone, with no frame and no text. */
function drawPreview(
  doc: PDFKit.PDFDocument,
  entry: SheetEntry,
  images: Images,
  x: number,
  y: number,
) {
  const [savedX, savedY] = [doc.x, doc.y];
  // White, as the preview sits on a key-face panel.
  const texts = drawArtBox(doc, entry, images, x, y, PREVIEW.width, PREVIEW.height, PALETTE.white);
  doc.x = savedX;
  doc.y = savedY;
  record(doc, {
    type: 'card',
    page: pageIndex(doc),
    x,
    y,
    w: PREVIEW.width,
    h: PREVIEW.height,
    preview: true,
    texts,
  });
}

/**
 * Draws a cut-out card at playing-card size with its top-left corner at (x, y): the frame or a
 * default frame, the name, the art box across the card, then centred beneath it the tags, the
 * ability names (or an Ace's effect name and text), and a Character's Attack/Defense as `2/3`
 * in the bottom-right corner.
 */
function drawCutout(
  doc: PDFKit.PDFDocument,
  entry: SheetEntry,
  frame: string | undefined,
  images: Images,
  x: number,
  y: number,
) {
  const { width: W, height: H, radius } = CARD;
  const color = suitColor(entry.suit);
  const symbol = SUIT_SYMBOL[entry.suit];
  const texts: string[] = [];
  const say = (text: string, tx: number, ty: number, options: PDFKit.Mixins.TextOptions) => {
    texts.push(text);
    doc.text(text, tx, ty, options);
  };
  const [savedX, savedY] = [doc.x, doc.y];

  doc.save();
  doc.translate(x, y);
  doc.roundedRect(0, 0, W, H, radius).clip();
  doc.rect(0, 0, W, H).fill(PALETTE.white);

  const frameImage = frame ? images.get(imageKey('frame', frame)) : undefined;
  if (frameImage) {
    doc.image(frameImage, 0, 0, { width: W, height: H });
  } else {
    doc
      .roundedRect(5, 5, W - 10, H - 10, radius - 3)
      .lineWidth(3)
      .strokeColor(color)
      .stroke();
    doc.font('bold').fontSize(11).fillColor(color);
    say(symbol, 11, 10, { lineBreak: false });
    say(symbol, W - 11 - doc.widthOfString(symbol), H - 10 - 11 * 1.16, { lineBreak: false });
  }

  const nameWidth = W - 2 * NAME.inset;
  const nameSize = fitSize(doc, 'bold', entry.name.text, nameWidth, NAME.max, NAME.min);
  doc.font('bold').fontSize(nameSize);
  const nameH = doc.heightOfString(entry.name.text, { width: nameWidth });

  const lineWidth = W - 2 * INSET.side;
  // Centred text under the art: the tags, light; the ability or effect lines, bold labels with
  // regular names; then an Ace's effect text. Each item measures itself and draws at a y.
  type Item = { height: number; draw: (y: number) => void };
  const paragraph = (text: string, font: 'regular', color: string, fit: boolean): Item => {
    const fitted = fit ? fitSize(doc, font, text, lineWidth, LINE.max, LINE.min) : LINE.max;
    const size =
      doc.font(font).fontSize(fitted).widthOfString(text) <= lineWidth ? fitted : LINE.max;
    const height = doc.fontSize(size).heightOfString(text, { width: lineWidth });
    return {
      height: height + 1.5,
      draw: (y) => {
        doc.font(font).fontSize(size).fillColor(color);
        say(text, INSET.side, y, { width: lineWidth, align: 'center' });
      },
    };
  };
  const labelled = (label: string, name: string): Item => {
    // Shrink to fit one line; a line that must wrap anyway goes back to the full size.
    const text = name ? `${label} ${name}` : label;
    const fitted = fitSize(doc, 'bold', text, lineWidth, LINE.max, LINE.min);
    // DejaVu Sans Mono's bold and regular share one advance width, so the line measures alike.
    doc.font('bold');
    const oneLine = doc.fontSize(fitted).widthOfString(text) <= lineWidth;
    const size = oneLine ? fitted : LINE.max;
    const width = doc.fontSize(size).widthOfString(text);
    const height = oneLine
      ? doc.currentLineHeight(true)
      : doc.currentLineHeight(true) +
        doc.font('regular').heightOfString(name, { width: lineWidth });
    return {
      height: height + 1.5,
      draw: (y) => {
        doc.font('bold').fontSize(size).fillColor(PALETTE.ink);
        texts.push(text);
        if (oneLine) {
          // Centred by hand: pdfkit centres each styled run of a line on its own, so they'd overlap.
          const lx = INSET.side + (lineWidth - width) / 2;
          doc.text(name ? `${label} ` : label, lx, y, { lineBreak: false });
          if (name) {
            doc.font('regular').text(name, lx + doc.widthOfString(`${label} `), y, {
              lineBreak: false,
            });
          }
        } else {
          // Too long even at the smallest size: the label on its own line, the name wrapped below.
          doc.text(label, INSET.side + (lineWidth - doc.widthOfString(label)) / 2, y, {
            lineBreak: false,
          });
          doc.font('regular').text(name, INSET.side, y + doc.currentLineHeight(true), {
            width: lineWidth,
            align: 'center',
          });
        }
      },
    };
  };
  const { cutout } = entry;
  const items: Item[] = [
    ...(entry.tags.length
      ? [paragraph(entry.tags.map((t) => t.text).join(', '), 'regular', PALETTE.muted, true)]
      : []),
    ...cutout.lines.map((l) => labelled(l.label, l.name?.text ?? '')),
    ...(cutout.text ? [paragraph(cutout.text.text, 'regular', PALETTE.ink, false)] : []),
  ];
  const itemsH = items.reduce((sum, item) => sum + item.height, 0);

  // A Character's Attack/Defense, as `2/3` in the bottom-right corner, clear of the frame's
  // corner symbol.
  const stats = cutout.stats ? `${cutout.stats.attack}/${cutout.stats.defense}` : undefined;
  const statsH = stats ? STATS.size * 1.2 : 0;

  // The art box spans the card inside its frame, shrinking (still 4:3) if the text needs room.
  const artY = INSET.top + nameH + 7;
  let artW = lineWidth;
  let artH = artW / ART_RATIO;
  const bottom = H - INSET.bottom - (stats ? statsH + 6 : 0);
  const room = bottom - (items.length ? itemsH + 8 : 0) - artY;
  if (artH > room) {
    artH = Math.max(room, 40);
    artW = artH * ART_RATIO;
  }

  labelPanel(doc, NAME.inset - 4, INSET.top - 3, nameWidth + 8, nameH + 5);
  doc.font('bold').fontSize(nameSize).fillColor(PALETTE.ink);
  say(entry.name.text, NAME.inset, INSET.top, { width: nameWidth, align: 'center' });

  texts.push(...drawArtBox(doc, entry, images, (W - artW) / 2, artY, artW, artH, PALETTE.keyFace));

  if (items.length) {
    let ly = artY + artH + 8;
    labelPanel(doc, INSET.side - 4, ly - 3, lineWidth + 8, itemsH + 4);
    for (const item of items) {
      item.draw(ly);
      ly += item.height;
    }
  }

  if (stats) {
    doc.font('bold').fontSize(STATS.size);
    const sw = doc.widthOfString(stats);
    const sx = W - STATS.right - sw;
    const sy = H - INSET.bottom - statsH;
    labelPanel(doc, sx - 4, sy - 3, sw + 8, statsH + 4);
    doc.fillColor(PALETTE.ink);
    say(stats, sx, sy, { lineBreak: false });
  }

  doc.restore();
  doc.x = savedX;
  doc.y = savedY;
  doc.fillColor(PALETTE.ink);
  record(doc, { type: 'card', page: pageIndex(doc), x, y, w: W, h: H, preview: false, texts });
}

/** Thin marks beyond the edges of a `columns` × `rows` grid of cards at (gx, gy). */
function drawCutMarks(
  doc: PDFKit.PDFDocument,
  gx: number,
  gy: number,
  columns: number,
  rows: number,
) {
  const right = gx + columns * CARD.width;
  const bottom = gy + rows * CARD.height;
  const { offset, length } = CUT_MARK;
  const mark = (x1: number, y1: number, x2: number, y2: number) => {
    doc.moveTo(x1, y1).lineTo(x2, y2).lineWidth(CUT_MARK.width).strokeColor(PALETTE.ink).stroke();
    record(doc, { type: 'cutmark', page: pageIndex(doc), x1, y1, x2, y2 });
  };
  for (let c = 0; c <= columns; c++) {
    const x = gx + c * CARD.width;
    mark(x, gy - offset - length, x, gy - offset);
    mark(x, bottom + offset, x, bottom + offset + length);
  }
  for (let r = 0; r <= rows; r++) {
    const y = gy + r * CARD.height;
    mark(gx - offset - length, y, gx - offset, y);
    mark(right + offset, y, right + offset + length, y);
  }
}

// --- Document -----------------------------------------------------------------------------------

export interface RenderOptions {
  /** The sheet's `wantedImages`, converted, by `imageKey`. */
  images?: Map<string, PreparedImage>;
  /** The program named in the PDF's properties. */
  creator: string;
  /** Records what was drawn, for tests. */
  trace?: Trace;
}

/**
 * Writes the print sheet as a PDF: the title block, each suit's cards on key-face panels with a
 * preview beside each one (kept on one page when it fits), then the cut-out sheet.
 */
export async function renderPdf(
  sheet: PrintSheet,
  paper: PaperSize,
  resources: PrintResources,
  { images: prepared = new Map(), creator, trace }: RenderOptions,
): Promise<Uint8Array> {
  const { doc, finish } = newDocument({
    resources,
    title: sheet.title.text,
    paper,
    creator,
    trace,
  });
  // Missing from pdfkit's types.
  const { openImage } = doc as unknown as {
    openImage(this: PDFKit.PDFDocument, data: Uint8Array): PDFKit.Mixins.ImageSrc;
  };
  const images: Images = new Map();
  for (const { kind, path } of wantedImages(sheet)) {
    const key = imageKey(kind, path);
    const image = prepared.get(key);
    if (!image) throw new Error(`The image ${path} is missing.`);
    images.set(key, openImage.call(doc, image.data));
  }

  drawTitleBlock(
    doc,
    sheet.title.text,
    sheet.details.map((d) => `${d.label}: ${d.value.text}`),
    sheet.description?.text,
  );

  const width = contentWidth(doc);
  const textWidth = width - 2 * PAD - PREVIEW.width - GUTTER;
  const textOptions = { width: textWidth, lineGap: GAP.line };
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const atPageTop = () => doc.y <= doc.page.margins.top + 0.5;
  const pageRoom = () => doc.page.height - doc.page.margins.bottom - doc.page.margins.top;
  const textHeight = (parts: Part[]) =>
    parts.reduce(
      (sum, p) =>
        sum + p.gapBefore + doc.font(p.font).fontSize(p.size).heightOfString(p.text, textOptions),
      0,
    );
  const write = (p: Part, x: number) => {
    if (!atPageTop()) doc.y += p.gapBefore;
    doc.font(p.font).fontSize(p.size).fillColor(p.color).text(p.text, x, doc.y, textOptions);
  };

  for (const section of sheet.sections) {
    section.entries.forEach((entry, i) => {
      const parts = entryParts(entry);
      const panelH = Math.max(textHeight(parts), PREVIEW.height) + 2 * PAD;
      const gap = i === 0 ? GAP.section : GAP.entry;
      // Keep a suit heading with its first card, and each card on one page when it fits.
      const needed = gap + panelH + (i === 0 ? KEY_HEADING.height + GAP.section : 0);
      if (!atPageTop() && doc.y + Math.min(needed, pageRoom()) > bottom()) doc.addPage();
      if (i === 0) {
        if (!atPageTop()) doc.y += GAP.section;
        drawKeyBadgeHeading(
          doc,
          SUIT_SYMBOL[section.suit],
          SUIT_LABEL[section.suit],
          suitColor(section.suit),
        );
      } else if (!atPageTop()) {
        doc.y += GAP.entry;
      }

      const top = doc.y;
      const fits = top + panelH <= bottom();
      if (fits) doc.roundedRect(MARGIN, top, width, panelH, PANEL_RADIUS).fill(PALETTE.keyFace);
      drawPreview(doc, entry, images, MARGIN + width - PAD - PREVIEW.width, top + PAD);
      // An entry taller than a page flows on without its panel.
      doc.y = top + PAD;
      parts[0]!.gapBefore = 0;
      for (const part of parts) write(part, MARGIN + PAD);
      doc.y = fits ? top + panelH : Math.max(doc.y, top + PREVIEW.height + PAD);
      doc.x = MARGIN;
    });
  }

  // The cut-out sheet: every card at playing-card size, nine to a page.
  const cards = sheet.sections.flatMap((s) =>
    s.entries.map((entry) => ({ entry, frame: s.frame })),
  );
  const perPage = GRID.columns * GRID.rows;
  const gridW = GRID.columns * CARD.width;
  const gridH = GRID.rows * CARD.height;
  for (let start = 0; start < cards.length; start += perPage) {
    doc.addPage();
    const onPage = cards.slice(start, start + perPage);
    const gx = (doc.page.width - gridW) / 2;
    const gy = (doc.page.height - gridH) / 2;
    markGridPage(doc, { centerX: doc.page.width / 2, y: gy + gridH + CUT_MARK.offset });
    drawCutMarks(
      doc,
      gx,
      gy,
      Math.min(onPage.length, GRID.columns),
      Math.ceil(onPage.length / GRID.columns),
    );
    onPage.forEach(({ entry, frame }, i) => {
      const column = i % GRID.columns;
      const row = Math.floor(i / GRID.columns);
      drawCutout(doc, entry, frame, images, gx + column * CARD.width, gy + row * CARD.height);
    });
  }

  return finish();
}

export interface GlyphWarning extends SheetSource {
  /** The distinct characters the PDF font can't draw, in order of appearance. */
  chars: string[];
}

const opened = new WeakMap<Fonts, Font[]>();
function openFonts(fonts: Fonts): Font[] {
  const known = opened.get(fonts);
  if (known) return known;
  const all = Object.entries(fonts).map(([name, bytes]) => {
    const font = create(bytes);
    if (!('hasGlyphForCodePoint' in font)) throw new Error(`Not a single font: ${name}`);
    return font;
  });
  opened.set(fonts, all);
  return all;
}

// Line breaks and tabs are layout, not glyphs.
const LAYOUT = new Set(['\n', '\t']);

/** Every sheet text containing characters the PDF fonts can't draw, such as emoji. */
export function unprintableCharacters(sheet: PrintSheet, fonts: Fonts): GlyphWarning[] {
  const all = openFonts(fonts);
  const warnings: GlyphWarning[] = [];
  for (const { text, source } of sheetTexts(sheet)) {
    const missing = new Set<string>();
    for (const char of text) {
      if (LAYOUT.has(char) || missing.has(char)) continue;
      const code = char.codePointAt(0)!;
      if (!all.every((font) => font.hasGlyphForCodePoint(code))) missing.add(char);
    }
    if (missing.size > 0) warnings.push({ ...source, chars: [...missing] });
  }
  return warnings;
}
