/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { readSetArchive } from '../archive';
import { DEMO_SET_ID } from '../demo';
import { packSet } from '../pack';
import { SUITS } from '../schema';

const ROOT = join(__dirname, '..', '..', '..');

function folderReader(folder: string) {
  return (path: string) => {
    const file = join(folder, ...path.split('/'));
    return existsSync(file) ? new Uint8Array(readFileSync(file)) : null;
  };
}

function packDemo() {
  const result = packSet(folderReader(join(ROOT, 'sets', 'demo')));
  if (!result.ok) throw new Error(JSON.stringify(result.issues, null, 2));
  return result;
}

describe('demo set', () => {
  it('passes validation with 2 Characters and 1 Ace per suit and mixed base stats', () => {
    const { manifest } = readSetArchive(packDemo().zip);
    expect(manifest.id).toBe(DEMO_SET_ID);
    for (const suit of SUITS) {
      expect(manifest.characters.filter((c) => c.suit === suit)).toHaveLength(2);
      expect(manifest.aces.filter((a) => a.suit === suit)).toHaveLength(1);
      expect(manifest.frames?.[suit]).toBeDefined();
    }
    // No Character starts at 0 Defense, which the rules would defeat on summoning.
    expect(manifest.characters.every((c) => c.baseDefense >= 1)).toBe(true);
    // Characters start at the default 0/1; base stats are a rare exception.
    const raw = JSON.parse(readFileSync(join(ROOT, 'sets/demo/set.json'), 'utf8'));
    const withStats = raw.characters.filter((c: object) => 'baseAttack' in c || 'baseDefense' in c);
    expect(withStats.length).toBeGreaterThan(0);
    expect(withStats.length).toBeLessThan(raw.characters.length / 2);
  });

  it('packs to byte-identical zips with the hash the app computes', () => {
    const a = packDemo();
    const b = packDemo();
    expect(Buffer.from(a.zip).equals(Buffer.from(b.zip))).toBe(true);
    expect(a.contentHash).toBe(readSetArchive(a.zip).contentHash);
    expect(a.manifest).toEqual(readSetArchive(a.zip).manifest);
    expect(a.files).toEqual([
      'frames/clubs.png',
      'frames/diamonds.png',
      'frames/hearts.png',
      'frames/spades.png',
      'set.json',
    ]);
  });

  it('is bundled up to date: run `npm run set:demo` after editing sets/demo', () => {
    const bundled = new Uint8Array(readFileSync(join(ROOT, 'assets/sets/demo.zip')));
    expect(Buffer.from(bundled).equals(Buffer.from(packDemo().zip))).toBe(true);
  });
});

describe('packSet', () => {
  it('reports every problem, including missing and disguised images', () => {
    const files: Record<string, Uint8Array> = {
      'set.json': new TextEncoder().encode(
        JSON.stringify({
          ...JSON.parse(readFileSync(join(ROOT, 'sets/demo/set.json'), 'utf8')),
          name: '',
          frames: { spades: 'a.png', hearts: 'b.png' },
        }),
      ),
      'a.png': new TextEncoder().encode('text'),
    };
    const result = packSet((path) => files[path] ?? null);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((i) => i.path)).toEqual(['name', 'frames.spades', 'frames.hearts']);
  });

  it('reports a missing set.json', () => {
    expect(packSet(() => null)).toEqual({
      ok: false,
      issues: [{ path: 'set.json', message: 'is missing' }],
    });
  });
});
