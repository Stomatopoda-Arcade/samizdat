import { emptySlots, inferDeckSet, type DeckSlots } from '../slots';

function slotsWith(values: Partial<DeckSlots>): DeckSlots {
  return { ...emptySlots(), ...values };
}

describe('inferDeckSet', () => {
  it('picks the set used by the most slots', () => {
    const slots = slotsWith({
      leader: 'demo.extra/a',
      spades: 'demo.core/b',
      hearts: 'demo.core/c',
      aceClubs: 'demo.core/d',
      clubs: 'demo.extra/e',
    });
    expect(inferDeckSet(slots)).toBe('demo.core');
  });

  it('breaks a tie in favor of the earliest slot, so the Leader wins', () => {
    const slots = slotsWith({ spades: 'demo.core/b', leader: 'demo.extra/a' });
    expect(inferDeckSet(slots)).toBe('demo.extra');
  });

  it('breaks a tie without a Leader by slot order', () => {
    const slots = slotsWith({ aceSpades: 'demo.extra/a', hearts: 'demo.core/b' });
    expect(inferDeckSet(slots)).toBe('demo.core');
  });

  it('uses the only card when there is one', () => {
    expect(inferDeckSet(slotsWith({ aceHearts: 'demo.core/ace-h' }))).toBe('demo.core');
  });

  it('is null for an empty deck', () => {
    expect(inferDeckSet(emptySlots())).toBeNull();
  });
});
