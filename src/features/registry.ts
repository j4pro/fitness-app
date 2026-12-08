import {
  DumbbellIcon,
  FlameIcon,
  ForkIcon,
  MoonIcon,
  StepsIcon,
} from '../components/icons';
import { weekDays } from '../hydration/day';
import type { KeyValueStore } from '../hydration/store';
import { hydrate } from './hydrate';
import type { FeatureDescriptor } from './types';

const soon = (f: Omit<FeatureDescriptor, 'status'>): FeatureDescriptor => ({
  ...f,
  status: 'soon',
});

/** Every feature, in display order. Adding a feature = one entry here. */
export const FEATURES: FeatureDescriptor[] = [
  hydrate,
  soon({
    id: 'move',
    name: 'Move',
    subtitle: 'Steps',
    colors: { from: '#FFC27A', to: '#D9682A' },
    Icon: StepsIcon,
  }),
  soon({
    id: 'burn',
    name: 'Burn',
    subtitle: 'Calories burned',
    colors: { from: '#FF9C7A', to: '#C23E27' },
    Icon: FlameIcon,
  }),
  soon({
    id: 'fuel',
    name: 'Fuel',
    subtitle: 'Food & calories',
    colors: { from: '#B9D46B', to: '#557D1C' },
    Icon: ForkIcon,
  }),
  soon({
    id: 'rest',
    name: 'Rest',
    subtitle: 'Sleep',
    colors: { from: '#A7AEF5', to: '#454CA0' },
    Icon: MoonIcon,
  }),
  soon({
    id: 'train',
    name: 'Train',
    subtitle: 'Workouts',
    colors: { from: '#7FD3E0', to: '#2B8597' },
    Icon: DumbbellIcon,
  }),
];

export const liveFeatures = () => FEATURES.filter(f => f.status === 'live');
export const featureById = (id: string) => FEATURES.find(f => f.id === id);

/** Goals hit this week (elapsed days) across features, as 0–100. */
export function weeklyScore(
  features: FeatureDescriptor[],
  store: KeyValueStore,
  now: Date,
): { score: number; hit: number; possible: number } {
  let hit = 0;
  let possible = 0;
  const days = weekDays(now).filter(d => !d.isFuture);
  for (const f of features) {
    for (const d of days) {
      const met = f.goalMet?.(store, d.key) ?? null;
      if (met !== null) {
        possible += 1;
        hit += met ? 1 : 0;
      }
    }
  }
  return {
    score: possible ? Math.round((hit / possible) * 100) : 0,
    hit,
    possible,
  };
}
