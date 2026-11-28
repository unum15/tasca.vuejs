import { createStore } from 'vuex';
import idb from '@/store/idb';

const store = createStore({
  state: {
    settings: {},
    user: {},
    filters: {}
  },
  mutations: {
    setSettings(state, settings) {
      state.settings = settings;
    },
    setUser(state, user) {
      state.user = user;
    },
    clearState(state) {
      state.settings = {};
      state.user = {};
    },
  },
  actions: {
    async saveSettings(context, settings) {
      context.commit('setSettings', settings);
      await idb.saveSettings(settings);
    },
    async saveUser(context, user) {
      context.commit('setUser', user);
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
      context.commit('setSettings', settings);
      let user = await idb.getUser();
      context.commit('setUser', user);
    },
    async clearData(context) {
      context.commit('clearState');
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