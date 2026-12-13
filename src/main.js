// `vue` is @vue/compat here (see vue.config.js), in Vue 3 mode (src/compat).
import './compat';
import { createApp } from 'vue';
import BootstrapVueNext from './bootstrapVueNext';
import ElementPlus from 'element-plus';
import VueAxios from 'vue-axios';
import App from './App.vue';
import router from './router';
import axios from './backend/vue-axios';
import store from './store';
// Bootstrap 4's CSS until our templates move to Bootstrap 5's classes; the
// package `bootstrap` is 5, for bootstrap-vue-next.
import 'bootstrap4/dist/css/bootstrap.css';
import './assets/bootstrap4-shim.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css';
import 'element-plus/dist/index.css';
import './assets/main.css';

const app = createApp(App);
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
