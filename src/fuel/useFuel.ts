import { useMemo, useSyncExternalStore } from 'react';
import { useHealthDay } from '../health/HealthContext';
import { sum } from '../health/types';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { useProfile } from '../profile/profile';
import {
  dayEntries,
  dayTotals,
  subscribeFuel,
  type Entry,
  type Nutrients,
} from './log';
import { dailyTarget, type Target } from './targets';

export interface FuelDay {
  entries: Entry[];
  eaten: Nutrients;
  target: Target | null;
  /** Calories from moving today (Burn), added to the budget. */
  moving: number;
  /** target − eaten + moving; null without a target. */
  left: number | null;
}

/** Everything Fuel shows for one day; re-renders on any food change. */
export function useFuelDay(key: string): FuelDay {
  const { store, now } = useHydrationDeps();
  const raw = useSyncExternalStore(subscribeFuel, () =>
    store.getString(`fuel.day.${key}`),
  );
  const { body } = useProfile();
  const { day } = useHealthDay(key);
  const moving = Math.round(day ? sum(day.activeKcal) : 0);
  return useMemo(() => {
    const entries = dayEntries(store, key);
    const eaten = dayTotals(entries);
    const target = body ? dailyTarget(body, now()) : null;
    return {
      entries,
      eaten,
      target,
      moving,
      left: target ? Math.round(target.kcal - eaten.kcal + moving) : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw, body, moving, key]);
}
