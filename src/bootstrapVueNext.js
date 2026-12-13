// bootstrap-vue-next, replacing BootstrapVue 2 one component type at a time.
// Components registered here on the app take precedence over BootstrapVue's global
// ones (compat's app registries inherit from the global Vue's), so a template's
// `<b-col>` gets bootstrap-vue-next's once BCol is listed below.
import { Fragment, h, nextTick, ref, watch } from 'vue';
import {
  BButton,
  BCol,
  BCollapse,
  BContainer,
  BDropdownDivider,
  BDropdownGroup,
  BDropdownItem,
  BFormCheckbox as BvnFormCheckbox,
  BFormCheckboxGroup as BvnFormCheckboxGroup,
  BFormInput,
  BFormRadio as BvnFormRadio,
  BFormRadioGroup as BvnFormRadioGroup,
  BFormSelect as BvnFormSelect,
  BFormSelectOption,
  BFormTextarea,
  BInputGroup,
  BModal as BvnModal,
  BNavItem,
  BNavItemDropdown as BvnNavItemDropdown,
  BNavbar as BvnNavbar,
  BNavbarBrand,
  BNavbarNav,
  BNavbarToggle,
  BRow,
  BTab,
  BTabs as BvnTabs,
  createBootstrap,
  vBModal,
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

// Tabs. BootstrapVue's v-model was the tab index (bootstrap-vue-next's is the
// active tab's id; its index is v-model:index), `input` came from a watcher, and
// `activate-tab` had (newIndex, prevIndex, bvEvent) (bootstrap-vue-next: one
// object). On mount, a <b-tab active> won over v-model and updated it (EditClient
// opens /client/1/contact/2 on Contacts); bootstrap-vue-next ignores active tabs
// once given an index, so leave it out until it has picked one. Our tab sets with
// :active remount (:key) when their tabs change, so only the mount matters.
// Vertical tabs: BootstrapVue's content filled the row; make it grow.
const vnodeList = (vnodes) => vnodes.flatMap((vnode) => (
  vnode.type === Fragment && Array.isArray(vnode.children) ? vnodeList(vnode.children) : [vnode]
));

const BTabs = {
  name: 'BTabs',
  props: {
    contentClass: { default: undefined },
    modelValue: { type: Number, default: undefined },
    vertical: { type: Boolean, default: false },
  },
  emits: ['activate-tab', 'input', 'update:modelValue'],
  setup(props, { emit, slots }) {
    const index = ref(props.modelValue);
    const childActive = ref(null);
    watch(() => props.modelValue, (value) => {
      index.value = value;
    });
    watch(index, (value) => emit('input', value));
    return () => {
      if (childActive.value === null) {
        childActive.value = vnodeList(slots.default ? slots.default() : []).some((vnode) => (
          vnode.props && vnode.props.active != null && vnode.props.active !== false
        ));
      }
      return h(BvnTabs, {
        contentClass: [props.contentClass, props.vertical && 'flex-grow-1'],
        vertical: props.vertical,
        index: childActive.value || index.value === undefined ? -1 : index.value,
        'onUpdate:index': (value) => {
          childActive.value = false;
          index.value = value;
          emit('update:modelValue', value);
        },
        onActivateTab: (event) => emit('activate-tab', event.newTabIndex, event.prevTabIndex, event.event),
      }, slots);
    };
  },
};

// Bootstrap 4 colours navbar text with .navbar-dark/.navbar-light (BootstrapVue's
// `type`); bootstrap-vue-next has no `type` (Bootstrap 5.3 uses data-bs-theme).
const BNavbar = {
  name: 'BNavbar',
  props: { type: { type: String, default: 'light' } },
  setup(props, { slots }) {
    return () => h(BvnNavbar, { class: `navbar-${props.type}` }, slots);
  },
};

// BootstrapVue's `right` (menu aligned to the toggle's right edge).
const BNavItemDropdown = {
  name: 'BNavItemDropdown',
  props: { right: { type: Boolean, default: false } },
  setup(props, { slots }) {
    return () => h(BvnNavItemDropdown, props.right ? { placement: 'bottom-end' } : {}, slots);
  },
};

// Modals. BootstrapVue rendered a modal's content only while it was open, so the
// components inside mount on each show (and read their props then); bootstrap-vue-
// next keeps it mounted unless lazy/unmountLazy. Also BootstrapVue's names:
// `hide-footer` (now no-footer) and the `modal-title` slot (now `title`).
// `$refs.modal.show()/hide()/toggle()` go to the inner modal.
const BModal = {
  name: 'BModal',
  props: { hideFooter: { type: Boolean, default: false } },
  setup(props, { expose, slots }) {
    const modal = ref(null);
    expose({
      show: (...args) => modal.value.show(...args),
      hide: (...args) => modal.value.hide(...args),
      toggle: (...args) => modal.value.toggle(...args),
    });
    return () => {
      const { 'modal-title': title, ...rest } = slots;
      return h(BvnModal, {
        ref: modal,
        lazy: true,
        unmountLazy: true,
        noFooter: props.hideFooter,
      }, title ? { ...rest, title } : rest);
    };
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
  BCollapse,
  BContainer,
  BDropdownDivider,
  BDropdownGroup,
  BDropdownItem,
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
  BModal,
  BNavItem,
  BNavItemDropdown,
  BNavbar,
  BNavbarBrand,
  BNavbarNav,
  BNavbarToggle,
  BRow,
  BSelect: BFormSelect,
  BTab,
  BTabs,
};

export default {
  install(app) {
    app.use(createBootstrap());
    Object.entries(components).forEach(([name, component]) => app.component(name, component));
    // v-b-modal: BootstrapVue's opens only its own modals.
    app.directive('b-modal', vBModal);
  },
};
