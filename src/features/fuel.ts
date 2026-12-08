import { ForkIcon } from '../components/icons';
import { dayEntries, dayTotals } from '../fuel/log';
import { dailyTarget } from '../fuel/targets';
import { useFuelDay } from '../fuel/useFuel';
import { readDay } from '../health/cache';
import { sum } from '../health/types';
import { dayKey, addDays } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { formatNumber } from '../hydration/units';
import { loadProfile } from '../profile/profile';
import type { FeatureDescriptor } from './types';

/** Eaten within 90–110 % of the day's budget (target + calories from moving). */
export function fuelOnTarget(eaten: number, budget: number) {
  return eaten >= budget * 0.9 && eaten <= budget * 1.1;
}

export const fuel: FeatureDescriptor = {
  id: 'fuel',
  name: 'Fuel',
  subtitle: 'Food & calories',
  colors: { from: '#B9D46B', to: '#557D1C' },
  Icon: ForkIcon,
  status: 'live',
  route: 'Fuel',
  useToday() {
    const { now } = useHydrationDeps();
    const d = useFuelDay(dayKey(now()));
    if (!d.target) {
      return { value: '—', caption: 'set your target', progress: null };
    }
    const budget = d.target.kcal + d.moving;
    return {
      value: formatNumber(d.eaten.kcal),
      unit: 'cal',
      caption: `${formatNumber(Math.max(0, d.left ?? 0))} left`,
      progress: budget ? Math.min(1, d.eaten.kcal / budget) : 0,
    };
  },
  useSpark() {
    const { store, now } = useHydrationDeps();
    useFuelDay(dayKey(now())); // re-render on food changes
    return Array.from(
      { length: 7 },
      (_, i) =>
        dayTotals(dayEntries(store, dayKey(addDays(now(), i - 6)))).kcal,
    );
  },
  goalMet(store, key) {
    const entries = dayEntries(store, key);
    const body = loadProfile(store).body;
    if (!entries.length || !body) {
      return null;
    }
    const t = dailyTarget(body, new Date());
    if (!t) {
      return null;
    }
    const day = readDay(store, key);
    const budget = t.kcal + (day ? sum(day.activeKcal) : 0);
    return fuelOnTarget(dayTotals(entries).kcal, budget);
  },
};
