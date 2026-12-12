// bootstrap-vue-next, replacing BootstrapVue 2 one component type at a time.
// Components registered here on the app take precedence over BootstrapVue's global
// ones (compat's app registries inherit from the global Vue's), so a template's
// `<b-col>` gets bootstrap-vue-next's once BCol is listed below.
import { h } from 'vue';
import {
  BButton,
  BCol,
  BContainer,
  BFormInput,
  BFormTextarea,
  BInputGroup,
  BRow,
  createBootstrap,
} from 'bootstrap-vue-next';

// bootstrap-vue-next's BFormRow is a plain .row: Bootstrap 5 dropped .form-row,
// Bootstrap 4's narrow-gutter row. Keep that class (styled by Bootstrap 4's CSS
// for now; on Bootstrap 5 it will need a rule of our own).
const BFormRow = {
  name: 'BFormRow',
  props: { tag: { type: String, default: 'div' } },
  setup(props, { slots }) {
    return () => h(BRow, { tag: props.tag, class: 'form-row' }, slots);
  },
};

// BFormInput and BFormTextarea emit only update:modelValue, so our @input/@change/
// @blur/@focus listeners land on the native element: they run after v-model has
// updated, as BootstrapVue's did, but get the DOM event instead of the value (none
// of ours use it). <b-input-group-append> stays BootstrapVue's: bootstrap-vue-next
// has none (Bootstrap 5 puts the button straight in the group).
const components = {
  BBtn: BButton,
  BButton,
  BCol,
  BContainer,
  BFormInput,
  BFormRow,
  BFormTextarea,
  BInput: BFormInput,
  BInputGroup,
  BRow,
};

export default {
  install(app) {
    app.use(createBootstrap());
    Object.entries(components).forEach(([name, component]) => app.component(name, component));
  },
};
