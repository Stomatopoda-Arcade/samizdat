import { DISPLAY_NAME_MESSAGES, parseDisplayName, validateDisplayName } from '../displayName';

describe('display name rules', () => {
  it('trims leading and trailing whitespace', () => {
    expect(parseDisplayName('  Ada Lovelace \n')).toBe('Ada Lovelace');
  });

  it.each(['', '   ', '\t\n'])('rejects empty or whitespace-only name %j', (input) => {
    expect(validateDisplayName(input)).toEqual({
      ok: false,
      error: DISPLAY_NAME_MESSAGES.required,
    });
  });

  it('accepts exactly 32 characters after trimming', () => {
    const name = 'x'.repeat(32);
    expect(parseDisplayName(`  ${name}  `)).toBe(name);
  });

  it('rejects 33 characters after trimming', () => {
    expect(validateDisplayName('x'.repeat(33))).toEqual({
      ok: false,
      error: DISPLAY_NAME_MESSAGES.tooLong,
    });
  });

  it('counts characters, not UTF-16 units', () => {
    expect(parseDisplayName('🂡'.repeat(32))).toBe('🂡'.repeat(32));
  });

  it('accepts a single character', () => {
    expect(parseDisplayName('A')).toBe('A');
  });
});
