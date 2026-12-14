import { createApp } from 'vue';
import BootstrapVueNext from './bootstrapVueNext';
import ElementPlus from 'element-plus';
import VueAxios from 'vue-axios';
import App from './App.vue';
import router from './router';
import axios from './backend/vue-axios';
import { createPinia } from 'pinia';
import { useMainStore } from './store';
import 'bootstrap/dist/css/bootstrap.css';
import 'bootstrap-vue-next/dist/bootstrap-vue-next.css';
import 'element-plus/dist/index.css';
import './assets/main.css';

const app = createApp(App);
app.use(BootstrapVueNext);
app.use(router);
app.use(createPinia());
app.use(VueAxios, axios);
app.use(ElementPlus);

// The router resolves the first route asynchronously, so read the address bar:
// '/' is the login page, which has nothing to restore.
if (window.location.pathname != '/') {
  useMainStore().restoreData();
}

app.mount('#app');
