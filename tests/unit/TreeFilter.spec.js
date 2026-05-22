import treeFilter from '@/common/TreeFilter';

function item(id, assignmentIds, children = []) {
  return {
    id,
    labor_assignments: assignmentIds.map(aid => ({ id: aid })),
    children,
  };
}

describe('treeFilter', () => {
  it('returns empty array for empty input', () => {
    expect(treeFilter(10, [])).toEqual([]);
  });

  it('returns matching root items', () => {
    const result = treeFilter(10, [item(1, [10]), item(2, [])]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });

  it('excludes non-matching root items with no children', () => {
    const result = treeFilter(10, [item(1, [99])]);
    expect(result).toHaveLength(0);
  });

  it('promotes matching children when parent does not match', () => {
    const result = treeFilter(10, [item(1, [], [item(2, [10])])]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(2);
  });

  it('does not promote non-matching children', () => {
    const result = treeFilter(10, [item(1, [], [item(2, [99])])]);
    expect(result).toHaveLength(0);
  });

  it('filters children of a matching parent', () => {
    const result = treeFilter(10, [
      item(1, [10], [item(2, [10]), item(3, [])]),
    ]);
    expect(result).toHaveLength(1);
    expect(result[0].children).toHaveLength(1);
    expect(result[0].children[0].id).toBe(2);
  });

  it('deep-clones matched items so originals are unchanged', () => {
    const original = item(1, [10]);
    original.extra = { nested: true };
    const result = treeFilter(10, [original]);
    result[0].extra.nested = false;
    expect(original.extra.nested).toBe(true);
  });

  it('collects matching items from multiple branches', () => {
    const result = treeFilter(10, [
      item(1, [], [item(2, [10])]),
      item(3, [10]),
    ]);
    expect(result).toHaveLength(2);
    const ids = result.map(r => r.id);
    expect(ids).toContain(2);
    expect(ids).toContain(3);
  });
});
