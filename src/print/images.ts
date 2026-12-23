/** 2.5 × 3.5 in at 300 dpi, for frames. */
export const CARD_PIXELS = { width: 750, height: 1050 } as const;
/** The cut-out's 4:3 art box, 156 × 117 pt, at about 300 dpi. */
export const ART_PIXELS = { width: 660, height: 495 } as const;
/** The JPEG quality of images without transparency, in percent. */
export const JPEG_QUALITY = 88;

/** Frames are stretched over the whole card, as the app does; art is cropped to its box. */
export type ImageKind = 'frame' | 'art';

export interface WantedImage {
  kind: ImageKind;
  path: string;
}

/** An image pdfkit can embed. */
export interface PreparedImage {
  data: Uint8Array;
  format: 'png' | 'jpeg';
  width: number;
  height: number;
}

export const imageKey = (kind: ImageKind, path: string) => `${kind}:${path}`;

/**
 * How to fit art to its box: shrink it to cover the box, never enlarging it, then crop what
 * sticks out evenly from both sides. Gives the same sizes as sharp does in `set:pack`.
 */
export function artFit(width: number, height: number) {
  const scale = Math.min(1, Math.max(ART_PIXELS.width / width, ART_PIXELS.height / height));
  const resize = { width: Math.round(width * scale), height: Math.round(height * scale) };
  const crop = {
    width: Math.min(ART_PIXELS.width, resize.width),
    height: Math.min(ART_PIXELS.height, resize.height),
  };
  return {
    resize,
    crop: {
      originX: Math.floor((resize.width - crop.width) / 2),
      originY: Math.floor((resize.height - crop.height) / 2),
      ...crop,
    },
  };
}

const ascii = (bytes: Uint8Array, at: number) => String.fromCharCode(...bytes.slice(at, at + 4));

/** Whether a PNG or WebP has an alpha channel. JPEG never does. */
export function hasAlpha(bytes: Uint8Array): boolean {
  if (ascii(bytes, 1).startsWith('PNG')) {
    const colorType = bytes[25]!;
    if (colorType === 4 || colorType === 6) return true;
    // Other PNGs can name transparent colours in a tRNS chunk, before the pixels.
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let at = 8; at + 8 <= bytes.length; at += 12 + view.getUint32(at)) {
      const type = ascii(bytes, at + 4);
      if (type === 'tRNS') return true;
      if (type === 'IDAT') return false;
    }
    return false;
  }
  if (ascii(bytes, 0) === 'RIFF' && ascii(bytes, 8) === 'WEBP') {
    const type = ascii(bytes, 12);
    if (type === 'VP8X') return (bytes[20]! & 0x10) !== 0;
    if (type === 'VP8L') return (bytes[24]! & 0x10) !== 0;
  }
  return false;
}
