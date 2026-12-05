// BootstrapVue 2, with all its components in Vue 2 mode. Those made with
// Vue.extend() get that from build/bootstrap-vue-mode.js; these are plain objects.
import BootstrapVue, { BCol, BFormGroup, BRow } from 'bootstrap-vue';
import { VUE2_MODE } from '../../build/bootstrap-vue-mode';

[BCol, BFormGroup, BRow].forEach((component) => {
  component.compatConfig = { ...VUE2_MODE, ...component.compatConfig };
});

export default BootstrapVue;
