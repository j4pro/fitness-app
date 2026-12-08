import type { KeyValueStore } from '../hydration/store';

export interface Profile {
  name: string;
}

const KEY = 'profile.v1';

export function loadProfile(store: KeyValueStore): Profile {
  try {
    const raw = store.getString(KEY);
    return { name: '', ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { name: '' };
  }
}

export function saveProfile(store: KeyValueStore, p: Profile): void {
  store.set(KEY, JSON.stringify(p));
}
