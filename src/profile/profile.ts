import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useHydrationDeps } from '../hydration/HydrationContext';
import type { KeyValueStore } from '../hydration/store';

import type { Body } from '../fuel/targets';

export interface Profile {
  name: string;
  /** Set during Fuel setup. */
  body?: Body;
}

const KEY = 'profile.v1';
const listeners = new Set<() => void>();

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
  listeners.forEach(l => l());
}

/** The saved profile; re-renders when it changes. */
export function useProfile(): Profile {
  const { store } = useHydrationDeps();
  const subscribe = useCallback((l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  const raw = useSyncExternalStore(subscribe, () => store.getString(KEY) ?? '');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (raw ? loadProfile(store) : { name: '' }), [raw]);
}
