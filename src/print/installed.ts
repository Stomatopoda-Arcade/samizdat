import { fieldLabel } from '@/builder/check';
import { buildPrintSheet } from '@/sets/printSheet';
import type { InstalledSet } from '@/sets/repository';
import type { SetStorage } from '@/sets/storage';

import { loadAppFonts } from './appFonts';
import { prepareAppImages } from './appImages';
import { LOGO_SVG } from './logo';
import type { Fonts, PaperSize } from './style';

// pdfkit is large, so these modules are loaded only when a PDF is made.
/* eslint-disable @typescript-eslint/no-require-imports */
const loadPdf = () => require('./pdf') as typeof import('./pdf');
const loadStyle = () => require('./style') as typeof import('./style');
/* eslint-enable @typescript-eslint/no-require-imports */

let fonts: Promise<Fonts> | undefined;
function getFonts(): Promise<Fonts> {
  fonts ??= loadAppFonts().catch((e: unknown) => {
    fonts = undefined;
    throw e;
  });
  return fonts;
}

const sheetOf = (set: InstalledSet) => buildPrintSheet(set.manifest, set.contentHash);

/** Each card and field with characters the PDF can't show, as text. */
export async function findUnprintable(set: InstalledSet): Promise<string[]> {
  const { unprintableCharacters } = loadPdf();
  const names = new Map(
    [...set.manifest.characters, ...set.manifest.aces].map((card) => [card.id, card.name]),
  );
  return unprintableCharacters(sheetOf(set), await getFonts()).map(({ card, field, chars }) => {
    const label = fieldLabel(field, card ? 'card' : 'set');
    return `${card ? `${names.get(card)}: ` : ''}${label} has ${chars.join(' ')}`;
  });
}

/** Draws the print sheet of an installed set, the same one `set:pack` writes for it. */
export async function drawInstalledSet(
  sets: SetStorage,
  set: InstalledSet,
  paper: PaperSize,
): Promise<Uint8Array> {
  const { renderPdf, wantedImages } = loadPdf();
  const { parseLogo } = loadStyle();
  const sheet = sheetOf(set);
  const images = await prepareAppImages(wantedImages(sheet), (path) => sets.fileUri(set.dir, path));
  const resources = { fonts: await getFonts(), logo: parseLogo(LOGO_SVG) };
  return renderPdf(sheet, paper, resources, { images, creator: 'Samizdat' });
}
