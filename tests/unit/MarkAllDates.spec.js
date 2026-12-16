import { flushPromises, shallowMount } from '@vue/test-utils';
import ViewScheduleOrdersTab from '@/components/ViewScheduleOrdersTab.vue';

// "Mark All Dates" on an order: fills the empty invoiced/billed/closed dates of its
// completed tasks, and closes the order once every task is completed.
const mark = async (tasks) => {
  const patch = vi.fn().mockResolvedValue({});
  const order = { id: 1, close_date: null, tasks };
  const wrapper = shallowMount(ViewScheduleOrdersTab, {
    props: { tab: 'Billing' },
    global: {
      directives: { 'b-tooltip': {}, 'b-popover': {} },
      mocks: { $http: { get: vi.fn().mockResolvedValue({ data: [] }), patch } },
    },
  });
  await flushPromises();
  wrapper.vm.date_order = order;
  wrapper.vm.date_mark = '2026-12-15';
  wrapper.vm.markDates();
  return patch.mock.calls;
};
const empty = { invoiced_date: null, billed_date: null, closed_date: null };

vi.mock('@/store/idb');
vi.mock('@/mixins/Filters.js', () => ({
  default: { methods: { filtersInit() {}, filterColumns: (rows) => rows }, data: () => ({ filters: {} }) },
}));

it('saves the dates it fills in on each task, then closes the order', async () => {
  expect(await mark([
    { id: 10, completion_date: '2026-12-01', ...empty },
    { id: 11, completion_date: '2026-12-01', ...empty, billed_date: '2026-12-03' },
    { id: 12, completion_date: '2026-12-01', invoiced_date: '2026-12-02', billed_date: '2026-12-02', closed_date: '2026-12-02' },
  ])).toEqual([
    ['/task/10', { invoiced_date: '2026-12-15', billed_date: '2026-12-15', closed_date: '2026-12-15' }],
    ['/task/11', { invoiced_date: '2026-12-15', closed_date: '2026-12-15' }],
    ['/order/1', { close_date: '2026-12-15' }],
  ]);
});

it('leaves uncompleted tasks and their order open', async () => {
  expect(await mark([
    { id: 10, completion_date: '2026-12-01', ...empty },
    { id: 11, completion_date: null, ...empty },
  ])).toEqual([
    ['/task/10', { invoiced_date: '2026-12-15', billed_date: '2026-12-15', closed_date: '2026-12-15' }],
  ]);
});
