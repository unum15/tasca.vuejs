// bootstrap-vue-next, replacing BootstrapVue 2 one component type at a time.
// Components registered here on the app take precedence over BootstrapVue's global
// ones (compat's app registries inherit from the global Vue's), so a template's
// `<b-col>` gets bootstrap-vue-next's once BCol is listed below.
import {
  Fragment, computed, getCurrentInstance, h, nextTick, onBeforeUnmount, ref, watch,
} from 'vue';
import {
  BAlert as BvnAlert,
  BBadge as BvnBadge,
  BButton,
  BCard,
  BCol,
  BCollapse,
  BContainer,
  BDropdownDivider,
  BDropdownGroup,
  BDropdownItem,
  BForm,
  BFormCheckbox as BvnFormCheckbox,
  BFormCheckboxGroup as BvnFormCheckboxGroup,
  BFormGroup as BvnFormGroup,
  BFormInput,
  BFormInvalidFeedback,
  BFormRadio as BvnFormRadio,
  BFormRadioGroup as BvnFormRadioGroup,
  BFormSelect as BvnFormSelect,
  BFormSelectOption,
  BFormTextarea,
  BInputGroup,
  BListGroup,
  BListGroupItem,
  BModal as BvnModal,
  BNavItem,
  BNavItemDropdown as BvnNavItemDropdown,
  BNavbar as BvnNavbar,
  BNavbarBrand,
  BNavbarNav,
  BNavbarToggle,
  BPagination,
  BPopover as BvnPopover,
  BRow,
  BTab,
  BTable as BvnTable,
  BTabs as BvnTabs,
  createBootstrap,
  vBModal,
  vBPopover,
  vBTooltip,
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

// Form groups. bootstrap-vue-next labels a group holding a single input of its own
// with <label for> instead of <legend>; an empty labelFor keeps BootstrapVue's
// fieldset > legend (the e2e helpers find fields by their legend). `form-group`
// gives back Bootstrap 4's spacing (its root class is b-form-group). Horizontal
// groups (label-cols) get Bootstrap 4's form-row gutters in bootstrap4-shim.css.
const BFormGroup = {
  name: 'BFormGroup',
  inheritAttrs: false,
  setup(props, { attrs, slots }) {
    return () => h(BvnFormGroup, { labelFor: '', ...attrs, class: ['form-group', attrs.class] }, slots);
  },
};

// Alerts with BootstrapVue's API: `show` is a Boolean, or a number of seconds to
// count down (emitting dismiss-count-down each second); `dismissed` is emitted when
// the alert closes, by its close button or at the end of the countdown.
// bootstrap-vue-next's alert takes v-model (true, or milliseconds) and emits close.
const BAlert = {
  name: 'BAlert',
  props: { show: { type: [Boolean, Number, String], default: false } },
  emits: ['dismissed', 'dismiss-count-down'],
  inheritAttrs: false,
  setup(props, { attrs, emit, slots }) {
    const visible = ref(false);
    let timer = null;
    let count = null;
    const countDown = (seconds) => {
      if (seconds !== count) {
        count = seconds;
        emit('dismiss-count-down', seconds);
      }
    };
    const stopTimer = () => {
      clearInterval(timer);
      timer = null;
    };
    const dismiss = () => {
      stopTimer();
      if (visible.value) {
        visible.value = false;
        emit('dismissed');
      }
    };
    watch(() => props.show, (show) => {
      stopTimer();
      if (typeof show === 'boolean') {
        visible.value = show;
        return;
      }
      let seconds = parseInt(show, 10) || 0;
      visible.value = seconds > 0;
      countDown(seconds);
      if (seconds > 0) {
        timer = setInterval(() => {
          seconds -= 1;
          countDown(seconds);
          if (seconds <= 0) dismiss();
        }, 1000);
      }
    }, { immediate: true });
    onBeforeUnmount(stopTimer);
    // lazy/unmountLazy: like BootstrapVue, nothing is rendered while hidden.
    return () => h(BvnAlert, {
      ...attrs,
      lazy: true,
      unmountLazy: true,
      modelValue: visible.value,
      'onUpdate:modelValue': (value) => {
        if (!value) dismiss();
      },
    }, slots);
  },
};

// bootstrap-vue-next colours badges with Bootstrap 5's text-bg-*; add Bootstrap 4's.
const BBadge = {
  name: 'BBadge',
  props: { variant: { type: String, default: 'secondary' } },
  setup(props, { slots }) {
    return () => h(BvnBadge, { variant: props.variant, class: `badge-${props.variant}` }, slots);
  },
};

// Bootstrap 5 dropped .input-group-append (buttons go straight in the input group),
// so bootstrap-vue-next has no such component; Bootstrap 4 still needs the wrapper.
const BInputGroupAppend = {
  name: 'BInputGroupAppend',
  setup(props, { slots }) {
    return () => h('div', { class: 'input-group-append' }, slots.default && slots.default());
  },
};

// <b-popover target="id" triggers="hover" content="...">: BootstrapVue's triggers
// string (default click), `content` and default placement (right); rendered on
// first show, in <body>, as BootstrapVue's were (a table's overflow can't clip it).
const BPopover = {
  name: 'BPopover',
  inheritAttrs: false,
  props: {
    content: { type: String, default: undefined },
    placement: { type: String, default: 'right' },
    triggers: { type: [String, Array], default: 'click' },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const triggers = [].concat(props.triggers).join(' ').split(/\s+/);
      return h(BvnPopover, {
        ...attrs,
        body: props.content,
        placement: props.placement,
        click: triggers.includes('click'),
        hover: triggers.includes('hover'),
        focus: triggers.includes('focus'),
        teleportTo: 'body',
        lazy: true,
      }, slots);
    };
  },
};

// v-b-tooltip / v-b-popover, adapted to BootstrapVue's behaviour:
// - shown in <body> (bootstrap-vue-next's `.body`), not in a <span> inserted after
//   the element, which tables' overflow clips and which breaks input groups;
// - rendered on first show (`.lazy`), not up front for every row of a table;
// - a null value means no tooltip (bootstrap-vue-next throws on null);
// - `.bottomleft` placement (only used without a value: the text is the title);
// - popovers default to the right (`defaultSide`), as BootstrapVue's did.
const floatingDirective = (directive, defaultSide) => {
  const adapt = (binding) => {
    const { bottomleft, ...modifiers } = binding.modifiers;
    let value = binding.value === null ? undefined : binding.value;
    if (bottomleft && value === undefined) value = { placement: 'bottom-start' };
    const placed = bottomleft || ['top', 'bottom', 'left', 'right'].some((side) => modifiers[side])
      || (typeof value === 'object' && value.placement);
    if (defaultSide && !placed) modifiers[defaultSide] = true;
    return { ...binding, value, modifiers: { ...modifiers, body: true, lazy: true } };
  };
  return {
    mounted: (el, binding, vnode) => directive.mounted(el, adapt(binding), vnode),
    updated: (el, binding, vnode) => directive.updated(el, adapt(binding), vnode),
    beforeUnmount: (el, binding) => directive.beforeUnmount(el, adapt(binding)),
  };
};

// Tables, with BootstrapVue's API on bootstrap-vue-next's BTable:
// - fields: formatter(value, key, item) (bootstrap-vue-next passes one object), or
//   the name of a method of the component whose template has the <b-table>; path
//   keys ("order.client.name", "order.properties[0].name") read nested values; a
//   missing value is null for the formatter and '' in cell slots;
// - sort-by (a key, v-model'able) + sort-desc; sort-compare(a, b, key, sortDesc,
//   formatter), falling back to the default order when it returns null/false; a
//   sorted column toggles between ascending and descending (never unsorted);
// - :items as a function (an items provider, ctx.currentPage/perPage/filter);
//   ref.refresh();
// - a falsy filter means no filtering;
// - row details: the row-details slot, toggleDetails/detailsShowing in the slot
//   scopes, items' _showDetails;
// - row-clicked(item, index, event), row-selected(selected items), filtered(items),
//   selected-variant (default "active"), ref.selectRow(index).
const isPath = (key) => /[.[]/.test(key);
const nestedValue = (item, key) => key.replace(/\[(\w+)\]/g, '.$1').split('.')
  .reduce((value, part) => (value === null || value === undefined ? undefined : value[part]), item);

const defaultSortCompare = (a, b, key, formatter) => {
  let x = nestedValue(a, key);
  let y = nestedValue(b, key);
  if (formatter) {
    x = formatter(x, key, a);
    y = formatter(y, key, b);
  }
  if (typeof x === 'number' && typeof y === 'number') return x < y ? -1 : (x > y ? 1 : 0);
  return String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true });
};

const withDetailsScope = (slot) => (scope) => slot({
  ...scope,
  toggleDetails: scope.toggleExpansion,
  detailsShowing: scope.expansionShowing,
});

const BTable = {
  name: 'BTable',
  inheritAttrs: false,
  props: {
    fields: { type: Array, default: undefined },
    filter: { type: [String, Object], default: undefined },
    items: { type: [Array, Function], default: () => [] },
    selectedVariant: { type: String, default: 'active' },
    sortBy: { type: String, default: undefined },
    sortCompare: { type: Function, default: undefined },
    sortDesc: { type: Boolean, default: false },
  },
  emits: ['filtered', 'row-clicked', 'row-selected', 'update:sortBy', 'update:sortDesc'],
  setup(props, { attrs, emit, expose, slots }) {
    const instance = getCurrentInstance();
    // The component whose template renders the table (BootstrapVue used $parent,
    // which inside a <b-tab> is the tab).
    const owner = () => (instance.vnode.ctx || instance.parent).proxy;
    const table = ref(null);

    const formatterOf = (field) => (typeof field.formatter === 'string'
      ? owner()[field.formatter]
      : field.formatter);
    const fieldsByKey = computed(() => new Map((props.fields || [])
      .filter((field) => typeof field === 'object')
      .map((field) => [field.key, field])));
    const fields = computed(() => props.fields && props.fields.map((entry) => {
      const field = typeof entry === 'string' ? { key: entry } : entry;
      const adapted = { ...field };
      const formatter = formatterOf(field);
      adapted.formatter = ({ value, key, item }) => {
        const formatted = formatter ? formatter(value ?? null, key, item) : value;
        return formatted ?? '';
      };
      if (isPath(field.key) && !field.accessor) {
        adapted.accessor = (item) => nestedValue(item, field.key);
      }
      return adapted;
    }));

    const sort = ref([]);
    watch(() => [props.sortBy, props.sortDesc], ([key, desc]) => {
      sort.value = key ? [{ key, order: desc ? 'desc' : 'asc' }] : [];
    }, { immediate: true });
    const onSort = (value) => {
      sort.value = value;
      const current = value.find((entry) => entry.order);
      emit('update:sortBy', current ? current.key : undefined);
      emit('update:sortDesc', !!current && current.order === 'desc');
    };
    const sortCompare = computed(() => props.sortCompare && ((a, b, key) => {
      const field = fieldsByKey.value.get(key);
      const formatter = field && field.sortByFormatted ? formatterOf(field) : undefined;
      let result = props.sortCompare(a, b, key, false, formatter);
      if (result === null || result === undefined || result === false) {
        result = defaultSortCompare(a, b, key, formatter);
      }
      return Number(result) || 0;
    }));

    // bootstrap-vue-next tracks expanded and selected rows as items, or as their
    // primary key values when the table has a primary-key.
    const primaryKey = () => attrs.primaryKey || attrs['primary-key'];
    const trackOf = (item) => (primaryKey() ? nestedValue(item, primaryKey()) : item);
    const itemsOf = (tracked) => {
      if (!primaryKey()) return tracked;
      const all = Array.isArray(props.items) ? props.items : table.value.items;
      return tracked.map((key) => all.find((item) => trackOf(item) === key)).filter(Boolean);
    };

    // Row details from items' _showDetails. Items may be plain objects (e.g. built
    // by a computed), so a toggle also bumps `toggled` to recompute.
    const toggled = ref(0);
    const expandedItems = computed(() => {
      toggled.value; // eslint-disable-line no-unused-expressions
      return Array.isArray(props.items)
        ? props.items.filter((item) => item && item._showDetails).map(trackOf)
        : [];
    });
    const onExpanded = (value) => {
      if (!Array.isArray(props.items)) return;
      props.items.forEach((item) => {
        const expanded = value.includes(trackOf(item));
        if (!!item._showDetails !== expanded) item._showDetails = expanded;
      });
      toggled.value += 1;
    };

    const selected = ref([]);
    const onSelected = (value) => {
      selected.value = value;
      emit('row-selected', itemsOf(value));
    };

    expose({
      refresh: () => table.value.refresh(),
      selectRow: (index) => {
        const item = table.value.displayItems[index];
        if (item !== undefined) table.value.selection.add(item);
      },
    });

    return () => {
      const adaptedSlots = {};
      Object.entries(slots).forEach(([name, slot]) => {
        if (name === 'row-details') adaptedSlots['row-expansion'] = withDetailsScope(slot);
        else if (name.startsWith('cell(')) adaptedSlots[name] = withDetailsScope(slot);
        else adaptedSlots[name] = slot;
      });
      const provider = typeof props.items === 'function' ? props.items : undefined;
      return h(BvnTable, {
        ...attrs,
        ref: table,
        fields: fields.value,
        ...(provider ? { provider } : { items: props.items }),
        filter: props.filter || undefined,
        sortBy: sort.value,
        'onUpdate:sortBy': onSort,
        mustSort: true,
        sortCompare: sortCompare.value,
        expandedItems: expandedItems.value,
        'onUpdate:expandedItems': onExpanded,
        selectedItems: selected.value,
        'onUpdate:selectedItems': onSelected,
        selectionVariant: props.selectedVariant,
        onFiltered: (items) => emit('filtered', items, items.length),
        onRowClicked: ({ item, index, event }) => emit('row-clicked', item, index, event),
      }, adaptedSlots);
    };
  },
};

// <b-form-file v-model multiple>: a native file input (bootstrap-vue-next's needs
// its own CSS). v-model is a File, or an array of them with `multiple`; emptying it
// clears the input. `state` gives Bootstrap's is-valid/is-invalid. BootstrapVue's
// placeholder/drop-placeholder texts have no native equivalent.
const BFormFile = {
  name: 'BFormFile',
  inheritAttrs: false,
  props: {
    modelValue: { type: [Object, Array], default: null },
    multiple: { type: Boolean, default: false },
    state: { type: Boolean, default: null },
    // Accepted and ignored (see above).
    placeholder: { type: String, default: undefined },
    dropPlaceholder: { type: String, default: undefined },
  },
  emits: ['update:modelValue', 'change'],
  setup(props, { attrs, emit }) {
    const input = ref(null);
    watch(() => props.modelValue, (value) => {
      const empty = !value || (Array.isArray(value) && !value.length);
      if (empty && input.value) input.value.value = '';
    });
    return () => h('input', {
      ...attrs,
      ref: input,
      type: 'file',
      multiple: props.multiple,
      class: ['form-control-file', {
        'is-valid': props.state === true,
        'is-invalid': props.state === false,
      }, attrs.class],
      onChange: (event) => {
        const files = Array.from(event.target.files || []);
        emit('update:modelValue', props.multiple ? files : (files[0] || null));
        emit('change', event);
      },
    });
  },
};

// BFormInput and BFormTextarea emit only update:modelValue, so our @input/@change/
// @blur/@focus listeners land on the native element: they run after v-model has
// updated, as BootstrapVue's did, but get the DOM event instead of the value (none
// of ours use it).
const components = {
  BAlert,
  BBadge,
  BBtn: BButton,
  BButton,
  BCard,
  BCol,
  BCollapse,
  BContainer,
  BDropdownDivider,
  BDropdownGroup,
  BDropdownItem,
  BForm,
  // Unticked: BootstrapVue's default `false`; bootstrap-vue-next's `undefined` is
  // dropped from the JSON we save (QuickClient's Billing Property never unset).
  BFormCheckbox: withCheckEvents('BFormCheckbox', BvnFormCheckbox, {
    uncheckedValue: { default: false },
  }),
  BFormCheckboxGroup: withCheckEvents('BFormCheckboxGroup', BvnFormCheckboxGroup),
  BFormFile,
  BFormGroup,
  BFormInput,
  BFormInvalidFeedback,
  BFormRadio: withCheckEvents('BFormRadio', BvnFormRadio),
  BFormRadioGroup: withCheckEvents('BFormRadioGroup', BvnFormRadioGroup),
  BFormRow,
  BFormSelect,
  BFormSelectOption,
  BFormTextarea,
  BInput: BFormInput,
  BInputGroup,
  BInputGroupAppend,
  BListGroup,
  BListGroupItem,
  BModal,
  BNavItem,
  BNavItemDropdown,
  BNavbar,
  BNavbarBrand,
  BNavbarNav,
  BNavbarToggle,
  BPagination,
  BPopover,
  BRow,
  BSelect: BFormSelect,
  BTab,
  BTable,
  BTabs,
};

export default {
  install(app) {
    app.use(createBootstrap());
    Object.entries(components).forEach(([name, component]) => app.component(name, component));
    // v-b-modal: BootstrapVue's opens only its own modals.
    app.directive('b-modal', vBModal);
    app.directive('b-popover', floatingDirective(vBPopover, 'right'));
    app.directive('b-tooltip', floatingDirective(vBTooltip));
  },
};
