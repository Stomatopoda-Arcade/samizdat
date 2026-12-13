import { JPEG_BYTES, PNG_BYTES, WEBP_BYTES } from '@/test/setFixtures';

import { sniffImage } from '../image';

describe('sniffImage', () => {
  it('identifies PNG, JPEG and WebP by content', () => {
    expect(sniffImage(PNG_BYTES)).toBe('png');
    expect(sniffImage(JPEG_BYTES)).toBe('jpeg');
    expect(sniffImage(WEBP_BYTES)).toBe('webp');
  });

  it('rejects a text file whatever it is named', () => {
    expect(sniffImage(new TextEncoder().encode('just text, renamed .png'))).toBeNull();
  });

  it('rejects empty, truncated and other RIFF files', () => {
    expect(sniffImage(new Uint8Array())).toBeNull();
    expect(sniffImage(PNG_BYTES.subarray(0, 4))).toBeNull();
    const wav = WEBP_BYTES.slice();
    wav.set([0x57, 0x41, 0x56, 0x45], 8); // "WAVE"
    expect(sniffImage(wav)).toBeNull();
  });
});
