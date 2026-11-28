// `vue` is @vue/compat here (see vue.config.js): Vue 3 running Vue 2 code.
import Vue, { configureCompat, createApp } from 'vue';
import BootstrapVue from 'bootstrap-vue';
import ElementPlus from 'element-plus';
import VueAxios from 'vue-axios';
import App from './App.vue';
import router from './router';
import axios from './backend/vue-axios';
import store from './store';
import legacyModelDirective from './compat/legacyModelDirective';
import 'bootstrap/dist/css/bootstrap.css';
import 'bootstrap-vue/dist/bootstrap-vue.css';
import 'element-plus/dist/index.css';
import './assets/main.css';

configureCompat({ MODE: 2 });

// BootstrapVue 2 installs itself on the global Vue (prototype, mixins), which the
// compat build copies into every app.
Vue.use(BootstrapVue);

// Element Plus and the treeselect are Vue 3 libraries; their components run in
// Vue 3 mode (vue.config.js, build/vue3-mode.js).

const app = createApp(App);
// Replaces compat's `model` for render functions (see the file). Set directly, as
// compat does: app.directive() refuses built-in names like `model` in dev builds.
app._context.directives.model = legacyModelDirective;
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
