import { DropIcon } from '../components/icons';
import { lastNDays, historyDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { getDay, loadSettings } from '../hydration/repository';
import { totalForDay } from '../hydration/day';
import { useHydration } from '../hydration/useHydration';
import { formatAmount } from '../hydration/units';
import type { FeatureDescriptor } from './types';

export const hydrate: FeatureDescriptor = {
  id: 'hydrate',
  name: 'Hydrate',
  subtitle: 'Water',
  colors: { from: '#2FB57A', to: '#1F7A52' },
  Icon: DropIcon,
  status: 'live',
  route: 'Hydrate',
  useToday() {
    const h = useHydration();
    const unit = h.settings.unit;
    return {
      value: formatAmount(h.total, unit),
      caption: `of ${formatAmount(h.goal, unit)}`,
      progress: h.goal ? Math.min(1, h.total / h.goal) : 0,
    };
  },
  useSpark() {
    useHydration(); // re-render when drinks change
    const { store, now } = useHydrationDeps();
    return historyDays(store, lastNDays(now(), 7), loadSettings(store)).map(
      d => d.total,
    );
  },
  goalMet(store, key) {
    const rec = getDay(store, key);
    const goal = rec?.goalMl ?? loadSettings(store).goalMl;
    return totalForDay(rec) >= goal;
  },
};
