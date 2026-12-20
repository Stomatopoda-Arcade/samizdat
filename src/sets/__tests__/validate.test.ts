import { ace, character, manifest } from '@/test/setFixtures';

import { parseCardRef } from '../schema';
import {
  NotASetError,
  UnsupportedSetFormatError,
  validateManifest,
  type SetIssue,
} from '../validate';

function issuesOf(raw: unknown): SetIssue[] {
  const result = validateManifest(raw);
  if (result.ok) throw new Error('expected validation to fail');
  return result.issues;
}

function expectIssue(raw: unknown, path: string, message?: RegExp, card?: string) {
  const issues = issuesOf(raw);
  const match = issues.find((i) => i.path === path);
  expect(match).toBeDefined();
  if (message) expect(match!.message).toMatch(message);
  if (card) expect(match!.card).toBe(card);
}

describe('set schema', () => {
  it('accepts a minimal valid manifest and applies stat defaults', () => {
    const result = validateManifest(manifest());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.manifest.characters[0]).toMatchObject({ baseAttack: 0, baseDefense: 1 });
  });

  it('accepts explicit base stats and keeps them', () => {
    const chars = manifest().characters.map((c) => ({ ...c, baseAttack: 3, baseDefense: 2 }));
    const result = validateManifest(manifest({ characters: chars }));
    expect(result.ok && result.manifest.characters[0]).toMatchObject({
      baseAttack: 3,
      baseDefense: 2,
    });
  });

  it('accepts base stats at the cap of 6', () => {
    const chars = manifest().characters.map((c) => ({ ...c, baseAttack: 6, baseDefense: 6 }));
    const result = validateManifest(manifest({ characters: chars }));
    expect(result.ok && result.manifest.characters[0]).toMatchObject({
      baseAttack: 6,
      baseDefense: 6,
    });
  });

  it('accepts every optional field', () => {
    const result = validateManifest(
      manifest({
        description: 'A set.\nTwo lines.',
        authors: ['Ada'],
        license: 'CC-BY-SA-4.0',
        universe: { id: 'test', name: 'Test', description: 'About' },
        frames: { spades: 'frames/spades.png' },
        characters: manifest().characters.map((c) => ({
          ...c,
          tags: ['press'],
          flavor: 'Ink.',
          image: 'art/x.webp',
        })),
        aces: manifest().aces.map((a) => ({
          ...a,
          effect: { name: 'Run', text: 'Go.' },
          timing: 'Any time.',
          tags: [],
          flavor: 'f',
          image: 'art/a.png',
        })),
      }),
    );
    expect(result).toMatchObject({ ok: true });
  });

  it('rejects a file that is not a set', () => {
    expect(() => validateManifest({ hello: 'world' })).toThrow(NotASetError);
    expect(() => validateManifest([])).toThrow(NotASetError);
  });

  it('rejects a newer format version with a message to update the app', () => {
    expect(() => validateManifest(manifest({ formatVersion: 2 as 1 }))).toThrow(
      UnsupportedSetFormatError,
    );
    expect(() => validateManifest(manifest({ formatVersion: 2 as 1 }))).toThrow(/Update the app/);
  });

  it.each([
    ['uppercase', 'Test.Set'],
    ['spaces', 'test set'],
    ['too long', 'a'.repeat(65)],
    ['empty', ''],
  ])('rejects a set id with %s, naming the field', (_, id) => {
    expectIssue(manifest({ id }), 'id');
  });

  it('accepts a 64-character set id', () => {
    expect(validateManifest(manifest({ id: 'a'.repeat(64) })).ok).toBe(true);
  });

  it.each([
    ['version', { version: '1.0' }],
    ['name', { name: '' }],
    ['name', { name: '   ' }],
    ['name', { name: 'x'.repeat(49) }],
    ['name', { name: 'two\nlines' }],
    ['universe.id', { universe: { id: 'Bad Id', name: 'U' } }],
    ['universe.name', { universe: { id: 'u' } as never }],
    ['frames.spades', { frames: { spades: '../evil.png' } }],
    ['frames.hearts', { frames: { hearts: '/abs.png' } }],
    ['frames.clubs', { frames: { clubs: 'set.json' } }],
    ['authors[0]', { authors: [''] }],
    ['license', { license: 'x'.repeat(65) }],
  ])('rejects an invalid %s', (path, overrides) => {
    expectIssue(manifest(overrides as never), path);
  });

  it('rejects unknown keys, naming each', () => {
    const issues = issuesOf({
      ...manifest(),
      colour: 'red',
      universe: { id: 'u', name: 'U', x: 1 },
    });
    expect(issues).toEqual(
      expect.arrayContaining([
        { path: 'colour', message: 'is not a known field' },
        { path: 'universe.x', message: 'is not a known field' },
      ]),
    );
  });

  describe('Characters', () => {
    const withCharacter = (patch: Record<string, unknown>, remove?: string) => {
      const chars = manifest().characters.map((c) => ({ ...c })) as Record<string, unknown>[];
      Object.assign(chars[1]!, patch);
      if (remove) delete chars[1]![remove];
      return manifest({ characters: chars as never });
    };
    const card = character('hearts').id;

    it.each(['tier1', 'tier2', 'tier3'])('names the card and a missing %s ability', (tier) => {
      const abilities = { ...character('hearts').abilities } as Record<string, unknown>;
      delete abilities[tier];
      expectIssue(
        withCharacter({ abilities }),
        `characters[1].abilities.${tier}`,
        /required/,
        card,
      );
    });

    it('rejects a base Defense of 0, which the rules would defeat on summoning', () => {
      expectIssue(
        withCharacter({ baseDefense: 0 }),
        'characters[1].baseDefense',
        /must be at least 1/,
        card,
      );
    });

    it.each([['baseAttack'], ['baseDefense']])('rejects a %s of 7, above the cap', (field) => {
      expectIssue(
        withCharacter({ [field]: 7 }),
        `characters[1].${field}`,
        /must be at most 6/,
        card,
      );
    });

    it('names the card and a missing leader ability', () => {
      expectIssue(withCharacter({}, 'leader'), 'characters[1].leader', /required/, card);
    });

    it.each([
      ['id', { id: 'Has Caps' }],
      ['id', { id: 'x'.repeat(33) }],
      ['id', { id: 'dots.not.allowed' }],
      ['suit', { suit: 'stars' }],
      ['baseAttack', { baseAttack: 7 }],
      ['baseAttack', { baseAttack: -1 }],
      ['baseDefense', { baseDefense: 1.5 }],
      ['baseDefense', { baseDefense: '2' }],
      ['tags', { tags: Array.from({ length: 9 }, (_, i) => `t${i}`) }],
      ['tags[0]', { tags: ['x'.repeat(25)] }],
      ['flavor', { flavor: 'x'.repeat(301) }],
      ['flavor', { flavor: 'bell \u0007' }],
      ['name', { name: 'tab\there' }],
      ['image', { image: 'art/../x.png' }],
    ])('rejects an invalid %s', (field, patch) => {
      expectIssue(withCharacter(patch), `characters[1].${field}`);
    });

    it('rejects overlong ability text, naming the card and field', () => {
      const abilities = {
        ...character('hearts').abilities,
        tier2: { name: 'Long', text: 'x'.repeat(601) },
      };
      expectIssue(
        withCharacter({ abilities }),
        'characters[1].abilities.tier2.text',
        /at most 600/,
        card,
      );
    });

    it('allows line breaks and markup characters in ability text', () => {
      const abilities = {
        ...character('hearts').abilities,
        tier1: { name: 'Bold', text: '**bold**\n<b>bold</b>\tdone' },
      };
      expect(validateManifest(withCharacter({ abilities })).ok).toBe(true);
    });
  });

  describe('Aces', () => {
    const withAce = (patch: Record<string, unknown>, remove?: string) => {
      const aces = manifest().aces.map((a) => ({ ...a })) as Record<string, unknown>[];
      Object.assign(aces[2]!, patch);
      if (remove) delete aces[2]![remove];
      return manifest({ aces: aces as never });
    };

    it('requires an effect with text', () => {
      expectIssue(withAce({}, 'effect'), 'aces[2].effect', /required/, ace('diamonds').id);
      expectIssue(withAce({ effect: { name: 'No text' } }), 'aces[2].effect.text', /required/);
    });

    it.each([
      ['timing', { timing: 'x'.repeat(601) }],
      ['timing', { timing: '' }],
      ['effect.text', { effect: { text: 'x'.repeat(601) } }],
    ])('rejects an invalid %s', (field, patch) => {
      expectIssue(withAce(patch), `aces[2].${field}`);
    });
  });
});

describe('cross-field rules', () => {
  it('rejects an Ace sharing an id with a Character, naming the id', () => {
    const aces = manifest().aces.map((a, i) => (i === 0 ? { ...a, id: 'clubs-character-1' } : a));
    expectIssue(manifest({ aces }), 'aces[0].id', /clubs-character-1/, 'clubs-character-1');
  });

  it('accepts a balanced set with 2 Characters and 1 Ace per suit', () => {
    const characters = ['spades', 'hearts', 'diamonds', 'clubs'].flatMap((s) => [
      character(s as never, 1),
      character(s as never, 2),
    ]);
    expect(validateManifest(manifest({ characters })).ok).toBe(true);
  });

  it('rejects unbalanced Characters, showing per-suit counts', () => {
    const characters = [
      ...[1, 2, 3].map((n) => character('spades', n)),
      ...(['hearts', 'diamonds', 'clubs'] as const).flatMap((s) => [
        character(s, 1),
        character(s, 2),
      ]),
    ];
    expectIssue(manifest({ characters }), 'characters', /spades 3, hearts 2, diamonds 2, clubs 2/);
  });

  it('rejects unbalanced Aces, showing per-suit counts', () => {
    expectIssue(
      manifest({ aces: [ace('spades'), ace('hearts')] }),
      'aces',
      /spades 1, hearts 1, diamonds 0, clubs 0/,
    );
  });

  it('requires at least one Character and one Ace', () => {
    const issues = issuesOf(manifest({ characters: [], aces: [] }));
    expect(issues.map((i) => i.path)).toEqual(['characters', 'aces']);
  });
});

describe('collecting errors', () => {
  it('reports every distinct error in one pass', () => {
    const characters = manifest().characters.map((c, i) =>
      i === 0 ? { ...c, name: 'x'.repeat(60) } : c,
    );
    const aces = manifest().aces.map((a, i) => (i === 1 ? { ...a, id: 'spades-character-1' } : a));
    const issues = issuesOf(manifest({ id: 'BAD', characters, aces }));
    expect(issues.map((i) => i.path)).toEqual(['id', 'characters[0].name', 'aces[1].id']);
  });
});

describe('card references', () => {
  it('parses setId/cardId', () => {
    expect(parseCardRef('demo.press/typesetter')).toEqual({
      setId: 'demo.press',
      cardId: 'typesetter',
    });
    expect(parseCardRef('demo/a/b')).toBeNull();
    expect(parseCardRef('Demo/a')).toBeNull();
  });
});
