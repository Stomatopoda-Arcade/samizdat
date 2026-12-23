/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';

import sharp from 'sharp';

import { prepareImages } from '../../../scripts/print-images';
import { prepareAppImages } from '../appImages';
import { artFit, hasAlpha, imageKey } from '../images';
import { LOGO_SVG } from '../logo';

const mockFiles = new Map<string, Uint8Array>();
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    async bytes() {
      const bytes = mockFiles.get(this.uri);
      if (!bytes) throw new Error('missing');
      return bytes;
    }
    delete() {
      mockFiles.delete(this.uri);
    }
  },
}));

// Stands in for the native module, doing each step with sharp.
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { PNG: 'png', JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: (uri: string) => {
      const mockSharp = jest.requireActual('sharp');
      let pixels = Promise.resolve(Buffer.from(mockFiles.get(uri)!));
      const step = (run: (image: import('sharp').Sharp) => import('sharp').Sharp) => {
        pixels = pixels.then((b) => run(mockSharp(b)).png().toBuffer());
        return context;
      };
      const context = {
        resize: (size: object) => step((i) => i.resize({ ...size, fit: 'fill' })),
        crop: (c: { originX: number; originY: number; width: number; height: number }) =>
          step((i) =>
            i.extract({ left: c.originX, top: c.originY, width: c.width, height: c.height }),
          ),
        renderAsync: async () => {
          const { width, height } = await mockSharp(await pixels).metadata();
          return {
            width,
            height,
            saveAsync: async ({ format }: { format: 'png' | 'jpeg' }) => {
              mockFiles.set(
                'out',
                await mockSharp(await pixels)
                  .toFormat(format)
                  .toBuffer(),
              );
              return { uri: 'out', width, height };
            },
          };
        },
      };
      return context;
    },
  },
}));

const solid = (width: number, height: number, alpha = false) =>
  sharp({
    create: {
      width,
      height,
      channels: alpha ? 4 : 3,
      background: { r: 200, g: 50, b: 30, alpha: alpha ? 0.5 : 1 },
    },
  });

it('finds transparency as sharp does', async () => {
  const images = await Promise.all(
    [false, true].flatMap((alpha) => [
      solid(40, 30, alpha).png().toBuffer(),
      solid(40, 30, alpha).png({ palette: true }).toBuffer(),
      solid(40, 30, alpha).webp().toBuffer(),
      solid(40, 30, alpha).webp({ lossless: true }).toBuffer(),
      solid(40, 30, alpha).jpeg().toBuffer(),
    ]),
  );
  for (const image of images) {
    const { hasAlpha: expected } = await sharp(image).metadata();
    expect(hasAlpha(new Uint8Array(image))).toBe(expected);
  }
});

it.each([
  [1200, 900, false],
  [1200, 675, true],
  [500, 700, false],
  [661, 2000, false],
  [300, 200, true],
  [1199, 487, false],
])('converts %i × %i images to the sizes and formats set:pack uses', async (w, h, alpha) => {
  const file = new Uint8Array(await solid(w, h, alpha).webp().toBuffer());
  mockFiles.set('file:///a.webp', file);
  const wanted = [
    { kind: 'art', path: 'a.webp' },
    { kind: 'frame', path: 'a.webp' },
  ] as const;
  const expected = await prepareImages([...wanted], () => file);
  const actual = await prepareAppImages([...wanted], (path) => `file:///${path}`);
  for (const { kind, path } of wanted) {
    const key = imageKey(kind, path);
    const [a, e] = [actual.get(key)!, expected.get(key)!];
    expect([a.width, a.height, a.format]).toEqual([e.width, e.height, e.format]);
    const meta = await sharp(a.data).metadata();
    expect([meta.width, meta.height, meta.hasAlpha]).toEqual([e.width, e.height, alpha]);
  }
  expect(mockFiles.has('out')).toBe(false);
});

it('crops art evenly from both sides', () => {
  expect(artFit(2000, 495).crop).toEqual({ originX: 670, originY: 0, width: 660, height: 495 });
});

it('names an image that cannot be read', async () => {
  await expect(
    prepareAppImages([{ kind: 'art', path: 'art/x.png' }], () => 'file:///none'),
  ).rejects.toThrow(/art\/x\.png/);
});

it('has the logo from assets/logo/icon.svg', () => {
  expect(LOGO_SVG).toBe(readFileSync('assets/logo/icon.svg', 'utf8').trim());
});
