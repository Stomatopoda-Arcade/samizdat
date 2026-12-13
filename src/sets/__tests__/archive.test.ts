import { zipSync } from 'fflate';

import { json, lieAboutSize, manifest, PNG_BYTES, zipSet } from '@/test/setFixtures';

import { ARCHIVE_LIMITS, readSetArchive, UnsafeArchiveError } from '../archive';
import { NotASetError, SetValidationError, UnsupportedSetFormatError } from '../validate';

function issuesOf(zip: Uint8Array) {
  try {
    readSetArchive(zip);
  } catch (error) {
    if (error instanceof SetValidationError) return error.issues;
    throw error;
  }
  throw new Error('expected validation to fail');
}

describe('readSetArchive', () => {
  it('reads a minimal set with only set.json', () => {
    const set = readSetArchive(zipSet(manifest()));
    expect(set.manifest.id).toBe('test.set');
    expect([...set.files.keys()]).toEqual(['set.json']);
  });

  it('keeps only set.json and referenced files', () => {
    const set = readSetArchive(
      zipSet(manifest({ frames: { hearts: 'f/h.png' } }), {
        'f/h.png': PNG_BYTES,
        'extra/readme.txt': json('x'),
      }),
    );
    expect([...set.files.keys()].sort()).toEqual(['f/h.png', 'set.json']);
    expect(set.files.get('f/h.png')).toEqual(PNG_BYTES);
  });

  it('rejects a zip with no set.json at its root', () => {
    const zip = zipSync({ 'folder/set.json': json(manifest()) });
    expect(() => readSetArchive(zip)).toThrow(NotASetError);
  });

  it('rejects something that is not a zip at all', () => {
    expect(() => readSetArchive(json('hello'))).toThrow(NotASetError);
  });

  it('rejects invalid JSON as not a set', () => {
    expect(() => readSetArchive(zipSet(new TextEncoder().encode('{ nope')))).toThrow(
      /not valid JSON/,
    );
  });

  it('rejects a newer format version', () => {
    expect(() => readSetArchive(zipSet(manifest({ formatVersion: 3 as 1 })))).toThrow(
      UnsupportedSetFormatError,
    );
  });

  it('names the card and path of a missing image', () => {
    const characters = manifest().characters.map((c, i) =>
      i === 2 ? { ...c, image: 'art/missing.png' } : c,
    );
    expect(issuesOf(zipSet(manifest({ characters })))).toEqual([
      {
        path: 'characters[2].image',
        card: 'diamonds-character-1',
        message: 'the image "art/missing.png" is not in the archive',
      },
    ]);
  });

  it('rejects a text file disguised as a .png, naming the file', () => {
    const zip = zipSet(manifest({ frames: { clubs: 'clubs.png' } }), {
      'clubs.png': json('not an image'),
    });
    expect(issuesOf(zip)).toEqual([
      { path: 'frames.clubs', message: 'the file "clubs.png" is not a PNG, JPEG or WebP image' },
    ]);
  });

  it('reports schema, cross-field and image errors together', () => {
    const aces = manifest().aces.map((a, i) => (i === 0 ? { ...a, id: 'hearts-character-1' } : a));
    const zip = zipSet(manifest({ name: '', aces, frames: { spades: 'nope.png' } }));
    expect(issuesOf(zip).map((i) => i.path)).toEqual(['name', 'aces[0].id', 'frames.spades']);
  });

  it('rejects an image declared larger than 5 MiB', () => {
    const big = new Uint8Array(ARCHIVE_LIMITS.imageBytes + 1);
    big.set(PNG_BYTES);
    const issues = issuesOf(
      zipSet(manifest({ frames: { spades: 'big.png' } }), { 'big.png': big }),
    );
    expect(issues[0]!.message).toMatch(/larger than 5 MiB/);
  });

  describe('archive safety', () => {
    it('rejects a path traversal entry', () => {
      const zip = zipSet(manifest(), { '../../evil.png': PNG_BYTES });
      expect(() => readSetArchive(zip)).toThrow(UnsafeArchiveError);
      expect(() => readSetArchive(zip)).toThrow(/\.\./);
    });

    it.each(['/etc/evil.png', 'C:/evil.png', 'a\\..\\evil.png'])('rejects the entry %s', (name) => {
      expect(() => readSetArchive(zipSet(manifest(), { [name]: PNG_BYTES }))).toThrow(
        UnsafeArchiveError,
      );
    });

    it('rejects a symlink entry', () => {
      const zip = zipSync({
        'set.json': json(manifest()),
        'link.png': [new TextEncoder().encode('/etc/passwd'), { os: 3, attrs: 0o120777 << 16 }],
      });
      expect(() => readSetArchive(zip)).toThrow(/is a link/);
    });

    it('rejects more than 500 entries', () => {
      const files: Record<string, Uint8Array> = {};
      for (let i = 0; i < ARCHIVE_LIMITS.entries; i++) files[`f${i}.txt`] = new Uint8Array(1);
      expect(() => readSetArchive(zipSet(manifest(), files))).toThrow(/501 entries/);
    });

    it('accepts exactly 500 entries', () => {
      const files: Record<string, Uint8Array> = {};
      for (let i = 0; i < ARCHIVE_LIMITS.entries - 1; i++) files[`f${i}.txt`] = new Uint8Array(1);
      expect(readSetArchive(zipSet(manifest(), files)).manifest.id).toBe('test.set');
    });

    it('rejects an archive declaring more than 100 MiB in total, before inflating', () => {
      let zip = zipSet(manifest(), { 'a.bin': new Uint8Array(10), 'b.bin': new Uint8Array(10) });
      zip = lieAboutSize(zip, 'a.bin', 60 * 1024 * 1024);
      zip = lieAboutSize(zip, 'b.bin', 60 * 1024 * 1024);
      expect(() => readSetArchive(zip)).toThrow(/more than 100 MiB/);
    });

    it('stops inflating a bomb whose declared size lies', () => {
      const bomb = new Uint8Array(20 * 1024 * 1024);
      bomb.set(PNG_BYTES);
      const zip = lieAboutSize(
        zipSet(manifest({ frames: { spades: 'bomb.png' } }), { 'bomb.png': bomb }, { level: 9 }),
        'bomb.png',
        1024,
      );
      expect(zip.length).toBeLessThan(100 * 1024);
      expect(() => readSetArchive(zip)).toThrow(/larger than it declares/);
    });

    it('rejects an archive over 50 MiB', () => {
      const huge = new Uint8Array(ARCHIVE_LIMITS.archiveBytes + 1);
      expect(() => readSetArchive(huge)).toThrow(/larger than 50 MiB/);
    });

    it('rejects a set.json whose declared size lies', () => {
      const zip = lieAboutSize(zipSet(manifest()), 'set.json', 10);
      expect(() => readSetArchive(zip)).toThrow(UnsafeArchiveError);
    });
  });
});
