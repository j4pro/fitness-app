import { useEffect, useState } from 'react';
import { historyDays, type HistoryDay } from './history';
import { useHydrationDeps } from './HydrationContext';
import { editDrink, logDrinkAt, removeDrink, restoreDrink } from './replan';
import { getDay, loadSettings } from './repository';
import type { DrinkLog, HydrationSettings } from './types';

export interface HydrationDayState {
  day: HistoryDay;
  logs: DrinkLog[];
  settings: HydrationSettings;
  add(ml: number, at: Date): Promise<void>;
  edit(id: string, ml: number): Promise<void>;
  remove(id: string): Promise<void>;
  restore(log: DrinkLog): Promise<void>;
}

/** Read and edit any single day (today or a past one). */
export function useHydrationDay(key: string): HydrationDayState {
  const { store, now, notifier, addListener, notifyAll } = useHydrationDeps();
  const [, setVersion] = useState(0);
  useEffect(() => addListener(() => setVersion(v => v + 1)), [addListener]);

  const settings = loadSettings(store);
  const [day] = historyDays(store, [key], settings);
  const logs = [...(getDay(store, key)?.logs ?? [])].sort(
    (a, b) => b.at - a.at,
  );
  const after = async (p: Promise<unknown>) => {
    await p;
    notifyAll();
  };
  return {
    day,
    logs,
    settings,
    add: (ml, at) => after(logDrinkAt(store, ml, at, now(), notifier)),
    edit: (id, ml) => after(editDrink(store, key, id, ml, now(), notifier)),
    remove: id => after(removeDrink(store, key, id, now(), notifier)),
    restore: log => after(restoreDrink(store, log, now(), notifier)),
  };
}
