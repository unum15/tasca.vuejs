import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import BootstrapVueNext from '@/bootstrapVueNext';

// The <b-alert> wrapper keeps BootstrapVue's API: `show` as a Boolean or a countdown
// in seconds, dismiss-count-down each second, `dismissed` when it closes.
const host = (show) => ({
  compatConfig: { MODE: 3 },
  template: `<b-alert :show="show" dismissible @dismissed="dismissed++; show = 0"
    @dismiss-count-down="counts.push($event)">Sent</b-alert>`,
  data: () => ({ show, dismissed: 0, counts: [] }),
});

const mountAlert = (show) => mount(host(show), {
  // Real transitions: the close button's hide completes when its transition ends.
  global: { plugins: [BootstrapVueNext], stubs: { transition: false } },
  attachTo: document.body,
});

// Let the hide transition (frames, timeouts) finish.
const settle = async () => {
  for (let i = 0; i < 5; i += 1) {
    jest.advanceTimersByTime(500);
    await nextTick();
  }
};

describe('b-alert', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('counts down and then dismisses itself', async () => {
    const wrapper = mountAlert(3);
    await nextTick();
    expect(wrapper.find('.alert.alert-dismissible').exists()).toBe(true);
    expect(wrapper.text()).toContain('Sent');
    jest.advanceTimersByTime(3000);
    await nextTick();
    expect(wrapper.vm.counts).toEqual([3, 2, 1, 0]);
    expect(wrapper.vm.dismissed).toBe(1);
    wrapper.unmount();
  });

  it('dismisses on the close button and shows again', async () => {
    const wrapper = mountAlert(true);
    await nextTick();
    await wrapper.find('.btn-close').trigger('click');
    await settle();
    expect(wrapper.vm.dismissed).toBe(1);
    expect(wrapper.find('.alert').exists()).toBe(false);
    wrapper.vm.show = true;
    await settle();
    expect(wrapper.find('.alert').exists()).toBe(true);
    wrapper.unmount();
  });

  it('stays hidden while show is false', async () => {
    const wrapper = mountAlert(false);
    await nextTick();
    expect(wrapper.find('.alert').exists()).toBe(false);
    expect(wrapper.vm.dismissed).toBe(0);
    wrapper.unmount();
  });
});
