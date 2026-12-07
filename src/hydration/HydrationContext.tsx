import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { openHydrationTab } from '../navigation/navigationRef';
import { dayKey } from './day';
import {
  EventType,
  notifications,
  type Notifier,
  type Permission,
} from './notifications';
import { handleNotificationEvent, replanSafely } from './replan';
import { getAppStore, type KeyValueStore } from './store';

export interface HydrationDeps {
  store: KeyValueStore;
  now: () => Date;
  notifier: Notifier;
}

export interface HydrationRuntime extends HydrationDeps {
  permission: Permission;
  /** Re-plan reminders, refresh permission, then refresh every reader. */
  sync(): Promise<void>;
  /** Tell every mounted reader that storage changed. */
  notifyAll(): void;
  addListener(listener: () => void): () => void;
}

const Ctx = createContext<HydrationRuntime | null>(null);

/**
 * Owns the app-wide hydration side effects so they run once per app, not once
 * per screen: the foreground notification subscription, foreground re-sync,
 * the midnight rollover tick and opening the Hydration tab from a notification.
 */
export function HydrationProvider({
  value,
  onOpenFromNotification = openHydrationTab,
  children,
}: {
  value?: Partial<HydrationDeps>;
  onOpenFromNotification?: () => void;
  children: React.ReactNode;
}) {
  const deps = useMemo<HydrationDeps>(
    () => ({
      store: value?.store ?? getAppStore(),
      now: value?.now ?? (() => new Date()),
      notifier: value?.notifier ?? notifications,
    }),
    [value?.store, value?.now, value?.notifier],
  );
  const { store, now, notifier } = deps;
  const [permission, setPermission] = useState<Permission>('undetermined');
  const listeners = useRef(new Set<() => void>()).current;
  const openRef = useRef(onOpenFromNotification);
  openRef.current = onOpenFromNotification;

  const notifyAll = useCallback(() => listeners.forEach(l => l()), [listeners]);

  const sync = useCallback(async () => {
    await replanSafely(store, now(), notifier);
    try {
      setPermission(await notifier.getPermission());
    } catch (e) {
      console.warn('Could not read notification permission', e);
    }
    notifyAll();
  }, [store, now, notifier, notifyAll]);

  useEffect(() => {
    let dayRef = dayKey(now());
    sync();
    const appState = AppState.addEventListener('change', s => {
      if (s === 'active') {
        sync();
      }
    });
    const timer = setInterval(() => {
      const key = dayKey(now());
      if (key !== dayRef) {
        dayRef = key;
        sync();
      } else {
        notifyAll();
      }
    }, 60_000);
    const unsubscribe = notifier.subscribe?.(async event => {
      if (event.type === EventType.PRESS) {
        openRef.current();
        return;
      }
      try {
        await handleNotificationEvent(event, store, now(), notifier);
      } catch (e) {
        console.warn('Could not handle notification action', e);
      }
      notifyAll();
    });
    notifier
      .getInitialNotification?.()
      .then(initial => {
        if (initial?.pressActionId === 'default') {
          openRef.current();
        }
      })
      .catch(() => undefined);
    return () => {
      appState.remove();
      clearInterval(timer);
      unsubscribe?.();
    };
  }, [store, now, notifier, sync, notifyAll]);

  const runtime = useMemo<HydrationRuntime>(
    () => ({
      ...deps,
      permission,
      sync,
      notifyAll,
      addListener: listener => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    }),
    [deps, permission, sync, notifyAll, listeners],
  );

  return <Ctx.Provider value={runtime}>{children}</Ctx.Provider>;
}

export function useHydrationDeps(): HydrationRuntime {
  const runtime = useContext(Ctx);
  if (!runtime) {
    throw new Error('useHydrationDeps must be used inside <HydrationProvider>');
  }
  return runtime;
}
