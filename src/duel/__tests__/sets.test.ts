import { compareSets, setWarnings } from '../sets';

describe('compareSets', () => {
  const theirs = [
    { id: 'same.set', version: '1.0.0', hash: 'aa'.repeat(16) },
    { id: 'changed.set', version: '1.1.0', hash: 'bb'.repeat(16) },
    { id: 'absent.set', version: '3.0.0', hash: 'cc'.repeat(16) },
  ];
  const installed: Record<string, { name: string; version: string; contentHash: string }> = {
    'same.set': { name: 'Same', version: '1.0.0', contentHash: 'aa'.repeat(32) },
    'changed.set': { name: 'Changed', version: '1.0.0', contentHash: 'dd'.repeat(32) },
  };

  it('reports same, different and missing sets', () => {
    const result = compareSets(theirs, (id) => installed[id] ?? null);
    expect(result.map((r) => r.match)).toEqual(['same', 'different', 'missing']);
    expect(result[1].installed).toEqual({ name: 'Changed', version: '1.0.0' });
    expect(result[2].installed).toBeNull();
    expect(setWarnings(result).map((r) => r.set.id)).toEqual(['changed.set', 'absent.set']);
  });

  it('treats same version with different content as different', () => {
    const result = compareSets([theirs[0]], () => ({
      name: 'Same',
      version: '1.0.0',
      contentHash: 'ab'.repeat(32),
    }));
    expect(result[0].match).toBe('different');
  });

  it('has no warnings when every set matches', () => {
    expect(setWarnings(compareSets([theirs[0]], (id) => installed[id] ?? null))).toEqual([]);
  });
});
