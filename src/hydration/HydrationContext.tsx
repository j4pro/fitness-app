import React, { createContext, useContext, useMemo } from 'react';
import { notifications, type Notifier } from './notifications';
import { getAppStore, type KeyValueStore } from './store';

export interface HydrationDeps {
  store: KeyValueStore;
  now: () => Date;
  notifier: Notifier;
}

const Ctx = createContext<HydrationDeps | null>(null);

export function HydrationProvider({
  value,
  children,
}: {
  value?: Partial<HydrationDeps>;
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
  return <Ctx.Provider value={deps}>{children}</Ctx.Provider>;
}

export function useHydrationDeps(): HydrationDeps {
  const deps = useContext(Ctx);
  if (!deps) {
    throw new Error('useHydrationDeps must be used inside <HydrationProvider>');
  }
  return deps;
}
