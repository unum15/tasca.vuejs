import { flushPromises, shallowMount } from '@vue/test-utils';
import EditAssetFueling from '@/components/EditAssetFueling.vue';
import EditAssetMaintenance from '@/components/EditAssetMaintenance.vue';
import EditAssetRepair from '@/components/EditAssetRepair.vue';

// Assets have no usage type of their own: picking an asset or a service must keep the
// usage type already chosen on the form.
const asset = { id: 3, name: 'Truck', asset_type_id: 2 };
const open = async (component, services = []) => {
  const post = vi.fn().mockResolvedValue({ data: { data: { id: 1 } } });
  const lists = { '/assets': [asset], '/asset_services': services, '/asset_fueling/last': null, '/asset_maintenance/last': null };
  const get = vi.fn(async (url) => {
    const path = url.split('?')[0];
    return { data: { data: path in lists ? lists[path] : [] } };
  });
  const wrapper = shallowMount(component, { global: { mocks: { $http: { get, post } } } });
  await flushPromises();
  return { vm: wrapper.vm, post };
};

it.each([
  ['fueling', EditAssetFueling, 'asset_fueling'],
  ['repair', EditAssetRepair, 'asset_repair'],
])('a new %s keeps its usage type when an asset is picked', async (_, component, record) => {
  const { vm } = await open(component);
  vm[record].asset_usage_type_id = 1;
  vm[record].asset_id = 3;
  vm.assetSelected();
  expect(vm[record].asset_usage_type_id).toBe(1);
});

it('a new fueling is saved only once it has a usage type', async () => {
  const { vm, post } = await open(EditAssetFueling);
  vm.asset_fueling.asset_id = 3;
  vm.save();
  expect(post).not.toHaveBeenCalled();
  vm.asset_fueling.asset_usage_type_id = 1;
  vm.save();
  expect(post).toHaveBeenCalledTimes(1);
});

it.each([[null, 1], [2, 2]])("a new maintenance takes the service's usage type (%s), if it has one", async (own, expected) => {
  const { vm } = await open(EditAssetMaintenance, [{ id: 4, asset_id: 3, asset, asset_usage_type_id: own }]);
  vm.asset_maintenance.asset_usage_type_id = 1;
  vm.asset_maintenance.asset_service_id = 4;
  vm.serviceSelected();
  expect(vm.asset_maintenance.asset_usage_type_id).toBe(expected);
});
