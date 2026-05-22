jest.mock('@/store/idb', () => ({
  __esModule: true,
  default: {
    saveSettings: jest.fn().mockResolvedValue(undefined),
    saveUser:     jest.fn().mockResolvedValue(undefined),
    getSettings:  jest.fn().mockResolvedValue({ company: 'Tasca' }),
    getUser:      jest.fn().mockResolvedValue({ name: 'Kyle' }),
    deleteSettings: jest.fn().mockResolvedValue(undefined),
    deleteUser:     jest.fn().mockResolvedValue(undefined),
    deleteFilters:  jest.fn().mockResolvedValue(undefined),
    saveFilters:  jest.fn().mockResolvedValue(undefined),
    getFilters:   jest.fn().mockResolvedValue({ search: 'test' }),
  }
}));

import idb from '@/store/idb';
import store from '@/store/index';

const BLANK = { settings: {}, user: {}, filters: {} };

beforeEach(() => {
  store.replaceState({ ...BLANK });
  jest.clearAllMocks();
});

describe('mutations', () => {
  it('setSettings updates state', () => {
    store.commit('setSettings', { theme: 'dark' });
    expect(store.state.settings).toEqual({ theme: 'dark' });
  });

  it('setUser updates state', () => {
    store.commit('setUser', { name: 'Kyle' });
    expect(store.state.user).toEqual({ name: 'Kyle' });
  });

  it('clearState resets settings and user', () => {
    store.commit('setSettings', { company: 'Tasca' });
    store.commit('setUser', { name: 'Kyle' });
    store.commit('clearState');
    expect(store.state.settings).toEqual({});
    expect(store.state.user).toEqual({});
  });
});

describe('actions', () => {
  it('saveSettings commits to state and persists', async () => {
    await store.dispatch('saveSettings', { company: 'Tasca' });
    expect(store.state.settings).toEqual({ company: 'Tasca' });
    expect(idb.saveSettings).toHaveBeenCalledWith({ company: 'Tasca' });
  });

  it('saveUser commits to state and persists', async () => {
    await store.dispatch('saveUser', { name: 'Kyle' });
    expect(store.state.user).toEqual({ name: 'Kyle' });
    expect(idb.saveUser).toHaveBeenCalledWith({ name: 'Kyle' });
  });

  it('restoreData loads settings and user from idb', async () => {
    await store.dispatch('restoreData');
    expect(store.state.settings).toEqual({ company: 'Tasca' });
    expect(store.state.user).toEqual({ name: 'Kyle' });
  });

  it('clearData resets state and removes all idb records', async () => {
    store.commit('setSettings', { company: 'Tasca' });
    store.commit('setUser', { name: 'Kyle' });
    await store.dispatch('clearData');
    expect(store.state.settings).toEqual({});
    expect(store.state.user).toEqual({});
    expect(idb.deleteSettings).toHaveBeenCalled();
    expect(idb.deleteUser).toHaveBeenCalled();
    expect(idb.deleteFilters).toHaveBeenCalled();
  });

  it('saveFilters delegates to idb', async () => {
    await store.dispatch('saveFilters', { filters: { name: 'test' }, name: 'clients' });
    expect(idb.saveFilters).toHaveBeenCalledWith({ name: 'test' }, 'clients');
  });

  it('getFilters returns value from idb', async () => {
    const result = await store.dispatch('getFilters', { name: 'clients' });
    expect(result).toEqual({ search: 'test' });
  });
});
