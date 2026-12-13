import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import BootstrapVueNext from '@/bootstrapVueNext';

// v-b-tooltip / v-b-popover / <b-popover> with BootstrapVue's behaviour
// (src/bootstrapVueNext.js): shown in <body>, rendered on first hover, popovers
// beside the element, `.bottomleft`, null values, the triggers/content props.
// One app for all cases: bootstrap-vue-next's ids restart with each app. jsdom has
// no layout, so floating-ui flips "right" to "left" (end/start).

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const popoverFor = (text) => [...document.querySelectorAll('.popover, .tooltip')]
  .find((el) => el.textContent.includes(text));
const hover = async (id) => {
  document.getElementById(id).dispatchEvent(new Event('pointerenter'));
  await wait(400);
  await nextTick();
};

describe('tooltips and popovers', () => {
  let wrapper;
  beforeAll(async () => {
    wrapper = mount({
      compatConfig: { MODE: 3 },
      template: `<div>
        <span id="unit" v-b-popover.hover="unit">x</span>
        <span id="notes" v-b-popover.hover.top="'Notes'">x</span>
        <img id="new" v-b-tooltip.hover.bottomleft title="New Test">
        <span id="repairs">x</span>
        <b-popover target="repairs" triggers="hover" title="Repairs" content="Check valve" />
      </div>`,
      data: () => ({ unit: null }),
    }, { global: { plugins: [BootstrapVueNext] }, attachTo: document.body });
    await nextTick();
  });
  afterAll(() => wrapper.unmount());

  it('v-b-popover: ignores null; shown in <body>, beside the element', async () => {
    await hover('unit');
    expect(document.querySelector('.popover')).toBeNull();
    wrapper.vm.unit = 'Unit 7';
    await nextTick();
    await hover('unit');
    const popover = popoverFor('Unit 7');
    expect(popover.className).toMatch(/bs-popover-(end|start)/);
    expect(wrapper.element.contains(popover)).toBe(false);
  });

  it('v-b-popover: keeps an explicit placement', async () => {
    expect(popoverFor('Notes')).toBeUndefined(); // lazy: not rendered before a hover
    await hover('notes');
    expect(popoverFor('Notes').className).toContain('bs-popover-top');
  });

  it('v-b-tooltip: shows the title attribute, below with .bottomleft', async () => {
    await hover('new');
    const tooltip = popoverFor('New Test');
    expect(tooltip.className).toContain('tooltip');
    expect(tooltip.className).toContain('bs-tooltip-bottom');
  });

  it('b-popover: shows title and content on hover of the target', async () => {
    await hover('repairs');
    const popover = popoverFor('Check valve');
    expect(popover.textContent).toContain('Repairs');
    expect(popover.className).toMatch(/bs-popover-(end|start)/);
  });
});
