import { FlameIcon } from '../components/icons';
import { loadActivitySettings, readDay } from '../health/cache';
import {
  useActivitySettings,
  useHealthDay,
  useHealthDays,
} from '../health/HealthContext';
import { sum } from '../health/types';
import { dayKey } from '../hydration/day';
import { lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { formatNumber } from '../hydration/units';
import type { FeatureDescriptor } from './types';

export const burn: FeatureDescriptor = {
  id: 'burn',
  name: 'Burn',
  subtitle: 'Calories burned',
  colors: { from: '#FF9C7A', to: '#C23E27' },
  Icon: FlameIcon,
  status: 'live',
  route: 'Burn',
  useToday() {
    const { now } = useHydrationDeps();
    const { day } = useHealthDay(dayKey(now()));
    const { activeGoal } = useActivitySettings();
    const active = day ? sum(day.activeKcal) : null;
    const total = day ? Math.round(active! + day.restingKcal) : null;
    return {
      value: total === null ? '—' : formatNumber(total),
      unit: 'cal',
      caption:
        active === null
          ? 'calories burned'
          : `${formatNumber(Math.round(active))} of ${formatNumber(
              activeGoal,
            )} from moving`,
      progress: active === null ? null : Math.min(1, active / activeGoal),
    };
  },
  useSpark() {
    const { now } = useHydrationDeps();
    return useHealthDays(lastNDays(now(), 7)).map(d =>
      d ? sum(d.activeKcal) : 0,
    );
  },
  goalMet(store, key) {
    const day = readDay(store, key);
    return day
      ? sum(day.activeKcal) >= loadActivitySettings(store).activeGoal
      : null;
  },
};
