import { shallowMount } from '@vue/test-utils';
import { linkedIds } from '@/common/LinkedIds';
import EditContact from '@/components/EditContact.vue';
import EditProperty from '@/components/EditProperty.vue';
import ViewTasks from '@/components/ViewTasks.vue';

describe('linkedIds', () => {
  it('takes ids from objects and keeps ids', () => {
    expect(linkedIds([{ id: 12 }, 15])).toEqual([12, 15]);
  });

  it('gives the same list when run again on its own result', () => {
    expect(linkedIds(linkedIds([{ id: 12 }, { id: 15 }]))).toEqual([12, 15]);
  });

  it('leaves out records without an id', () => {
    expect(linkedIds([null, undefined, '', { id: null }, {}, { id: 3 }])).toEqual([3]);
    expect(linkedIds(undefined)).toEqual([]);
  });
});

// Adding a contact or property rebuilds all the tabs: each form is created again on the
// record it already changed. It then sent blank ids, and the API deleted the links.
describe('forms opened twice on the same record keep its links', () => {
  const mount = (component, props) => {
    const patch = vi.fn().mockResolvedValue({ data: {} });
    const wrapper = shallowMount(component, { props, global: { mocks: { $http: { patch, get: vi.fn().mockResolvedValue({ data: [] }) } } } });
    return { wrapper, patch };
  };
  const lists = { activity_levels: [], settings: {} };

  it('EditContact', () => {
    const contact = { id: 1, name: 'Ann', properties: [{ id: 12 }, { id: 15 }], roles: [{ id: 2 }] };
    const props = { ...lists, contact, contact_methods: [], properties: [{ id: 12 }, { id: 15 }, { id: null }], roles: [], crews: [] };
    mount(EditContact, props);
    const { wrapper, patch } = mount(EditContact, props);
    wrapper.vm.save();
    expect(patch.mock.calls[0][1].properties).toEqual([12, 15]);
    expect(wrapper.vm.selected_roles).toEqual([2]);
    expect(wrapper.vm.saved_properties.map(p => p.id)).toEqual([12, 15]);
  });

  it('EditProperty', () => {
    const property = { id: 1, name: 'Home', activity_level_id: 1, property_type_id: 1, contacts: [{ id: 4 }], property_units: [] };
    const props = { ...lists, property, property_types: [], contacts: [{ id: 4 }, { id: null }] };
    mount(EditProperty, props);
    const { wrapper, patch } = mount(EditProperty, props);
    wrapper.vm.save();
    expect(patch.mock.calls[0][1].contacts).toEqual([4]);
    expect(wrapper.vm.saved_contacts.map(c => c.id)).toEqual([4]);
  });

  it('ViewTasks saves a task without its contacts', () => {
    const { wrapper, patch } = mount(ViewTasks, {});
    wrapper.vm.save({ id: 9, name: 'Mow', contacts: [{ id: 4, name: 'Ann' }] });
    expect(patch).toHaveBeenCalledWith('/task/9', { id: 9, name: 'Mow' });
  });
});
