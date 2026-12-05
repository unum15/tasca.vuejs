// Import this first (main.js): @vue/compat has to be configured before
// BootstrapVue loads.
import { configureCompat } from 'vue';
import compatConfig from './config';

configureCompat(compatConfig);
