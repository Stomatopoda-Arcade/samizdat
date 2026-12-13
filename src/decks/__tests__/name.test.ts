import { checkDeckName, DECK_NAME_MAX_LENGTH, duplicateDeckName, newDeckName } from '../name';

describe('checkDeckName', () => {
  it('trims and accepts 1 to 40 characters', () => {
    expect(checkDeckName('  Night Shift ')).toEqual({ ok: true, name: 'Night Shift' });
    expect(checkDeckName('x')).toEqual({ ok: true, name: 'x' });
    expect(checkDeckName('x'.repeat(40))).toEqual({ ok: true, name: 'x'.repeat(40) });
  });

  it('refuses empty and blank names', () => {
    expect(checkDeckName('')).toEqual({ ok: false, error: 'A deck name is required.' });
    expect(checkDeckName(' \n\t ')).toMatchObject({ ok: false });
  });

  it('refuses names over 40 characters after trimming', () => {
    expect(checkDeckName('x'.repeat(41))).toEqual({
      ok: false,
      error: 'Deck names can be at most 40 characters.',
    });
    expect(checkDeckName(`  ${'x'.repeat(40)}  `)).toMatchObject({ ok: true });
  });

  it('counts characters, not UTF-16 units', () => {
    expect(checkDeckName('♠'.repeat(40))).toMatchObject({ ok: true });
    expect(checkDeckName('🂡'.repeat(40))).toMatchObject({ ok: true });
    expect(checkDeckName('🂡'.repeat(41))).toMatchObject({ ok: false });
  });
});

describe('duplicateDeckName', () => {
  it('appends (copy)', () => {
    expect(duplicateDeckName('Press', ['Press'])).toBe('Press (copy)');
  });

  it('increments when the copy name is taken, ignoring case', () => {
    expect(duplicateDeckName('Press', ['Press', 'Press (copy)'])).toBe('Press (copy 2)');
    expect(duplicateDeckName('Press', ['Press', 'press (COPY)', 'Press (copy 2)'])).toBe(
      'Press (copy 3)',
    );
  });

  it('shortens long names so the copy name is still valid', () => {
    const long = 'x'.repeat(DECK_NAME_MAX_LENGTH);
    const copy = duplicateDeckName(long, [long]);
    expect(copy).toBe(`${'x'.repeat(33)} (copy)`);
    expect(checkDeckName(copy)).toMatchObject({ ok: true });

    const second = duplicateDeckName(long, [long, copy]);
    expect(second).toBe(`${'x'.repeat(31)} (copy 2)`);
    expect(Array.from(second)).toHaveLength(DECK_NAME_MAX_LENGTH);
  });

  it('does not leave a trailing space when shortening', () => {
    const name = `${'x'.repeat(32)} yyyyyyy`;
    expect(duplicateDeckName(name, [name])).toBe(`${'x'.repeat(32)} (copy)`);
  });
});

describe('newDeckName', () => {
  it('numbers new decks when the name is taken', () => {
    expect(newDeckName([])).toBe('New deck');
    expect(newDeckName(['new deck', 'New deck 2'])).toBe('New deck 3');
  });
});
