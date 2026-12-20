import {
  FRESH_COUNTERS,
  LEADER_MAX,
  STAT_MAX,
  resetCounters,
  stepLeader,
  stepSuit,
} from '../model';

describe('counter model', () => {
  it('starts every suit at 0/1 and the Leader at 20', () => {
    const fresh = resetCounters();
    expect(fresh.leader).toBe(LEADER_MAX);
    expect(Object.values(fresh.suits)).toEqual([
      { attack: 0, defense: 1 },
      { attack: 0, defense: 1 },
      { attack: 0, defense: 1 },
      { attack: 0, defense: 1 },
    ]);
    expect(FRESH_COUNTERS).toEqual(fresh);
  });

  it('steps one suit stat up and down, leaving the others alone', () => {
    let state = stepSuit(resetCounters(), 'hearts', 'attack', 1);
    expect(state.suits.hearts).toEqual({ attack: 1, defense: 1 });
    state = stepSuit(state, 'hearts', 'defense', 1);
    state = stepSuit(state, 'hearts', 'attack', 1);
    expect(state.suits.hearts).toEqual({ attack: 2, defense: 2 });
    state = stepSuit(state, 'hearts', 'attack', -1);
    expect(state.suits.hearts).toEqual({ attack: 1, defense: 2 });
    expect(state.suits.spades).toEqual({ attack: 0, defense: 1 });
    expect(state.suits.diamonds).toEqual({ attack: 0, defense: 1 });
    expect(state.suits.clubs).toEqual({ attack: 0, defense: 1 });
    expect(state.leader).toBe(20);
  });

  it('never takes a suit stat below 0', () => {
    let state = resetCounters();
    state = stepSuit(state, 'diamonds', 'defense', -1);
    state = stepSuit(state, 'diamonds', 'defense', -1);
    expect(state.suits.diamonds).toEqual({ attack: 0, defense: 0 });
    expect(stepSuit(state, 'diamonds', 'attack', -1).suits.diamonds.attack).toBe(0);
  });

  it('never takes a suit stat above 6', () => {
    expect(STAT_MAX).toBe(6);
    let state = resetCounters();
    state = { ...state, suits: { ...state.suits, spades: { attack: 6, defense: 2 } } };
    const capped = stepSuit(state, 'spades', 'attack', 1);
    expect(capped).toBe(state);
    expect(capped.suits.spades).toEqual({ attack: 6, defense: 2 });

    state = { ...state, suits: { ...state.suits, hearts: { attack: 1, defense: 6 } } };
    expect(stepSuit(state, 'hearts', 'defense', 1).suits.hearts).toEqual({ attack: 1, defense: 6 });
  });

  it('steps a suit stat down from 6', () => {
    let state = resetCounters();
    state = { ...state, suits: { ...state.suits, clubs: { attack: 6, defense: 6 } } };
    expect(stepSuit(state, 'clubs', 'attack', -1).suits.clubs).toEqual({ attack: 5, defense: 6 });
  });

  it('keeps the Leader between 0 and 20', () => {
    let state = resetCounters();
    for (let i = 0; i < 3; i++) state = stepLeader(state, -1);
    expect(state.leader).toBe(17);
    expect(stepLeader(resetCounters(), 1).leader).toBe(20);
    state = { ...state, leader: 0 };
    expect(stepLeader(state, -1).leader).toBe(0);
  });

  it('does not mutate the state it is given', () => {
    const fresh = resetCounters();
    stepSuit(fresh, 'clubs', 'attack', 1);
    stepLeader(fresh, -1);
    expect(fresh).toEqual(resetCounters());
  });
});
