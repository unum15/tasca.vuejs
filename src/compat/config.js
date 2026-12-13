// @vue/compat settings for the app (main.js, and the unit tests via jest.config.js).
// Everything runs in Vue 3 mode; BootstrapVue 2, which needed Vue 2 behaviour, is
// gone.
export default {
  MODE: 3,

  // Element Plus binds spellcheck=false, which renders "false" either way. compat
  // warns about it in dev builds unless this is 'suppress-warning' (= Vue 2
  // coercion, same result). Our code binds no enumerated attributes.
  ATTR_ENUMERATED_COERCION: 'suppress-warning',
};
