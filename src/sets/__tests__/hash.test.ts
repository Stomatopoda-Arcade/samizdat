import { json, manifest, PNG_BYTES, zipSet } from '@/test/setFixtures';

import { readSetArchive } from '../archive';
import { contentHash } from '../hash';

const withFrame = manifest({ frames: { spades: 'frames/spades.png' } });

describe('content hash', () => {
  it('is a sha256 hex digest', () => {
    expect(contentHash(new Map([['set.json', json(manifest())]]))).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is unchanged by compression level and archive order', () => {
    const files = { 'frames/spades.png': PNG_BYTES };
    const a = readSetArchive(zipSet(withFrame, files, { level: 0 }));
    const b = readSetArchive(zipSet(withFrame, files, { level: 9, reverse: true }));
    expect(a.contentHash).toBe(b.contentHash);
  });

  it('ignores unreferenced files', () => {
    const a = readSetArchive(zipSet(withFrame, { 'frames/spades.png': PNG_BYTES }));
    const b = readSetArchive(
      zipSet(withFrame, { 'frames/spades.png': PNG_BYTES, 'notes.txt': json('hi') }),
    );
    expect(a.contentHash).toBe(b.contentHash);
  });

  it('changes when one character of set.json changes', () => {
    const a = readSetArchive(zipSet(manifest({ name: 'Test Set' })));
    const b = readSetArchive(zipSet(manifest({ name: 'Test Seu' })));
    expect(a.contentHash).not.toBe(b.contentHash);
  });

  it('changes when one byte of a referenced image changes', () => {
    const edited = PNG_BYTES.slice();
    edited[edited.length - 1]! ^= 1;
    const a = readSetArchive(zipSet(withFrame, { 'frames/spades.png': PNG_BYTES }));
    const b = readSetArchive(zipSet(withFrame, { 'frames/spades.png': edited }));
    expect(a.contentHash).not.toBe(b.contentHash);
  });

  it('does not depend on map insertion order', () => {
    const one = new Map([
      ['set.json', json(1)],
      ['a.png', PNG_BYTES],
    ]);
    const two = new Map([...one].reverse());
    expect(contentHash(one)).toBe(contentHash(two));
  });
});
