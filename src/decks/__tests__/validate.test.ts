import { SUITS, type CardKind, type Suit } from '@/sets/schema';

import { ACE_SLOT, CHARACTER_SLOT, emptySlots, SLOT_IDS, type DeckSlots } from '../slots';
import { evaluateDeck } from '../validate';

interface Fake {
  universe: string;
  card: { kind: CardKind; suit: Suit };
}

/** A library of one Character and one Ace per suit in each of two universes. */
const LIBRARY = new Map<string, Fake>();
for (const universe of ['press', 'radio']) {
  for (const suit of SUITS) {
    LIBRARY.set(`${universe}.core/${suit}-character`, {
      universe,
      card: { kind: 'character', suit },
    });
    LIBRARY.set(`${universe}.core/${suit}-character-2`, {
      universe,
      card: { kind: 'character', suit },
    });
    LIBRARY.set(`${universe}.core/${suit}-ace`, { universe, card: { kind: 'ace', suit } });
  }
}
const resolve = (ref: string) => LIBRARY.get(ref) ?? null;

function completeDeck(universe = 'press'): DeckSlots {
  const slots = emptySlots();
  slots.leader = `${universe}.core/spades-character-2`;
  for (const suit of SUITS) {
    slots[CHARACTER_SLOT[suit]] = `${universe}.core/${suit}-character`;
    slots[ACE_SLOT[suit]] = `${universe}.core/${suit}-ace`;
  }
  return slots;
}

describe('evaluateDeck', () => {
  it('accepts a complete deck', () => {
    const result = evaluateDeck(completeDeck(), resolve);
    expect(result.complete).toBe(true);
    for (const id of SLOT_IDS) {
      expect(result.slots[id]).toEqual({
        slot: id,
        ref: completeDeck()[id],
        status: 'ok',
        resolved: LIBRARY.get(completeDeck()[id]!),
      });
    }
  });

  it('marks empty slots, and an empty deck is incomplete', () => {
    const result = evaluateDeck(emptySlots(), resolve);
    expect(result.complete).toBe(false);
    expect(SLOT_IDS.every((id) => result.slots[id].status === 'empty')).toBe(true);

    const slots = { ...completeDeck(), aceClubs: null };
    const partial = evaluateDeck(slots, resolve);
    expect(partial.complete).toBe(false);
    expect(partial.slots.aceClubs).toMatchObject({ status: 'empty', ref: null, resolved: null });
    expect(partial.slots.aceSpades.status).toBe('ok');
  });

  it('marks a card that is not installed as missing, keeping its reference', () => {
    const slots = { ...completeDeck(), leader: 'gone.set/old-leader' };
    const result = evaluateDeck(slots, resolve);
    expect(result.complete).toBe(false);
    expect(result.slots.leader).toEqual({
      slot: 'leader',
      ref: 'gone.set/old-leader',
      status: 'missing',
      resolved: null,
    });
  });

  it('marks a card of the wrong kind', () => {
    const slots = {
      ...completeDeck(),
      hearts: 'press.core/hearts-ace',
      aceHearts: 'press.core/hearts-character',
    };
    const result = evaluateDeck(slots, resolve);
    expect(result.slots.hearts.status).toBe('wrong-kind');
    expect(result.slots.aceHearts.status).toBe('wrong-kind');
    expect(result.complete).toBe(false);
  });

  it('marks an Ace as the Leader as the wrong kind', () => {
    const slots = { ...completeDeck(), leader: 'radio.core/clubs-ace' };
    expect(evaluateDeck(slots, resolve).slots.leader.status).toBe('wrong-kind');
  });

  it('marks a card of the wrong suit in a suit slot', () => {
    const slots = {
      ...completeDeck(),
      hearts: 'press.core/clubs-character-2',
      aceDiamonds: 'radio.core/spades-ace',
    };
    const result = evaluateDeck(slots, resolve);
    expect(result.slots.hearts.status).toBe('wrong-suit');
    expect(result.slots.aceDiamonds.status).toBe('wrong-suit');
    expect(result.complete).toBe(false);
  });

  it('accepts a Leader from any suit', () => {
    for (const suit of SUITS) {
      const slots = { ...completeDeck(), leader: `radio.core/${suit}-character-2` };
      const result = evaluateDeck(slots, resolve);
      expect(result.slots.leader.status).toBe('ok');
      expect(result.complete).toBe(true);
    }
  });

  it('marks a Leader that is also a suit Character as duplicate, in both slots', () => {
    const slots = { ...completeDeck(), leader: 'press.core/hearts-character' };
    const result = evaluateDeck(slots, resolve);
    expect(result.slots.leader.status).toBe('duplicate');
    expect(result.slots.hearts.status).toBe('duplicate');
    expect(result.slots.spades.status).toBe('ok');
    expect(result.complete).toBe(false);
  });

  it('accepts a complete deck mixing universes', () => {
    const slots = {
      ...completeDeck('press'),
      leader: 'radio.core/diamonds-character-2',
      hearts: 'radio.core/hearts-character',
      aceClubs: 'radio.core/clubs-ace',
    };
    const result = evaluateDeck(slots, resolve);
    expect(result.complete).toBe(true);
    const universes = new Set(SLOT_IDS.map((id) => result.slots[id].resolved?.universe));
    expect(universes).toEqual(new Set(['press', 'radio']));
  });
});
