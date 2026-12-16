import { flushPromises, mount } from '@vue/test-utils';
import BootstrapVueNext from '@/bootstrapVueNext';
import EditProjects from '@/components/EditProjects.vue';

// /projects/edit loads the settings itself; the projects can arrive first.
it('shows the projects before the settings, then the help text', async () => {
  const errors = [];
  let sendSettings;
  const settings = new Promise((resolve) => (sendSettings = resolve));
  const project = { id: 1, name: 'Remodel', client_id: 5, contact_id: null, client: { id: 5, name: 'Acme' } };
  const get = vi.fn(async (url) => {
    if (url === '/settings') return settings;
    return { data: url.startsWith('/projects?') ? [project] : url.startsWith('/labor_') ? { data: [] } : [] };
  });
  const wrapper = mount(EditProjects, {
    global: {
      plugins: [BootstrapVueNext],
      stubs: { TopMenu: true, EditOrders: true },
      mocks: { $http: { get } },
      config: { errorHandler: (e) => errors.push(e.message) },
    },
  });
  await flushPromises();
  expect(errors).toEqual([]);
  expect(wrapper.text()).toContain('Acme');
  expect(wrapper.text()).toContain('Project Name');

  sendSettings({ data: { help_show: 'true', help_project: 'About projects', help_project_general: 'General help' } });
  await flushPromises();
  expect(errors).toEqual([]);
  expect(wrapper.text()).toContain('About projects');
  expect(wrapper.text()).toContain('General help');
});
