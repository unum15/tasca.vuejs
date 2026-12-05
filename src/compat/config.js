// @vue/compat settings for the app (main.js, and the unit tests via jest.config.js).
//
// Our components run in Vue 3 mode. The exceptions below are only the Vue 2
// behaviour that BootstrapVue 2 needs; BootstrapVue's own components run in Vue 2
// mode (build/bootstrap-vue-mode.js). All of this goes once BootstrapVue is
// replaced. 'suppress-warning' = Vue 2 behaviour without a warning.
const VUE2 = 'suppress-warning';

export default {
  MODE: 3,

  // Checked for the whole app, not per component, so BootstrapVue's needs apply to
  // our components too. Our code doesn't rely on any of them (no filters, render
  // functions, transition classes or data objects, and Filters is the only mixin
  // with data).
  GLOBAL_MOUNT: VUE2, // BootstrapVue: new Vue(...).$mount() for modals, tooltips
  GLOBAL_MOUNT_CONTAINER: VUE2,
  GLOBAL_EXTEND: VUE2, // BootstrapVue defines every component with Vue.extend()
  GLOBAL_PROTOTYPE: VUE2, // this.$bvModal, this.$bvToast
  GLOBAL_SET: VUE2,
  GLOBAL_DELETE: VUE2,
  GLOBAL_OBSERVABLE: VUE2,
  GLOBAL_PRIVATE_UTIL: VUE2,
  CONFIG_IGNORED_ELEMENTS: VUE2,
  CONFIG_OPTION_MERGE_STRATS: VUE2,
  RENDER_FUNCTION: VUE2, // also registers `show`, `model`, <transition> for h()
  OPTIONS_DATA_FN: VUE2,
  OPTIONS_DATA_MERGE: VUE2, // BootstrapVue's mixins rely on deep-merged data
  PROPS_DEFAULT_THIS: VUE2,
  TRANSITION_CLASSES: VUE2, // BootstrapVue's transitions use Vue 2 class names
  FILTERS: VUE2,

  // Element Plus binds spellcheck=false, which renders "false" either way. compat
  // warns about it in dev builds unless this is 'suppress-warning' (= Vue 2
  // coercion, same result). Our code binds no enumerated attributes.
  ATTR_ENUMERATED_COERCION: VUE2,

  // Checked against our components, because BootstrapVue acts through them:
  COMPONENT_FUNCTIONAL: VUE2, // <b-row>, <b-col>, ... are Vue 2 functional components
  INSTANCE_EVENT_EMITTER: VUE2, // $on / $once on $root and on tooltip/modal parents
  CUSTOM_DIR: VUE2, // v-b-tooltip, v-b-modal, ...: Vue 2 directive hooks
};
