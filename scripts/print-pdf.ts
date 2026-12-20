/**
 * Renders a set's print sheet (src/sets/printSheet.ts) as a PDF for `npm run set:pack`.
 * Node only: pdfkit and the DejaVu fonts are devDependencies and never reach the app.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { create, type Font } from 'fontkit';
import PDFDocument from 'pdfkit';

import {
  sheetTexts,
  type PrintSheet,
  type SheetEntry,
  type SheetSource,
} from '../src/sets/printSheet';

export type PaperSize = 'a4' | 'letter';
export const PAPER_SIZES: readonly PaperSize[] = ['a4', 'letter'];

// DejaVu Sans covers the suit symbols, Latin, Greek and Cyrillic; the 14 standard PDF fonts
// have no suit symbols and no Cyrillic.
const FONT_DIR = join(dirname(require.resolve('dejavu-fonts-ttf/package.json')), 'ttf');
const FONTS = {
  regular: join(FONT_DIR, 'DejaVuSans.ttf'),
  bold: join(FONT_DIR, 'DejaVuSans-Bold.ttf'),
  italic: join(FONT_DIR, 'DejaVuSans-Oblique.ttf'),
} as const;
type FontName = keyof typeof FONTS;

const MARGIN = 56; // 2 cm, in points.
const BLACK = '#000000';
const SIZE = { title: 20, section: 15, card: 12.5, body: 10 } as const;
const GAP = { line: 1.5, field: 5, entry: 14, section: 10 } as const;

/** One run of text in an entry, drawn top to bottom. */
interface Part {
  font: FontName;
  size: number;
  text: string;
  gapBefore: number;
}

function entryParts(entry: SheetEntry): Part[] {
  const parts: Part[] = [
    { font: 'bold', size: SIZE.card, text: entry.name.text, gapBefore: 0 },
    { font: 'regular', size: SIZE.body, text: entry.summary, gapBefore: 1 },
  ];
  if (entry.tags.length > 0) {
    const tags = `Tags: ${entry.tags.map((t) => t.text).join(', ')}`;
    parts.push({ font: 'regular', size: SIZE.body, text: tags, gapBefore: 0 });
  }
  for (const field of entry.fields) {
    const title = field.name ? `${field.label} · ${field.name.text}` : field.label;
    parts.push({ font: 'bold', size: SIZE.body, text: title, gapBefore: GAP.field });
    parts.push({ font: 'regular', size: SIZE.body, text: field.text.text, gapBefore: 0 });
  }
  if (entry.flavor) {
    parts.push({ font: 'italic', size: SIZE.body, text: entry.flavor.text, gapBefore: GAP.field });
  }
  return parts;
}

/** Writes the print sheet as a PDF: black on white, each card kept on one page if it fits. */
export function renderPdf(sheet: PrintSheet, paper: PaperSize = 'a4'): Promise<Buffer> {
  const doc = new PDFDocument({
    size: paper === 'a4' ? 'A4' : 'LETTER',
    margin: MARGIN,
    info: { Title: sheet.title.text, Creator: 'Samizdat set:pack' },
    displayTitle: true,
  });
  for (const [name, path] of Object.entries(FONTS)) doc.registerFont(name, path);
  doc.fillColor(BLACK);

  const chunks: Buffer[] = [];
  doc.on('data', (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const width = doc.page.width - 2 * MARGIN;
  const options = { width, lineGap: GAP.line };
  const bottom = () => doc.page.height - doc.page.margins.bottom;
  const atPageTop = () => doc.y <= doc.page.margins.top + 0.5;
  const write = ({ font, size, text, gapBefore }: Part) => {
    if (!atPageTop()) doc.y += gapBefore;
    doc.x = MARGIN;
    doc.font(font).fontSize(size).text(text, options);
  };
  const height = (parts: Part[]) =>
    parts.reduce(
      (sum, p) =>
        sum + p.gapBefore + doc.font(p.font).fontSize(p.size).heightOfString(p.text, options),
      0,
    );
  /** Starts a new page first unless the parts fit on the rest of this one. */
  const keepTogether = (parts: Part[]) => {
    if (!atPageTop() && doc.y + height(parts) > bottom()) doc.addPage();
  };

  write({ font: 'bold', size: SIZE.title, text: sheet.title.text, gapBefore: 0 });
  if (sheet.description) {
    write({ font: 'regular', size: SIZE.body, text: sheet.description.text, gapBefore: GAP.field });
  }
  doc.y += GAP.field;
  for (const d of sheet.details) {
    write({ font: 'regular', size: SIZE.body, text: `${d.label}: ${d.value.text}`, gapBefore: 0 });
  }

  for (const section of sheet.sections) {
    const heading: Part = {
      font: 'bold',
      size: SIZE.section,
      text: section.heading,
      gapBefore: GAP.entry + GAP.section,
    };
    section.entries.forEach((entry, i) => {
      const parts = entryParts(entry);
      parts[0]!.gapBefore = i === 0 ? GAP.section : GAP.entry;
      // Keep a suit heading with its first card.
      keepTogether(i === 0 ? [heading, ...parts] : parts);
      if (i === 0) write(heading);
      parts.forEach(write);
    });
  }

  doc.end();
  return done;
}

export interface GlyphWarning extends SheetSource {
  /** The distinct characters the PDF font can't draw, in order of appearance. */
  chars: string[];
}

let fonts: Font[] | undefined;
function loadFonts(): Font[] {
  fonts ??= Object.values(FONTS).map((path) => {
    const font = create(new Uint8Array(readFileSync(path)));
    if (!('hasGlyphForCodePoint' in font)) throw new Error(`Not a single font: ${path}`);
    return font;
  });
  return fonts;
}

// Line breaks and tabs are layout, not glyphs.
const LAYOUT = new Set(['\n', '\t']);

/** Every sheet text containing characters the PDF fonts can't draw, such as emoji. */
export function unprintableCharacters(sheet: PrintSheet): GlyphWarning[] {
  const all = loadFonts();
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
