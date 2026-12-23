/**
 * The print sheet's PDF (src/print/pdf.ts) for `npm run set:pack`, with fonts and logo read from
 * disk and images converted by sharp.
 */
import {
  renderPdf as renderSharedPdf,
  unprintableCharacters as findUnprintable,
  wantedImages,
} from '../src/print/pdf';
import type { PrintSheet } from '../src/sets/printSheet';

import { prepareImages } from './print-images';
import { nodeResources, type PaperSize, type Trace } from './print-style';

export { ART_RATIO, CARD, PREVIEW } from '../src/print/pdf';
export { PAPER_SIZES, type PaperSize } from './print-style';

export interface RenderOptions {
  /** Reads an image from the set by its path in `set.json`. Needed when the set has images. */
  readImage?: (path: string) => Uint8Array;
  /** Records what was drawn, for tests. */
  trace?: Trace;
}

export async function renderPdf(
  sheet: PrintSheet,
  paper: PaperSize = 'a4',
  { readImage, trace }: RenderOptions = {},
): Promise<Buffer> {
  const wanted = wantedImages(sheet);
  if (wanted.length > 0 && !readImage) throw new Error('This set has images: pass readImage.');
  const images = wanted.length > 0 ? await prepareImages(wanted, readImage!) : undefined;
  const options = { images, creator: 'Samizdat set:pack', trace };
  return Buffer.from(await renderSharedPdf(sheet, paper, nodeResources(), options));
}

export const unprintableCharacters = (sheet: PrintSheet) =>
  findUnprintable(sheet, nodeResources().fonts);
