import { flushPromises, shallowMount } from '@vue/test-utils';
import TextForm from '@/components/TextForm.vue';

// Opens the text message dialog for a task of client 5, with these message types and templates.
const open = async (types, templates) => {
  const contact = {
    id: 9, name: 'Jane Doe', properties: [{ id: 7 }],
    phone_numbers: [{ phone_number: '555-0100', phone_number_type: { name: 'Mobile' } }],
  };
  const show = vi.fn();
  const get = vi.fn(async (url) => {
    if (url.startsWith('/contacts?')) return { data: [contact] };
    return { data: { data: { '/sms_message_types': types, '/stock_text_messages': templates }[url] ?? [] } };
  });
  const wrapper = shallowMount(TextForm, {
    props: { sms_task: { client_id: 5, property_id: 7, contact_id: 9 } },
    global: {
      stubs: { 'b-modal': { template: '<div />', methods: { show, hide() {} } } },
      directives: { 'b-modal': {} },
      mocks: { $http: { get } },
    },
  });
  await flushPromises();
  await wrapper.vm.showSMSModal();
  await flushPromises();
  expect(show).toHaveBeenCalled();
  return wrapper.vm.sms;
};

it.each([
  ['no message types', [], []],
  ['a message type without templates', [{ id: 1, name: 'General', uses_date: false }], []],
])('opens with an empty message when there are %s', async (_, types, templates) => {
  expect(await open(types, templates)).toMatchObject({ to: '555-0100', message: '' });
});

it('starts with the first template', async () => {
  const sms = await open([{ id: 1, name: 'General', uses_date: false }], [{ id: 2, message_type_id: 1, message: 'Hi {contact.name}' }]);
  expect(sms).toMatchObject({ to: '555-0100', message: 'Hi Jane' });
});
