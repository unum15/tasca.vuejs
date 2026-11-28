// `vue` for Vue 3 libraries (Element Plus): the compat build, except that every
// component they define runs in plain Vue 3 mode. The app itself defaults to
// Vue 2 mode (MODE: 2) for its own code and BootstrapVue; Vue 3 libraries break
// in that mode (v-model on their components becomes value/input, attrs differ...).
// Wired up in vue.config.js.
//
// Import `vue`, not `@vue/compat`: from this file `vue` resolves to the same compat
// runtime build the app uses (Vue CLI's alias), whereas `@vue/compat` resolves to
// the full build, a second copy of Vue that breaks slots ("reading 'ce'").
export * from 'vue';
import { defineComponent as compatDefineComponent } from 'vue';

const VUE3_MODE = { MODE: 3 };

export function defineComponent(options, extraOptions) {
  if (options && typeof options === 'object') {
    options.compatConfig = { ...VUE3_MODE, ...options.compatConfig };
  }
  return compatDefineComponent(options, extraOptions);
}
