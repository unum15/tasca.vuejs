import { flushPromises, mount } from '@vue/test-utils';
import BootstrapVueNext from '@/bootstrapVueNext';
import EditAssetMaintenance from '@/components/EditAssetMaintenance.vue';

const asset = { id: 3, name: 'Truck', asset_type_id: 2, asset_type: { id: 2, name: 'Vehicle' } };
const maintenance = { id: 1, asset_service_id: 4, asset_usage_type_id: 6, asset_service: { id: 4, description: 'Oil change', asset } };
const service = {
  id: 4, asset_id: 3, asset_usage_type_id: 5, description: 'Oil change', asset, quantity: 6, part_number: 'PN-77', usage_interval: 5000,
  time_usage_interval: 3, asset_unit: { name: 'quarts' }, asset_usage_type: { name: 'miles' }, asset_time_unit: { name: 'months' },
};

// Mounts /asset_maintenance/1; `slow` is the request that answers last.
const open = async (services, slow) => {
  const errors = [];
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  const get = vi.fn(async (url) => {
    const path = url.split('?')[0];
    if (path === slow) await gate;
    return { data: { data: { '/asset_maintenance/1': structuredClone(maintenance), '/asset_services': services, '/asset_maintenance/last': null }[path] ?? [] } };
  });
  const wrapper = mount(EditAssetMaintenance, {
    props: { asset_maintenance_id: '1' },
    global: {
      plugins: [BootstrapVueNext],
      stubs: { TopMenu: true, 'el-select': true, 'el-option': true },
      mocks: { $http: { get }, $router: { push: vi.fn() } },
      config: { errorHandler: (e) => errors.push(e.message) },
    },
  });
  await flushPromises();
  release();
  await flushPromises();
  expect(errors).toEqual([]);
  // Opening it keeps the saved usage type (the service's own is 5).
  expect(wrapper.vm.asset_maintenance.asset_usage_type_id).toBe(6);
  expect(get.mock.calls.map(([url]) => url)).toContain('/asset_maintenance/last?asset_service_id=4&includes=asset_usage_type');
  return wrapper.text();
};

it.each(['/asset_services', '/asset_maintenance/1'])('shows the service when %s loads last', async (slow) => {
  const text = await open([service], slow);
  ['Vehicle', 'Truck', 'Oil change', '6 quarts', 'PN-77', '5000 miles', '3 months'].forEach((part) => expect(text).toContain(part));
});

it('opens when the service has no units', async () => {
  const text = await open([{ ...service, asset_unit: null, asset_usage_type: null, asset_time_unit: null }], '/asset_maintenance/1');
  expect(text).toContain('PN-77');
});
