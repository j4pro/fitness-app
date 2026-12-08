import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { AppState } from 'react-native';
import { dayKey } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import {
  isConnected,
  loadActivitySettings,
  readDay,
  refreshDay,
  saveActivitySettings,
  setConnected,
  type ActivitySettings,
} from './cache';
import { nativeHealthSource } from './source';
import type {
  HealthAvailability,
  HealthDay,
  HealthSource,
  HealthStatus,
} from './types';

interface HealthRuntime {
  source: HealthSource;
  availability: HealthAvailability | null;
  connected: boolean;
  connect(): Promise<void>;
  refresh(key: string): Promise<void>;
  /** Tell readers that cached data or settings changed. */
  notify(): void;
  version: number;
  subscribe(l: () => void): () => void;
}

const Ctx = createContext<HealthRuntime | null>(null);
const MIN_GAP_MS = 60_000;

/** Owns health access state and refreshes cached days. */
export function HealthProvider({
  source = nativeHealthSource,
  children,
}: {
  source?: HealthSource;
  children: React.ReactNode;
}) {
  const { store, now } = useHydrationDeps();
  const [availability, setAvailability] = useState<HealthAvailability | null>(
    null,
  );
  const [connected, setConn] = useState(() => isConnected(store));
  const listeners = useRef(new Set<() => void>()).current;
  const version = useRef(0);
  const lastFetch = useRef(new Map<string, number>()).current;
  const inFlight = useRef(new Map<string, Promise<void>>()).current;

  const emit = useCallback(() => {
    version.current += 1;
    listeners.forEach(l => l());
  }, [listeners]);

  useEffect(() => {
    let live = true;
    source
      .availability()
      .then(a => live && setAvailability(a))
      .catch(() => live && setAvailability('unavailable'));
    return () => {
      live = false;
    };
  }, [source]);

  const refresh = useCallback(
    async (key: string) => {
      if (!connected || availability !== 'available') {
        return;
      }
      const running = inFlight.get(key);
      if (running) {
        return running;
      }
      const last = lastFetch.get(key) ?? 0;
      if (Date.now() - last < MIN_GAP_MS) {
        return;
      }
      const p = refreshDay(source, store, key)
        .then(() => {
          lastFetch.set(key, Date.now());
          emit();
        })
        .finally(() => inFlight.delete(key));
      inFlight.set(key, p);
      return p;
    },
    [connected, availability, source, store, emit, inFlight, lastFetch],
  );

  const connect = useCallback(async () => {
    await source.requestAccess();
    setConnected(store);
    setConn(true);
    lastFetch.clear();
    await refreshDay(source, store, dayKey(now()));
    emit();
  }, [source, store, now, emit, lastFetch]);

  // Refresh today whenever the app comes back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        lastFetch.clear();
        refresh(dayKey(now()));
      }
    });
    return () => sub.remove();
  }, [refresh, now, lastFetch]);

  const value = useMemo<HealthRuntime>(
    () => ({
      source,
      availability,
      connected,
      connect,
      refresh,
      notify: emit,
      version: version.current,
      subscribe: l => {
        listeners.add(l);
        return () => {
          listeners.delete(l);
        };
      },
    }),
    [source, availability, connected, connect, refresh, listeners, emit],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function useRuntime(): HealthRuntime {
  const rt = useContext(Ctx);
  if (!rt) {
    throw new Error('Health hooks need a HealthProvider');
  }
  return rt;
}

export function useHealthAccess(): {
  status: HealthStatus;
  connect(): Promise<void>;
} {
  const rt = useRuntime();
  const status: HealthStatus =
    rt.availability === 'unavailable' || rt.availability === 'needs-install'
      ? rt.availability
      : rt.connected
      ? 'connected'
      : 'not-connected';
  return { status, connect: rt.connect };
}

/** A cached day; fetches it in the background when connected. */
export function useHealthDay(key: string): {
  day: HealthDay | null;
  status: HealthStatus;
} {
  const rt = useRuntime();
  const { store } = useHydrationDeps();
  const { status } = useHealthAccess();
  const raw = useSyncExternalStore(rt.subscribe, () =>
    store.getString(`health.day.${key}`),
  );
  useEffect(() => {
    rt.refresh(key);
  }, [rt, key]);
  const day = useMemo(
    () => (raw ? readDay(store, key) : null),
    // raw changes whenever the cached day changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [raw, key],
  );
  return { day, status };
}

/** Several days at once (oldest first), e.g. a week. */
export function useHealthDays(keys: string[]): (HealthDay | null)[] {
  const rt = useRuntime();
  const { store } = useHydrationDeps();
  const joined = keys.join();
  const snapshot = useSyncExternalStore(rt.subscribe, () =>
    keys.map(k => store.getString(`health.day.${k}`) ?? '').join('|'),
  );
  useEffect(() => {
    keys.forEach(k => rt.refresh(k));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rt, joined]);
  return useMemo(
    () => keys.map(k => readDay(store, k)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snapshot, joined],
  );
}

export function useActivitySettings(): ActivitySettings {
  const { store } = useHydrationDeps();
  const rt = useRuntime();
  const raw = useSyncExternalStore(rt.subscribe, () =>
    store.getString('activity.settings'),
  );
  return useMemo(
    () => loadActivitySettings(store),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [raw],
  );
}

/** Save goal changes and refresh every reader. */
export function useUpdateActivity(): (
  patch: Partial<ActivitySettings>,
) => void {
  const { store } = useHydrationDeps();
  const rt = useRuntime();
  return useCallback(
    patch => {
      saveActivitySettings(store, { ...loadActivitySettings(store), ...patch });
      rt.notify();
    },
    [store, rt],
  );
}

/** The source and whether it can be read right now (for other features). */
export function useHealthSource(): { source: HealthSource; ready: boolean } {
  const rt = useRuntime();
  return {
    source: rt.source,
    ready: rt.connected && rt.availability === 'available',
  };
}
