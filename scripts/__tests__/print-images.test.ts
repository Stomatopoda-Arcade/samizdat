/**
 * @jest-environment node
 */
import sharp from 'sharp';

import { imageKey, prepareImages } from '../print-images';

const solid = (width: number, height: number, alpha = false) =>
  sharp({
    create: {
      width,
      height,
      channels: alpha ? 4 : 3,
      background: alpha ? { r: 200, g: 50, b: 30, alpha: 0.5 } : { r: 200, g: 50, b: 30 },
    },
  });

const reader = (files: Record<string, Buffer>) => (path: string) => {
  const file = files[path];
  if (!file) throw new Error(`missing ${path}`);
  return new Uint8Array(file);
};

describe('prepareImages', () => {
  it('decodes WebP art into an image pdfkit can embed', async () => {
    const webp = await solid(500, 700).webp().toBuffer();
    const images = await prepareImages(
      [{ kind: 'art', path: 'a.webp' }],
      reader({ 'a.webp': webp }),
    );
    const image = images.get(imageKey('art', 'a.webp'))!;
    expect(image.format).toBe('jpeg');
    expect(image.data.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
    // Too small to need shrinking, so only cropped towards 4:3; pdfkit crops the rest.
    expect([image.width, image.height]).toEqual([500, 495]);
  });

  it('keeps a transparent PNG frame as a PNG with alpha, stretched to the card', async () => {
    const png = await solid(400, 400, true).png().toBuffer();
    const images = await prepareImages(
      [{ kind: 'frame', path: 'f.png' }],
      reader({ 'f.png': png }),
    );
    const image = images.get(imageKey('frame', 'f.png'))!;
    expect(image.format).toBe('png');
    const meta = await sharp(image.data).metadata();
    expect(meta.hasAlpha).toBe(true);
    expect([meta.width, meta.height]).toEqual([750, 1050]);
  });

  it('crops art to the 4:3 art box at about 300 dpi', async () => {
    const big = await solid(3000, 4200).jpeg().toBuffer();
    const square = await solid(2000, 2000).png().toBuffer();
    const images = await prepareImages(
      [
        { kind: 'art', path: 'big.jpg' },
        { kind: 'art', path: 'square.png' },
      ],
      reader({ 'big.jpg': big, 'square.png': square }),
    );
    const scaled = images.get(imageKey('art', 'big.jpg'))!;
    expect([scaled.width, scaled.height]).toEqual([660, 495]);
    const sq = images.get(imageKey('art', 'square.png'))!;
    expect([sq.width, sq.height]).toEqual([660, 495]);
  });

  it('reads each image once however often it is used', async () => {
    const png = await solid(10, 10).png().toBuffer();
    const read = jest.fn(reader({ 'x.png': png }));
    await prepareImages(
      [
        { kind: 'art', path: 'x.png' },
        { kind: 'art', path: 'x.png' },
      ],
      read,
    );
    expect(read).toHaveBeenCalledTimes(1);
  });
});
