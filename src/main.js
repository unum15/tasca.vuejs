// `vue` is @vue/compat here (see vue.config.js): Vue 3 with Vue 2 support for
// BootstrapVue 2 (src/compat/config.js).
import './compat';
import Vue, { createApp } from 'vue';
import BootstrapVue from './compat/bootstrapVue';
import BootstrapVueNext from './bootstrapVueNext';
import ElementPlus from 'element-plus';
import VueAxios from 'vue-axios';
import App from './App.vue';
import router from './router';
import axios from './backend/vue-axios';
import store from './store';
import legacyModelDirective from './compat/legacyModelDirective';
// Bootstrap 4's CSS until BootstrapVue 2 is gone (its markup needs it); the
// package `bootstrap` is 5, for bootstrap-vue-next.
import 'bootstrap4/dist/css/bootstrap.css';
import './assets/bootstrap4-shim.css';
import 'bootstrap-vue/dist/bootstrap-vue.css';
import 'element-plus/dist/index.css';
import './assets/main.css';

// BootstrapVue 2 installs itself on the global Vue (prototype, mixins), which the
// compat build copies into every app.
Vue.use(BootstrapVue);

const app = createApp(App);
// Replaces compat's `model` for render functions (see the file). Set directly, as
// compat does: app.directive() refuses built-in names like `model` in dev builds.
app._context.directives.model = legacyModelDirective;
app.use(BootstrapVueNext);
app.use(router);
app.use(store);
app.use(VueAxios, axios);
app.use(ElementPlus);

// The router resolves the first route asynchronously, so read the address bar:
// '/' is the login page, which has nothing to restore.
if (window.location.pathname != '/') {
  store.dispatch('restoreData');
}

app.mount('#app');
