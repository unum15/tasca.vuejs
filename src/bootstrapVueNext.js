// bootstrap-vue-next, replacing BootstrapVue 2 one component type at a time.
// Components registered here on the app take precedence over BootstrapVue's global
// ones (compat's app registries inherit from the global Vue's), so a template's
// `<b-col>` gets bootstrap-vue-next's once BCol is listed below.
import { h, nextTick, watch } from 'vue';
import {
  BButton,
  BCol,
  BContainer,
  BFormCheckbox as BvnFormCheckbox,
  BFormCheckboxGroup as BvnFormCheckboxGroup,
  BFormInput,
  BFormRadio as BvnFormRadio,
  BFormRadioGroup as BvnFormRadioGroup,
  BFormSelect as BvnFormSelect,
  BFormSelectOption,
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

// BootstrapVue's select emitted `input` whenever its value changed, including when
// we set it in code (e.g. EditOrder's watcher auto-filling contact_id, whose
// @input="save()" then saved it). bootstrap-vue-next emits only update:modelValue,
// and a native `input` on <select> fires before v-model (which listens to
// `change`) has updated. So keep BootstrapVue's event, timing (a watcher) included.
// Our @change listeners land on the native <select> and run after v-model.
// `custom-select` is Bootstrap 4's class for what Bootstrap 5 calls form-select.
// BootstrapVue also took `options` as an object (one option per key) and anything
// else as no options; bootstrap-vue-next needs an array.
const selectOptions = (options, valueField, textField) => {
  if (Array.isArray(options)) {
    return options;
  }
  if (!options || typeof options !== 'object') {
    return [];
  }
  return Object.keys(options).map((key) => {
    const option = options[key];
    if (option && typeof option === 'object') {
      return {
        ...option,
        [valueField]: option[valueField] === undefined ? key : option[valueField],
        [textField]: option[textField] === undefined ? key : option[textField],
      };
    }
    return { [valueField]: key, [textField]: String(option) };
  });
};

const BFormSelect = {
  name: 'BFormSelect',
  props: {
    modelValue: { default: null },
    options: { default: () => [] },
    textField: { type: String, default: 'text' },
    valueField: { type: String, default: 'value' },
  },
  emits: ['update:modelValue', 'input'],
  setup(props, { emit, slots }) {
    watch(() => props.modelValue, (value) => emit('input', value));
    return () => h(BvnFormSelect, {
      class: 'custom-select',
      modelValue: props.modelValue,
      'onUpdate:modelValue': (value) => emit('update:modelValue', value),
      options: selectOptions(props.options, props.valueField, props.textField),
      textField: props.textField,
      valueField: props.valueField,
    }, slots);
  },
};

// BootstrapVue's checkboxes and radios (and their groups) emitted `input` from a
// watcher whenever the value changed (also in code; not for loosely equal values),
// and `change` with the new value a tick after a user click. bootstrap-vue-next
// emits only update:modelValue, and a native `input` fires before v-model (which
// listens to `change`) has updated. EditBackflowTestReport passes the group's
// `change` value to saveRepair/saveCleaning. Keep BootstrapVue's events.
// (Bootstrap 4 styles bootstrap-vue-next's .form-check markup as native
// checkboxes, not BootstrapVue's .custom-control ones, until Bootstrap 5.)
const looseEqual = (a, b) => a === b
  || (typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b));

// `props`: BootstrapVue defaults that bootstrap-vue-next doesn't share.
const withCheckEvents = (name, component, props = {}) => ({
  name,
  props: { modelValue: { default: undefined }, ...props },
  emits: ['update:modelValue', 'input', 'change'],
  inheritAttrs: false, // passed on below, after normalizing `options`
  setup(ownProps, { attrs, emit, slots }) {
    watch(() => ownProps.modelValue, (value, oldValue) => {
      if (!looseEqual(value, oldValue)) {
        emit('input', value);
      }
    });
    // Native change (on the input, or bubbled up to a group) comes after v-model;
    // the tick lets the new value come back down as modelValue.
    const onChange = () => nextTick(() => emit('change', ownProps.modelValue));
    // Groups: `options` as BootstrapVue took them (see selectOptions).
    const options = () => ('options' in attrs ? {
      options: selectOptions(
        attrs.options,
        attrs.valueField ?? attrs['value-field'] ?? 'value',
        attrs.textField ?? attrs['text-field'] ?? 'text',
      ),
    } : {});
    const defaults = () => Object.fromEntries(Object.keys(props).map((key) => [key, ownProps[key]]));
    return () => h(component, {
      ...attrs,
      ...defaults(),
      ...options(),
      modelValue: ownProps.modelValue,
      'onUpdate:modelValue': (value) => emit('update:modelValue', value),
      onChange,
    }, slots);
  },
});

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
  // Unticked: BootstrapVue's default `false`; bootstrap-vue-next's `undefined` is
  // dropped from the JSON we save (QuickClient's Billing Property never unset).
  BFormCheckbox: withCheckEvents('BFormCheckbox', BvnFormCheckbox, {
    uncheckedValue: { default: false },
  }),
  BFormCheckboxGroup: withCheckEvents('BFormCheckboxGroup', BvnFormCheckboxGroup),
  BFormInput,
  BFormRadio: withCheckEvents('BFormRadio', BvnFormRadio),
  BFormRadioGroup: withCheckEvents('BFormRadioGroup', BvnFormRadioGroup),
  BFormRow,
  BFormSelect,
  BFormSelectOption,
  BFormTextarea,
  BInput: BFormInput,
  BInputGroup,
  BRow,
  BSelect: BFormSelect,
};

export default {
  install(app) {
    app.use(createBootstrap());
    Object.entries(components).forEach(([name, component]) => app.component(name, component));
  },
};
