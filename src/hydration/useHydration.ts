import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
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
  handleNotificationEvent,
  logDrink,
  removeDrink,
  replan,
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
  remove(id: string): Promise<void>;
  undoLast(): Promise<void>;
  updateSettings(s: HydrationSettings): Promise<void>;
  requestPermission(): Promise<void>;
}

// Every mounted hook re-reads storage when any of them writes.
const listeners = new Set<() => void>();
const notifyAll = () => listeners.forEach(l => l());

export function useHydration(): HydrationState {
  const { store, now: clock, notifier } = useHydrationDeps();
  const [, setVersion] = useState(0);
  const [now, setNow] = useState(clock);
  const [permission, setPermission] = useState<Permission>('undetermined');
  const [lastAdded, setLastAddedState] = useState<DrinkLog | null>(null);
  const lastAddedRef = useRef<DrinkLog | null>(null);
  const setLastAdded = useCallback((log: DrinkLog | null) => {
    lastAddedRef.current = log;
    setLastAddedState(log);
  }, []);
  const keyRef = useRef(dayKey(now));

  const refresh = useCallback(() => {
    setNow(clock());
    setVersion(v => v + 1);
  }, [clock]);

  const sync = useCallback(async () => {
    await replan(store, clock(), notifier);
    setPermission(await notifier.getPermission());
    refresh();
  }, [store, clock, notifier, refresh]);

  useEffect(() => {
    listeners.add(refresh);
    return () => {
      listeners.delete(refresh);
    };
  }, [refresh]);

  useEffect(() => {
    sync();
    const appState = AppState.addEventListener('change', s => {
      if (s === 'active') {
        sync();
      }
    });
    const timer = setInterval(() => {
      const key = dayKey(clock());
      if (key !== keyRef.current) {
        keyRef.current = key;
        setLastAdded(null);
        sync();
      } else {
        setNow(clock());
      }
    }, 60_000);
    const unsubscribe = notifier.subscribe?.(event =>
      handleNotificationEvent(event, store, clock(), notifier).then(notifyAll),
    );
    return () => {
      appState.remove();
      clearInterval(timer);
      unsubscribe?.();
    };
  }, [sync, clock, notifier, store, setLastAdded]);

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
      notifyAll();
    },
    async requestPermission() {
      await notifier.requestPermission();
      await sync();
    },
  };
}
