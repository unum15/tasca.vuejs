import treeNormalizer from '@/common/TreeNormalizer';

describe('treeNormalizer', () => {
  it('maps id and name to id and label', () => {
    const result = treeNormalizer({ id: 1, name: 'Root', children: [] });
    expect(result.id).toBe(1);
    expect(result.label).toBe('Root');
  });

  it('returns children when non-empty', () => {
    const child = { id: 2, name: 'Child', children: [] };
    const result = treeNormalizer({ id: 1, name: 'Root', children: [child] });
    expect(result.children).toEqual([child]);
  });

  it('returns undefined for children when array is empty', () => {
    const result = treeNormalizer({ id: 1, name: 'Root', children: [] });
    expect(result.children).toBeUndefined();
  });

  it('returns undefined for children when property is absent', () => {
    const result = treeNormalizer({ id: 1, name: 'Root' });
    expect(result.children).toBeUndefined();
  });

  it('does not copy extra properties', () => {
    const result = treeNormalizer({ id: 1, name: 'Root', children: [], extra: 'data' });
    expect(result.extra).toBeUndefined();
  });
});
