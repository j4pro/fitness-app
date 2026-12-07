import { MMKV } from 'react-native-mmkv';

export interface KeyValueStore {
  getString(k: string): string | undefined;
  set(k: string, v: string): void;
  remove(k: string): void;
}

export function createMemoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return {
    getString: k => m.get(k),
    set: (k, v) => {
      m.set(k, v);
    },
    remove: k => {
      m.delete(k);
    },
  };
}

let appStore: KeyValueStore | undefined;

export function getAppStore(): KeyValueStore {
  if (!appStore) {
    const mmkv = new MMKV({ id: 'gainly' });
    appStore = {
      getString: k => mmkv.getString(k),
      set: (k, v) => mmkv.set(k, v),
      remove: k => mmkv.delete(k),
    };
  }
  return appStore;
}
