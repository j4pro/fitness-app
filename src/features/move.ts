import { StepsIcon } from '../components/icons';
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

export const move: FeatureDescriptor = {
  id: 'move',
  name: 'Move',
  subtitle: 'Steps',
  colors: { from: '#FFC27A', to: '#D9682A' },
  Icon: StepsIcon,
  status: 'live',
  route: 'Move',
  useToday() {
    const { now } = useHydrationDeps();
    const { day } = useHealthDay(dayKey(now()));
    const { stepsGoal } = useActivitySettings();
    const steps = day ? sum(day.steps) : null;
    return {
      value: steps === null ? '—' : formatNumber(steps),
      caption: `of ${formatNumber(stepsGoal)} steps`,
      progress: steps === null ? null : Math.min(1, steps / stepsGoal),
    };
  },
  useSpark() {
    const { now } = useHydrationDeps();
    return useHealthDays(lastNDays(now(), 7)).map(d => (d ? sum(d.steps) : 0));
  },
  goalMet(store, key) {
    const day = readDay(store, key);
    return day ? sum(day.steps) >= loadActivitySettings(store).stepsGoal : null;
  },
};
