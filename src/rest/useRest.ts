import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useHealthSource } from '../health/HealthContext';
import { useHydrationDeps } from '../hydration/HydrationContext';
import {
  loadRestSettings,
  nightFor,
  saveHealthSleep,
  subscribeRest,
  type Night,
  type RestSettings,
  type StageSpan,
} from './sleep';

const lastFetch = new Map<string, number>();

/** Nights ending on each key (oldest first); fetches sleep when connected. */
export function useNights(keys: string[]): (Night | null)[] {
  const { store } = useHydrationDeps();
  const { source, ready } = useHealthSource();
  const joined = keys.join();
  const snap = useSyncExternalStore(subscribeRest, () =>
    keys
      .map(
        k =>
          `${store.getString(`rest.health.${k}`) ?? ''}${
            store.getString(`rest.log.${k}`) ?? ''
          }`,
      )
      .join('|'),
  );
  useEffect(() => {
    if (!ready || !source.getSleep) {
      return;
    }
    keys.forEach(k => {
      if (Date.now() - (lastFetch.get(k) ?? 0) < 60_000) {
        return;
      }
      lastFetch.set(k, Date.now());
      source.getSleep!(k)
        .then(stages => saveHealthSleep(store, k, stages as StageSpan[]))
        .catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, source, joined]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => keys.map(k => nightFor(store, k)), [snap, joined]);
}

export const useNight = (key: string) => useNights([key])[0];

export function useRestSettings(): RestSettings {
  const { store } = useHydrationDeps();
  const raw = useSyncExternalStore(subscribeRest, () =>
    store.getString('rest.settings'),
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => loadRestSettings(store), [raw]);
}
