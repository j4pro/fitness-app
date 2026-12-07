import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  dayKey,
  remainingMl,
  totalForDay,
  weekDays,
  type WeekDay,
} from './day';
import { useHydrationDeps } from './HydrationContext';
import type { Permission } from './notifications';
import { planReminders } from './planner';
import {
  editDrink,
  logDrink,
  logDrinkAt,
  removeDrink,
  restoreDrink,
} from './replan';
import { getDay, loadSettings, saveSettings } from './repository';
import type { DrinkLog, HydrationSettings } from './types';

export interface WeekDayStatus extends WeekDay {
  pct: number | null;
  met: boolean;
}

export interface HydrationState {
  settings: HydrationSettings;
  todayKey: string;
  total: number;
  goal: number;
  remaining: number;
  logs: DrinkLog[];
  week: WeekDayStatus[];
  nextReminderAt: Date | null;
  permission: Permission;
  lastAdded: DrinkLog | null;
  add(ml: number): Promise<void>;
  /** Log a drink at a given time (e.g. a little earlier today). */
  addAt(ml: number, at: Date): Promise<void>;
  remove(id: string): Promise<void>;
  edit(id: string, ml: number): Promise<void>;
  restore(log: DrinkLog): Promise<void>;
  undoLast(): Promise<void>;
  updateSettings(s: HydrationSettings): Promise<void>;
  requestPermission(): Promise<void>;
}

export function useHydration(): HydrationState {
  const {
    store,
    now: clock,
    notifier,
    permission,
    sync,
    notifyAll,
    addListener,
  } = useHydrationDeps();
  const [, setVersion] = useState(0);
  const [now, setNow] = useState(clock);
  const [lastAdded, setLastAddedState] = useState<DrinkLog | null>(null);
  const lastAddedRef = useRef<DrinkLog | null>(null);
  const setLastAdded = useCallback((log: DrinkLog | null) => {
    lastAddedRef.current = log;
    setLastAddedState(log);
  }, []);
  const keyRef = useRef(dayKey(now));

  // Re-read storage and the clock whenever the provider says something changed.
  useEffect(
    () =>
      addListener(() => {
        const next = clock();
        const key = dayKey(next);
        if (key !== keyRef.current) {
          keyRef.current = key;
          setLastAdded(null);
        }
        setNow(next);
        setVersion(v => v + 1);
      }),
    [addListener, clock, setLastAdded],
  );

  const settings = loadSettings(store);
  const todayKey = dayKey(now);
  const today = getDay(store, todayKey);
  const goal = today?.goalMl ?? settings.goalMl;
  const total = totalForDay(today);

  const week = weekDays(now).map(d => {
    if (d.isFuture) {
      return { ...d, pct: null, met: false };
    }
    const rec = getDay(store, d.key);
    const dayGoal = rec?.goalMl ?? settings.goalMl;
    const pct = Math.round((totalForDay(rec) / dayGoal) * 100);
    return { ...d, pct, met: pct >= 100 };
  });

  const nextReminderAt = useMemo(() => {
    if (permission !== 'granted') {
      return null;
    }
    return (
      planReminders({ settings, today, now, daysAhead: 0 })[0]?.fireAt ?? null
    );
    // settings/today are re-read every render; `total` and `now` capture their changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    permission,
    total,
    now,
    settings.remindersEnabled,
    settings.intervalMin,
    settings.wakeEndMin,
  ]);

  return {
    settings,
    todayKey,
    total,
    goal,
    remaining: remainingMl(today, goal),
    logs: [...(today?.logs ?? [])].sort((a, b) => b.at - a.at),
    week,
    nextReminderAt,
    permission,
    lastAdded,
    async add(ml) {
      const log = await logDrink(store, ml, clock(), notifier);
      setLastAdded(log);
      notifyAll();
    },
    async remove(id) {
      await removeDrink(store, todayKey, id, clock(), notifier);
      if (lastAddedRef.current?.id === id) {
        setLastAdded(null);
      }
      notifyAll();
    },
    async addAt(ml, at) {
      const log = await logDrinkAt(store, ml, at, clock(), notifier);
      setLastAdded(log);
      notifyAll();
    },
    async edit(id, ml) {
      await editDrink(store, todayKey, id, ml, clock(), notifier);
      notifyAll();
    },
    async restore(log) {
      await restoreDrink(store, log, clock(), notifier);
      notifyAll();
    },
    async undoLast() {
      const last = lastAddedRef.current;
      if (last) {
        await removeDrink(
          store,
          dayKey(new Date(last.at)),
          last.id,
          clock(),
          notifier,
        );
        setLastAdded(null);
        notifyAll();
      }
    },
    async updateSettings(s) {
      saveSettings(store, s, clock());
      await sync();
    },
    async requestPermission() {
      try {
        await notifier.requestPermission();
      } catch (e) {
        console.warn('Could not request notification permission', e);
      }
      await sync();
    },
  };
}
