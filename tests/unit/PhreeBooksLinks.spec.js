import { flushPromises, mount } from '@vue/test-utils';
import BootstrapVueNext from '@/bootstrapVueNext';
import PhreeBooksContacts from '@/components/PhreeBooksContacts.vue';
import PhreeBooksAddresses from '@/components/PhreeBooksAddresses.vue';

// The Tasca name on each row links to the matched record on its client's page.
const links = async (component, rows) => {
  const wrapper = mount(component, {
    global: {
      plugins: [BootstrapVueNext],
      stubs: { TopMenu: true },
      mocks: { $http: { get: vi.fn().mockResolvedValue({ data: rows }) } },
    },
  });
  await flushPromises();
  return wrapper.findAll('tbody a').map((a) => [a.text(), a.attributes('href')]);
};

it('PhreeBooks contacts link to the client, or to the person on their client', async () => {
  expect(await links(PhreeBooksContacts, [
    { id: 100, type: 'c', short_name: 'acme', tasca: { id: 5, name: 'Acme' } },
    { id: 101, type: 'i', short_name: 'jane', tasca: { id: 9, name: 'Jane', clients: [{ id: 5 }] } },
    { id: 102, type: 'i', short_name: 'joe', tasca: { id: 10, name: 'Joe without a client', clients: [] } },
    { id: 103, type: 'c', short_name: 'unmatched', tasca: null },
  ])).toEqual([['Acme', '/client/5'], ['Jane', '/client/5/contact/9']]);
});

it('PhreeBooks addresses link to the property on its client', async () => {
  expect(await links(PhreeBooksAddresses, [
    { address_id: 200, type: 'cs', primary_name: 'Shop', tasca: { id: 7, client_id: 5, name: 'Shop' } },
    { address_id: 201, type: 'cs', primary_name: 'unmatched', tasca: null },
  ])).toEqual([['Shop', '/client/5/property/7']]);
});
