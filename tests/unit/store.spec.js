vi.mock('@/store/idb', () => ({
  __esModule: true,
  default: {
    saveSettings: vi.fn().mockResolvedValue(undefined),
    saveUser:     vi.fn().mockResolvedValue(undefined),
    getSettings:  vi.fn().mockResolvedValue({ company: 'Tasca' }),
    getUser:      vi.fn().mockResolvedValue({ name: 'Kyle' }),
    deleteSettings: vi.fn().mockResolvedValue(undefined),
    deleteUser:     vi.fn().mockResolvedValue(undefined),
    deleteFilters:  vi.fn().mockResolvedValue(undefined),
    saveFilters:  vi.fn().mockResolvedValue(undefined),
    getFilters:   vi.fn().mockResolvedValue({ search: 'test' }),
  }
}));

import idb from '@/store/idb';
import { createPinia, setActivePinia } from 'pinia';
import { useMainStore } from '@/store/index';

let store;

beforeEach(() => {
  setActivePinia(createPinia());
  store = useMainStore();
  vi.clearAllMocks();
});

describe('state', () => {
  it('starts empty', () => {
    expect(store.settings).toEqual({});
    expect(store.user).toEqual({});
  });
});

describe('actions', () => {
  it('saveSettings updates state and persists', async () => {
    await store.saveSettings({ company: 'Tasca' });
    expect(store.settings).toEqual({ company: 'Tasca' });
    expect(idb.saveSettings).toHaveBeenCalledWith({ company: 'Tasca' });
  });

  it('saveUser updates state and persists', async () => {
    await store.saveUser({ name: 'Kyle' });
    expect(store.user).toEqual({ name: 'Kyle' });
    expect(idb.saveUser).toHaveBeenCalledWith({ name: 'Kyle' });
  });

  it('restoreData loads settings and user from idb', async () => {
    await store.restoreData();
    expect(store.settings).toEqual({ company: 'Tasca' });
    expect(store.user).toEqual({ name: 'Kyle' });
  });

  it('clearData resets state and removes all idb records', async () => {
    store.settings = { company: 'Tasca' };
    store.user = { name: 'Kyle' };
    await store.clearData();
    expect(store.settings).toEqual({});
    expect(store.user).toEqual({});
    expect(idb.deleteSettings).toHaveBeenCalled();
    expect(idb.deleteUser).toHaveBeenCalled();
    expect(idb.deleteFilters).toHaveBeenCalled();
  });

  it('saveFilters delegates to idb', async () => {
    await store.saveFilters({ name: 'test' }, 'clients');
    expect(idb.saveFilters).toHaveBeenCalledWith({ name: 'test' }, 'clients');
  });

  it('getFilters returns value from idb', async () => {
    const result = await store.getFilters('clients');
    expect(result).toEqual({ search: 'test' });
  });
});
