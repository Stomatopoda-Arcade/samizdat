/**
 * Turns a set's images into ones pdfkit can embed (PNG or JPEG), scaled to about 300 dpi at
 * playing-card size so the PDF stays small. Node only; sharp is a devDependency and is loaded
 * only when a PDF is drawn, so `set:pack --no-print` never touches it.
 */
import { readFileSync } from 'node:fs';
import Module from 'node:module';
import { dirname, join } from 'node:path';

import {
  ART_PIXELS,
  CARD_PIXELS,
  imageKey,
  JPEG_QUALITY,
  type PreparedImage,
  type WantedImage,
} from '../src/print/images';

export { imageKey };

/**
 * Loads sharp on first use, not at the top, so packing with --no-print never needs its native
 * binary. The scripts run under `tsx --conditions=import`, which breaks `require` of JSON files
 * (tsx 4.23), and sharp requires its own package.json. So that file is put in the module cache,
 * parsed, before sharp's CommonJS build is loaded.
 */
function loadSharp(): typeof import('sharp').default {
  const entry = join(dirname(require.resolve('sharp')), 'index.cjs');
  const manifest = join(dirname(entry), '..', 'package.json');
  if (!require.cache[manifest]) {
    const cached = new Module(manifest);
    cached.filename = manifest;
    cached.loaded = true;
    cached.exports = JSON.parse(readFileSync(manifest, 'utf8'));
    require.cache[manifest] = cached;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require(entry);
}

/**
 * Loads each distinct image once: rotated per EXIF, frames resized to exactly the card's
 * pixels, art cropped to 4:3 around its centre and shrunk to the art box's pixels (never
 * enlarged), saved as PNG if it has transparency and JPEG if not.
 * Keyed by `imageKey`.
 */
export async function prepareImages(
  wanted: WantedImage[],
  readImage: (path: string) => Uint8Array,
): Promise<Map<string, PreparedImage>> {
  const sharp = loadSharp();
  const out = new Map<string, PreparedImage>();
  for (const { kind, path } of wanted) {
    const key = imageKey(kind, path);
    if (out.has(key)) continue;
    const input = Buffer.from(readImage(path));
    const { hasAlpha } = await sharp(input).metadata();
    const pipeline = sharp(input)
      .rotate()
      .resize(
        kind === 'frame'
          ? { ...CARD_PIXELS, fit: 'fill' }
          : { ...ART_PIXELS, fit: 'cover', position: 'centre', withoutEnlargement: true },
      );
    const { data, info } = hasAlpha
      ? await pipeline.png().toBuffer({ resolveWithObject: true })
      : await pipeline.flatten({ background: '#ffffff' }).jpeg({ quality: JPEG_QUALITY }).toBuffer({
          resolveWithObject: true,
        });
    out.set(key, {
      data,
      format: hasAlpha ? 'png' : 'jpeg',
      width: info.width,
      height: info.height,
    });
  }
  return out;
}
