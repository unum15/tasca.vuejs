import Vue from 'vue';
import Vuex from 'vuex';
import idb from '@/store/idb';

Vue.use(Vuex);

const store = new Vuex.Store({
  state: {
    settings: {},
    user: {},
    filters: {}
  },
  mutations: {

  },
  actions: {
    async saveSettings(context, settings) {
      context.state.settings = settings;
      await idb.saveSettings(settings);
    },
    async saveUser(context, user) {
      context.state.user = user;
      await idb.saveUser(user);
    },
    async saveFilters(_context, {filters, name}) {
      await idb.saveFilters(filters, name);
    },
    async getFilters(_context, {name}) {
      return await idb.getFilters(name);
    },
    async restoreData(context) {
      let settings = await idb.getSettings();
      context.state.settings = settings;
      let user = await idb.getUser();
      context.state.user = user;    
    },
    async clearData(context) {
      context.state.settings = {};
      context.state.user = {};
      await idb.deleteSettings();
      await idb.deleteUser();
      await idb.deleteFilters();
    },
    async saveCall(_context, payload) {
      return await idb.saveCall(payload);
    },
    async updateCall(_context, payload) {
      return await idb.updateCall(payload);
    },
    async getCalls() {
      return await idb.getCalls();
    },
    async deleteCall(_context, id) {
      return await idb.deleteCall(id);
    },
  }
});

export default store;