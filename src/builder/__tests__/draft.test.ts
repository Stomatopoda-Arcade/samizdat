import { characterSchema, LIMITS, setOrUniverseId, SUITS } from '@/sets/schema';
import { validateManifest } from '@/sets/validate';
import { readyContent } from '@/test/draftFixtures';
import { loadedSet } from '@/test/setDb';
import { ace, character } from '@/test/setFixtures';

import { checkDraft, toProblem } from '../check';
import {
  addCard,
  changeSuit,
  contentFromSet,
  findCard,
  isSuitFull,
  newContent,
  newUniverse,
  removeCard,
  toManifest,
  updateAce,
  updateCard,
  updateCharacter,
  type DraftContent,
} from '../draft';
import { newCardId, newNamedId } from '../ids';

const empty = () => newContent('Core', newUniverse('Noir'), 'Ada');
const texts = (content: DraftContent) => checkDraft(content).map((p) => p.text);

describe('ids', () => {
  it.each(['Core', 'Ночь', '  ---  ', 'É'.repeat(200), 'a'.repeat(200), '🌊'])(
    'makes a valid set id from %s',
    (name) => {
      const id = newNamedId('set', name);
      expect(setOrUniverseId.safeParse(id).success).toBe(true);
      expect(id.length).toBeLessThanOrEqual(LIMITS.idLength);
    },
  );

  it('differs each time, even for the same name', () => {
    expect(newNamedId('set', 'Core')).not.toBe(newNamedId('set', 'Core'));
    expect(newNamedId('universe', 'Noir')).toMatch(/^noir-[a-z0-9]{6}$/);
  });

  it('makes valid card ids', () => {
    expect(characterSchema.shape.id.safeParse(newCardId('character')).success).toBe(true);
    expect(newCardId('ace')).not.toBe(newCardId('ace'));
  });
});

describe('editing', () => {
  it('starts a Character at 0/1 with nothing filled in, and an Ace in the Main phase', () => {
    const a = addCard(empty(), 'character', 'hearts');
    expect(findCard(a.content, a.cardId)).toMatchObject({
      suit: 'hearts',
      baseAttack: 0,
      baseDefense: 1,
      name: '',
      leader: { name: '', text: '' },
    });
    const b = addCard(a.content, 'ace', 'clubs');
    expect(findCard(b.content, b.cardId)).toMatchObject({ timing: 'Your Main Phase.' });
  });

  it('limits each suit to 8 of each type, for adding and moving', () => {
    let content = empty();
    for (let i = 0; i < 8; i++) content = addCard(content, 'character', 'spades').content;
    expect(isSuitFull(content, 'character', 'spades')).toBe(true);
    expect(() => addCard(content, 'character', 'spades')).toThrow('full');
    expect(() => addCard(content, 'ace', 'spades')).not.toThrow();
    const other = addCard(content, 'character', 'hearts');
    expect(() => changeSuit(other.content, other.cardId, 'spades')).toThrow('full');
    const moved = changeSuit(other.content, other.cardId, 'clubs');
    expect(findCard(moved, other.cardId)?.suit).toBe('clubs');
  });

  it('edits and removes only the chosen card, keeping its id', () => {
    const content = readyContent();
    const [first, second] = content.characters;
    const renamed = updateCard(content, first!.id, { name: 'Renamed' });
    expect(findCard(renamed, first!.id)?.name).toBe('Renamed');
    expect(renamed.characters[1]).toEqual(second);
    expect(findCard(removeCard(content, first!.id), first!.id)).toBeNull();
  });
});

describe('toManifest', () => {
  it('makes a valid manifest, leaving out empty optional fields and default stats', () => {
    const manifest = toManifest(readyContent(), '1.0.0');
    expect(validateManifest(manifest).ok).toBe(true);
    for (const key of ['description', 'license', 'frames'])
      expect(manifest).not.toHaveProperty(key);
    for (const key of ['baseAttack', 'baseDefense', 'tags', 'flavor', 'image']) {
      expect(manifest.characters[0]).not.toHaveProperty(key);
    }
    expect(manifest.aces[0]!.effect).toEqual({ text: 'Draw a card.' });
  });

  it('keeps everything in an installed set', () => {
    const set = loadedSet({
      description: 'About.',
      authors: ['Grace'],
      license: 'CC0-1.0',
      frames: { clubs: 'frames/c.png' },
      characters: SUITS.map((s) => ({
        ...character(s),
        baseAttack: 2,
        baseDefense: 3,
        tags: ['x'],
        flavor: 'Hm.\nYes.',
        image: 'art/a.png',
      })),
      aces: SUITS.map((s) => ({ ...ace(s), timing: 'During combat.' })),
    });
    const result = validateManifest(toManifest(contentFromSet(set), set.manifest.version));
    expect(result).toEqual({ ok: true, manifest: set.manifest });
  });
});

describe('checkDraft', () => {
  it('finds nothing wrong with a finished draft', () => {
    expect(checkDraft(readyContent())).toEqual([]);
  });

  it('names the card and field of missing text, and where to fix it', () => {
    const content = readyContent();
    const card = content.characters[0]!;
    const edited = updateCharacter(content, card.id, {
      name: 'Night Courier',
      abilities: { ...card.abilities, tier2: { name: 'Two', text: ' ' } },
    });
    expect(checkDraft(edited)).toEqual([
      expect.objectContaining({
        text: 'Night Courier: Tier 2 text is missing',
        place: { screen: 'card', cardId: card.id },
        field: 'abilities.tier2.text',
      }),
    ]);
  });

  it('describes a card that has no name yet', () => {
    const content = readyContent();
    const edited = updateAce(content, content.aces[1]!.id, { name: '' });
    expect(texts(edited)).toEqual(['Unnamed Hearts Ace: Name is missing']);
  });

  it('reports empty and unbalanced sets with the counts', () => {
    expect(texts(empty())).toEqual([
      'Characters: a set needs Characters in every suit, but has none',
      'Aces: a set needs Aces in every suit, but has none',
    ]);
    const content = readyContent();
    expect(texts(removeCard(content, content.aces[0]!.id))).toEqual([
      expect.stringMatching(/^Aces: .*spades 0, hearts 1, diamonds 1, clubs 1/),
    ]);
  });

  it('reports suits over the limit, which only copied sets can have', () => {
    const characters = SUITS.flatMap((s) =>
      Array.from({ length: 9 }, (_, i) => character(s, i + 1)),
    );
    const content = contentFromSet(loadedSet({ characters }));
    expect(content.characters).toHaveLength(36);
    expect(texts(content)).toHaveLength(4);
    expect(texts(content)[0]).toContain('Spades has 9');
  });

  it('has a label for every field a manifest can have', () => {
    const paths = [
      'id',
      'version',
      'name',
      'description',
      'authors',
      'authors[1]',
      'license',
      'universe.id',
      'universe.name',
      'universe.description',
      'characters',
      'aces',
      ...SUITS.map((s) => `frames.${s}`),
      ...['id', 'name', 'suit', 'tags', 'tags[0]', 'flavor', 'image'].flatMap((f) => [
        `characters[0].${f}`,
        `aces[0].${f}`,
      ]),
      ...['tier1', 'tier2', 'tier3'].flatMap((t) => [
        `characters[0].abilities.${t}.name`,
        `characters[0].abilities.${t}.text`,
      ]),
      'characters[0].baseAttack',
      'characters[0].baseDefense',
      'characters[0].leader.name',
      'characters[0].leader.text',
      'aces[0].effect.name',
      'aces[0].effect.text',
      'aces[0].timing',
    ];
    for (const path of paths) {
      const problem = toProblem(readyContent(), { path, message: 'is wrong' });
      expect(problem.label).toMatch(/^[A-Z]/);
      expect(problem.text).not.toMatch(/[[\]]|\w\.\w/);
    }
  });
});
