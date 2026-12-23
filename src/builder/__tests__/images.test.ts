import { JPEG_BYTES, WEBP_BYTES } from '@/test/setFixtures';

import { chooseImage } from '../images';
import { releaseFileName } from '../share';

const mockFiles = new Map<string, Uint8Array>();
jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///cache/' } },
  File: class {
    uri: string;
    constructor(path: string) {
      this.uri = path;
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    async bytes() {
      return mockFiles.get(this.uri)!;
    }
    delete() {
      mockFiles.delete(this.uri);
    }
  },
}));

const mockPhotos = jest.fn();
const mockDocuments = jest.fn();
jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: (o: unknown) => mockPhotos(o),
}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: (o: unknown) => mockDocuments(o) }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));

const mockSource = { width: 4000, height: 3000, output: new Uint8Array(), honoursMax: true };
const mockManipulate = jest.fn();
const mockResize = jest.fn();
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { WEBP: 'webp' },
  ImageManipulator: {
    manipulate: (source: unknown, options?: { maxWidth: number; maxHeight: number }) => {
      mockManipulate(source, options);
      let { width, height } = mockSource;
      const fit = (max: number) => {
        const scale = Math.min(1, max / Math.max(width, height));
        [width, height] = [Math.round(width * scale), Math.round(height * scale)];
      };
      if (options && mockSource.honoursMax) fit(options.maxWidth);
      const context = {
        resize: (size: { width: number | null; height: number | null }) => {
          mockResize(size);
          fit((size.width ?? size.height)!);
          return context;
        },
        renderAsync: async () => {
          if (source === 'file:///cache/broken') throw new Error('not an image');
          return {
            width,
            height,
            saveAsync: async () => {
              mockFiles.set('file:///cache/out', mockSource.output);
              return { uri: 'file:///cache/out' };
            },
          };
        },
      };
      return context;
    },
  },
}));

const picked = (uri: string) => {
  mockFiles.set(uri, JPEG_BYTES);
  return { canceled: false, assets: [{ uri }] };
};

beforeEach(() => {
  jest.clearAllMocks();
  mockFiles.clear();
  Object.assign(mockSource, { width: 4000, height: 3000, output: WEBP_BYTES, honoursMax: true });
});

it.each([
  ['art', 1200],
  ['frame', 1050],
] as const)('re-encodes %s within %i pixels and deletes the temporary files', async (kind, max) => {
  mockPhotos.mockResolvedValue(picked('file:///cache/photo.heic'));
  expect(await chooseImage('photos', kind)).toEqual({ bytes: WEBP_BYTES, extension: 'webp' });
  expect(mockManipulate).toHaveBeenCalledWith('file:///cache/photo.heic', {
    maxWidth: max,
    maxHeight: max,
  });
  expect(mockFiles.size).toBe(0);
  // Editing and EXIF are never asked for.
  expect(mockPhotos).toHaveBeenCalledWith({ mediaTypes: ['images'], quality: 1 });
});

it('resizes by the longest side when decoding left the image too large', async () => {
  Object.assign(mockSource, { width: 3000, height: 4000, honoursMax: false });
  mockPhotos.mockResolvedValue(picked('file:///cache/tall.jpg'));
  await chooseImage('photos', 'art');
  expect(mockResize).toHaveBeenCalledWith({ width: null, height: 1200 });
});

it('never deletes a file outside the cache', async () => {
  mockDocuments.mockResolvedValue(picked('file:///documents/frame.png'));
  await chooseImage('files', 'frame');
  expect([...mockFiles.keys()]).toEqual(['file:///documents/frame.png']);
});

it('returns null when cancelled', async () => {
  mockPhotos.mockResolvedValue({ canceled: true, assets: null });
  mockDocuments.mockResolvedValue({ canceled: true, assets: null });
  expect(await chooseImage('photos', 'art')).toBeNull();
  expect(await chooseImage('files', 'art')).toBeNull();
});

it('explains files that are not images, or are still too large', async () => {
  mockDocuments.mockResolvedValue(picked('file:///cache/broken'));
  await expect(chooseImage('files', 'art')).rejects.toThrow("couldn't be read as an image");
  expect(mockFiles.size).toBe(0);
  mockSource.output = new Uint8Array(5 * 1024 * 1024 + 1);
  mockSource.output.set(WEBP_BYTES);
  mockDocuments.mockResolvedValue(picked('file:///cache/big'));
  await expect(chooseImage('files', 'art')).rejects.toThrow('5 MiB');
});

it('names release files after the set and version', () => {
  expect(releaseFileName('Harbour Nights', '1.0.0', 'zip')).toBe('Harbour-Nights-1.0.0.zip');
  expect(releaseFileName('Ночь', '1.0.0', 'pdf')).toBe('Ночь-1.0.0.pdf');
  expect(releaseFileName('../a/b:c', '1.0.0', 'zip')).toBe('-a-b-c-1.0.0.zip');
  expect(releaseFileName('???', '1.0.0', 'zip')).toBe('set-1.0.0.zip');
});
