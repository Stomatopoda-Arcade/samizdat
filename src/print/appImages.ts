import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import {
  artFit,
  CARD_PIXELS,
  hasAlpha,
  imageKey,
  JPEG_QUALITY,
  type PreparedImage,
  type WantedImage,
} from './images';

/** Converts one image as `scripts/print-images.ts` does for `set:pack`. */
async function prepare({ kind }: WantedImage, uri: string): Promise<PreparedImage> {
  const alpha = hasAlpha(await new File(uri).bytes());
  const context = ImageManipulator.manipulate(uri);
  if (kind === 'frame') {
    context.resize(CARD_PIXELS);
  } else {
    const { width, height } = await context.renderAsync();
    const { resize, crop } = artFit(width, height);
    context.resize(resize).crop(crop);
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync(
    alpha ? { format: SaveFormat.PNG } : { format: SaveFormat.JPEG, compress: JPEG_QUALITY / 100 },
  );
  const file = new File(saved.uri);
  try {
    const data = await file.bytes();
    return { data, format: alpha ? 'png' : 'jpeg', width: saved.width, height: saved.height };
  } finally {
    if (file.exists) file.delete();
  }
}

/** Converts images one at a time, so a large set doesn't fill the phone's memory. */
export async function prepareAppImages(
  wanted: WantedImage[],
  uriOf: (path: string) => string,
): Promise<Map<string, PreparedImage>> {
  const out = new Map<string, PreparedImage>();
  for (const image of wanted) {
    try {
      out.set(imageKey(image.kind, image.path), await prepare(image, uriOf(image.path)));
    } catch {
      throw new Error(`The image ${image.path} couldn't be read. Import the set again to fix it.`);
    }
  }
  return out;
}
