import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import BootstrapVueNext from '@/bootstrapVueNext';

// The <b-table> wrapper (src/bootstrapVueNext.js) keeps BootstrapVue's API on
// bootstrap-vue-next's BTable.

const flush = async () => {
  for (let i = 0; i < 4; i += 1) {
    await nextTick(); // eslint-disable-line no-await-in-loop
    await new Promise((resolve) => setTimeout(resolve, 0)); // eslint-disable-line no-await-in-loop
  }
};
const mountTable = (template, data, methods = {}) => mount({
  compatConfig: { MODE: 3 },
  template,
  data,
  methods,
}, { global: { plugins: [BootstrapVueNext] }, attachTo: document.body });
const cells = (wrapper, column) => wrapper.findAll('tbody tr:not(.d-none)')
  .map((row) => row.findAll('td')[column])
  .filter(Boolean)
  .map((cell) => cell.text());

describe('b-table', () => {
  it('formats with methods by name and (value, key, item), reads paths', async () => {
    const wrapper = mountTable(`<b-table :items="items" :fields="fields">
        <template v-slot:cell(missing)="data">[{{ data.value }}]</template>
      </b-table>`, () => ({
      items: [{ id: 1, order: { properties: [{ name: 'Shop' }] } }],
      fields: [
        { key: 'id', formatter: 'twice' },
        { key: 'order.properties[0].name', formatter: (value, key, item) => `${value}/${key}/${item.id}` },
        'missing',
      ],
    }), { twice: (value) => value * 2 });
    await flush();
    const row = wrapper.find('tbody tr').findAll('td').map((cell) => cell.text());
    expect(row).toEqual(['2', 'Shop/order.properties[0].name/1', '[]']);
    wrapper.unmount();
  });

  it('sorts by sort-by/sort-desc, emits them, uses sort-compare with fallback', async () => {
    const wrapper = mountTable(`<b-table :items="items" :fields="fields" v-model:sort-by="sortBy"
        v-model:sort-desc="sortDesc" :sort-compare="compare" />`, () => ({
      items: [{ n: 2, s: 'b' }, { n: 10, s: 'a' }, { n: 1, s: 'c' }],
      fields: [{ key: 'n', sortable: true }, { key: 's', sortable: true }],
      sortBy: 'n',
      sortDesc: false,
    }), {
      // Only orders "s"; null for "n" means the default (numeric) order.
      compare: (a, b, key) => (key === 's' ? a.s.localeCompare(b.s) : null),
    });
    await flush();
    expect(cells(wrapper, 0)).toEqual(['1', '2', '10']);
    wrapper.vm.sortDesc = true;
    await flush();
    expect(cells(wrapper, 0)).toEqual(['10', '2', '1']);
    await wrapper.findAll('thead th')[1].trigger('click');
    await flush();
    expect(wrapper.vm.sortBy).toBe('s');
    expect(cells(wrapper, 1)).toEqual(['a', 'b', 'c']);
    await wrapper.findAll('thead th')[1].trigger('click');
    await flush();
    expect(wrapper.vm.sortDesc).toBe(true); // asc -> desc, never unsorted
    expect(cells(wrapper, 1)).toEqual(['c', 'b', 'a']);
    wrapper.unmount();
  });

  it('calls an items function as a provider, again on refresh()', async () => {
    const calls = [];
    const wrapper = mountTable(`<b-table ref="table" :items="provide" :fields="['name']"
        :current-page="2" :per-page="5" />`, () => ({}), {
      provide(ctx) {
        calls.push([ctx.currentPage, ctx.perPage]);
        return Promise.resolve([{ name: 'p' }]);
      },
    });
    await flush();
    expect(cells(wrapper, 0)).toEqual(['p']);
    wrapper.vm.$refs.table.refresh();
    await flush();
    expect(calls).toEqual([[2, 5], [2, 5]]);
    wrapper.unmount();
  });

  it('filters by text (falsy: none) or a filter-function with an object, emits filtered', async () => {
    const filtered = [];
    const wrapper = mountTable(`<div>
        <b-table class="text" :items="items" :fields="['name']" :filter="text"
          @filtered="(items, length) => filtered.push(length)" />
        <b-table class="fn" :items="items" :fields="['name']" :filter="{ min: 2 }"
          :filter-function="(item, filter) => item.n >= filter.min" />
      </div>`, () => ({
      items: [{ name: 'apple', n: 1 }, { name: 'pear', n: 2 }, { name: 'plum', n: 3 }],
      text: '',
      filtered,
    }));
    await flush();
    expect(wrapper.findAll('.text tbody tr')).toHaveLength(3);
    expect(wrapper.findAll('.fn tbody tr').map((row) => row.text())).toEqual(['pear', 'plum']);
    wrapper.vm.text = 'P';
    await flush();
    expect(wrapper.findAll('.text tbody tr').map((row) => row.text())).toEqual(['apple', 'pear', 'plum']);
    wrapper.vm.text = 'pl';
    await flush();
    expect(wrapper.findAll('.text tbody tr').map((row) => row.text())).toEqual(['apple', 'plum']);
    expect(filtered[filtered.length - 1]).toBe(2);
    wrapper.unmount();
  });

  it('emits row-clicked(item, index), row-selected(items); selectRow()', async () => {
    const wrapper = mountTable(`<b-table ref="table" selectable select-mode="single"
        selected-variant="success" :items="items" :fields="['name']"
        @row-clicked="(item, index) => clicked.push([item.name, index])"
        @row-selected="(items) => selected.push(items.map((item) => item.name))" />`, () => ({
      items: [{ name: 'a' }, { name: 'b' }],
      clicked: [],
      selected: [],
    }));
    await flush();
    await wrapper.findAll('tbody tr')[1].trigger('click');
    await flush();
    expect(wrapper.vm.clicked).toEqual([['b', 1]]);
    expect(wrapper.vm.selected[wrapper.vm.selected.length - 1]).toEqual(['b']);
    wrapper.vm.$refs.table.selectRow(0);
    await flush();
    expect(wrapper.vm.selected[wrapper.vm.selected.length - 1]).toEqual(['a']);
    expect(wrapper.findAll('tbody tr')[0].classes()).toContain('table-success');
    wrapper.unmount();
  });

  it('shows row details by toggleDetails and _showDetails, with a primary key', async () => {
    const wrapper = mountTable(`<b-table :items="items" :fields="['name', 'actions']" primary-key="id">
        <template v-slot:cell(actions)="row">
          <button @click.stop="row.toggleDetails">{{ row.detailsShowing ? 'hide' : 'show' }}</button>
        </template>
        <template v-slot:row-details="row"><span class="details">{{ row.item.name }}</span></template>
      </b-table>`, () => ({ items: [{ id: 7, name: 'a' }, { id: 8, name: 'b' }] }));
    await flush();
    await wrapper.findAll('tbody button')[1].trigger('click');
    await flush();
    expect(wrapper.findAll('.details').map((d) => d.text())).toEqual(['b']);
    expect(wrapper.vm.items[1]._showDetails).toBe(true);
    wrapper.vm.items[0]._showDetails = true;
    await flush();
    expect(wrapper.findAll('.details').map((d) => d.text())).toEqual(['a', 'b']);
    wrapper.unmount();
  });
});
