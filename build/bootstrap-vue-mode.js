// `vue` for BootstrapVue 2 and portal-vue (wired up in vue.config.js): the compat
// build, except that every component they define runs in Vue 2 mode. The app
// itself runs in Vue 3 mode (src/compat/config.js).
//
// Both libraries define their components with Vue.extend(), so this hands them a
// Vue whose extend() adds the Vue 2 config. (The few that are plain objects are
// marked in src/compat/bootstrapVue.js.) Their deprecation warnings are
// silenced ('suppress-warning' = Vue 2 behaviour, no warning): BootstrapVue gets
// replaced as a whole, so its warnings are not ours to fix.
import Vue, { DeprecationTypes } from 'vue';

export const VUE2_MODE = { MODE: 2 };
Object.keys(DeprecationTypes).forEach((key) => {
  VUE2_MODE[key] = 'suppress-warning';
});

function extend(options) {
  if (options && typeof options === 'object') {
    options.compatConfig = { ...VUE2_MODE, ...options.compatConfig };
  }
  return Vue.extend(options);
}

export default new Proxy(Vue, {
  get(target, key) {
    return key === 'extend' ? extend : Reflect.get(target, key);
  },
});
