// The `model` directive used by Vue 2 render functions, i.e. BootstrapVue's
// `h('select', { directives: [{ name: 'model', value }] })` in b-form-select (also
// b-form-checkbox/-radio and b-form-tags).
//
// @vue/compat maps `model` to Vue 3's v-model (vModelDynamic), which adds its own
// change/input listener that calls the element's `onUpdate:modelValue`. BootstrapVue's
// elements have none, so every change threw "e[...] is not a function".
//
// In Vue 2 the runtime `model` directive only kept a <select>'s selected option in
// step with the value; BootstrapVue handles the events and sets `checked` / `value`
// on inputs itself. This does the same: Vue 3's vModelSelect for <select> (with a
// no-op assigner), nothing for other elements.
import { vModelSelect } from 'vue';

const noop = () => {};

function withAssigner(vnode) {
  if (vnode.props && !vnode.props['onUpdate:modelValue']) {
    vnode.props['onUpdate:modelValue'] = noop;
  }
}

const isSelect = (el) => el.tagName === 'SELECT';

export default {
  created(el, binding, vnode) {
    if (isSelect(el)) {
      withAssigner(vnode);
      vModelSelect.created(el, binding, vnode);
    }
  },
  mounted(el, binding, vnode) {
    if (isSelect(el)) vModelSelect.mounted(el, binding, vnode);
  },
  beforeUpdate(el, binding, vnode, prevVNode) {
    if (isSelect(el)) {
      withAssigner(vnode);
      vModelSelect.beforeUpdate(el, binding, vnode, prevVNode);
    }
  },
  updated(el, binding, vnode) {
    if (isSelect(el)) vModelSelect.updated(el, binding, vnode);
  },
};
