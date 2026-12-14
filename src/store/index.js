import { defineStore } from 'pinia';
import idb from '@/store/idb';

// The settings and the logged-in user, persisted to IndexedDB (see idb.js), plus
// IndexedDB access for saved table filters and queued API calls.
// In components: `useMainStore().user`, or `mapState(useMainStore, {...})`.
export const useMainStore = defineStore('main', {
  state: () => ({
    settings: {},
    user: {},
  }),
  actions: {
    async saveSettings(settings) {
      this.settings = settings;
      await idb.saveSettings(settings);
    },
    async saveUser(user) {
      this.user = user;
      await idb.saveUser(user);
    },
    async saveFilters(filters, name) {
      await idb.saveFilters(filters, name);
    },
    async getFilters(name) {
      return await idb.getFilters(name);
    },
    async restoreData() {
      this.settings = await idb.getSettings();
      this.user = await idb.getUser();
    },
    async clearData() {
      this.settings = {};
      this.user = {};
      await idb.deleteSettings();
      await idb.deleteUser();
      await idb.deleteFilters();
    },
    async saveCall(payload) {
      return await idb.saveCall(payload);
    },
    async updateCall(payload) {
      return await idb.updateCall(payload);
    },
    async getCalls() {
      return await idb.getCalls();
    },
    async deleteCall(id) {
      return await idb.deleteCall(id);
    },
  },
});
