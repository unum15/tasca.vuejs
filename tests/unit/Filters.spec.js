import { shallowMount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import Filters from '@/mixins/Filters';

vi.mock('@/store/idb', () => ({
  default: {
    saveFilters: vi.fn().mockResolvedValue(undefined),
    getFilters: vi.fn().mockResolvedValue(undefined),
  },
}));

const TestComponent = {
  mixins: [Filters],
  template: '<div></div>',
  methods: {
    filtersUpdated() {},
  },
};

function mount(filtersObj) {
  const wrapper = shallowMount(TestComponent, {
    global: { plugins: [createPinia()] },
  });
  wrapper.vm.filters = filtersObj;
  return wrapper;
}

describe('filterColumns', () => {
  const items = [
    { name: 'Alice', city: 'Portland', active: true,  count: 5, address: { zip: '97201' } },
    { name: 'Bob',   city: 'Seattle',  active: false, count: 10, address: { zip: '98101' } },
    { name: 'Carol', city: 'Portland', active: true,  count: 3, address: { zip: '97202' } },
  ];

  it('returns all items when all filters are empty', () => {
    const { vm } = mount({ name: '' });
    expect(vm.filterColumns(items)).toHaveLength(3);
  });

  it('filters by string field case-insensitively', () => {
    const { vm } = mount({ name: 'alice' });
    const result = vm.filterColumns(items);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Alice');
  });

  it('filters by partial string match', () => {
    const { vm } = mount({ city: 'port' });
    const result = vm.filterColumns(items);
    expect(result).toHaveLength(2);
  });

  it('filters by nested dot-notation key', () => {
    const { vm } = mount({ 'address.zip': '97201' });
    const result = vm.filterColumns(items);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Alice');
  });

  it('filters by number converted to string', () => {
    const { vm } = mount({ count: '10' });
    const result = vm.filterColumns(items);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Bob');
  });

  it('boolean filter "yes" keeps truthy items', () => {
    const { vm } = mount({ active: 'yes' });
    const result = vm.filterColumns(items);
    expect(result.every(i => i.active)).toBe(true);
    expect(result).toHaveLength(2);
  });

  it('boolean filter "no" keeps falsy items', () => {
    const { vm } = mount({ active: 'no' });
    const result = vm.filterColumns(items);
    expect(result.every(i => !i.active)).toBe(true);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Bob');
  });

  it('boolean filter with non yes/no expression keeps all', () => {
    const { vm } = mount({ active: 'true' });
    const result = vm.filterColumns(items);
    expect(result).toHaveLength(3);
  });

  it('applies multiple filters together', () => {
    const { vm } = mount({ city: 'portland', active: 'yes' });
    const result = vm.filterColumns(items);
    expect(result).toHaveLength(2);
  });

  it('treats missing nested value as empty string match', () => {
    const sparse = [{ name: 'Dave', address: null }, ...items];
    const { vm } = mount({ 'address.zip': '97' });
    const result = vm.filterColumns(sparse);
    expect(result.find(i => i.name === 'Dave')).toBeUndefined();
  });
});
