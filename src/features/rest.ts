import { MoonIcon } from '../components/icons';
import { dayKey } from '../hydration/day';
import { lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { formatSleep, loadRestSettings, nightFor } from '../rest/sleep';
import { useNight, useNights, useRestSettings } from '../rest/useRest';
import type { FeatureDescriptor } from './types';

export const rest: FeatureDescriptor = {
  id: 'rest',
  name: 'Rest',
  subtitle: 'Sleep',
  colors: { from: '#A7AEF5', to: '#454CA0' },
  Icon: MoonIcon,
  status: 'live',
  route: 'Rest',
  useToday() {
    const { now } = useHydrationDeps();
    const night = useNight(dayKey(now()));
    const { goalMin } = useRestSettings();
    return night
      ? {
          value: formatSleep(night.minutes),
          caption: `last night · goal ${formatSleep(goalMin)}`,
          progress: Math.min(1, night.minutes / goalMin),
        }
      : { value: '—', caption: 'log last night', progress: null };
  },
  useSpark() {
    const { now } = useHydrationDeps();
    return useNights(lastNDays(now(), 7)).map(n => (n ? n.minutes : 0));
  },
  goalMet(store, key) {
    const n = nightFor(store, key);
    return n ? n.minutes >= loadRestSettings(store).goalMin : null;
  },
};
