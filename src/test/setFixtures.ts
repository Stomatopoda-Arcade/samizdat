import { zipSync, type Zippable } from 'fflate';

import { SUITS, type SetManifestInput, type Suit } from '@/sets/schema';

/** The smallest bytes that sniff as each image type. */
export const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
export const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
export const WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 4, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38,
]);

const ability = (name: string) => ({ name, text: `${name} does something.` });

export function character(suit: Suit, n = 1) {
  return {
    id: `${suit}-character-${n}`,
    name: `${suit} Character ${n}`,
    suit,
    abilities: { tier1: ability('First'), tier2: ability('Second'), tier3: ability('Third') },
    leader: ability('Lead'),
  };
}

export function ace(suit: Suit) {
  return {
    id: `${suit}-ace`,
    name: `${suit} Ace`,
    suit,
    effect: { text: 'Draw a card.' },
  };
}

/** A minimal valid manifest: one Character and one Ace per suit, no images. */
export function manifest(overrides: Partial<SetManifestInput> = {}): SetManifestInput {
  return {
    format: 'samizdat-set',
    formatVersion: 1,
    id: 'test.set',
    version: '1.0.0',
    name: 'Test Set',
    universe: { id: 'test', name: 'Test Universe' },
    characters: SUITS.map((s) => character(s)),
    aces: SUITS.map((s) => ace(s)),
    ...overrides,
  };
}

const encoder = new TextEncoder();

export function json(value: unknown): Uint8Array {
  return encoder.encode(JSON.stringify(value, null, 2));
}

/** Zips `set.json` (from a manifest object or raw bytes) plus extra files. */
export function zipSet(
  manifestValue: unknown,
  files: Record<string, Uint8Array> = {},
  options: { level?: 0 | 1 | 6 | 9; reverse?: boolean } = {},
): Uint8Array {
  const all: [string, Uint8Array][] = [
    ['set.json', manifestValue instanceof Uint8Array ? manifestValue : json(manifestValue)],
    ...Object.entries(files),
  ];
  if (options.reverse) all.reverse();
  const zippable: Zippable = {};
  for (const [name, data] of all) zippable[name] = [data, { level: options.level ?? 6 }];
  return zipSync(zippable, { mtime: new Date(1980, 0, 2) });
}

/** Overwrites the declared uncompressed size of every entry named `name`, local and central. */
export function lieAboutSize(zip: Uint8Array, name: string, size: number): Uint8Array {
  const out = zip.slice();
  const dv = new DataView(out.buffer);
  const nameBytes = encoder.encode(name);
  const matches = (at: number) => nameBytes.every((b, i) => out[at + i] === b);
  for (let p = 0; p + 46 < out.length; p++) {
    const sig = dv.getUint32(p, true);
    if (sig === 0x04034b50 && dv.getUint16(p + 26, true) === nameBytes.length && matches(p + 30)) {
      dv.setUint32(p + 22, size, true);
    }
    if (sig === 0x02014b50 && dv.getUint16(p + 28, true) === nameBytes.length && matches(p + 46)) {
      dv.setUint32(p + 24, size, true);
    }
  }
  return out;
}
