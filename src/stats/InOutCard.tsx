import React, { useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';
import { CompareChart } from '../components/charts/CompareChart';
import { Glass } from '../components/Glass';
import { Text } from '../components/Text';
import { dayEntries, dayTotals, subscribeFuel } from '../fuel/log';
import { useHealthDays } from '../health/HealthContext';
import { sum } from '../health/types';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { formatNumber } from '../hydration/units';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { space } = tokens;

/** "Calories in vs out": eaten (Fuel) against burned (Burn), last 7 days. */
export function InOutCard() {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const { store, now } = useHydrationDeps();
  useSyncExternalStore(subscribeFuel, () =>
    store.getString(`fuel.day.${dayKey(now())}`),
  );
  const keys = lastNDays(now(), 7);
  const health = useHealthDays(keys);
  const eaten = keys.map(k => dayTotals(dayEntries(store, k)).kcal);
  const burned = health.map(d =>
    d ? Math.round(sum(d.activeKcal) + d.restingKcal) : 0,
  );
  const hasData = eaten.some(Boolean) && burned.some(Boolean);
  const today = dayKey(now());
  return (
    <Glass style={styles.card}>
      <Text style={styles.title}>Calories in vs out</Text>
      {hasData ? (
        <CompareChart
          a={{ values: eaten, color: '#6E9A2C', label: 'Eaten' }}
          b={{ values: burned, color: '#D2452C', label: 'Burned' }}
          labels={keys.map(k =>
            k === today ? 'Today' : formatDayLabel(k).slice(0, 3),
          )}
          width={width - (space.l + 2) * 2 - space.l * 2 - 2}
          height={170}
          format={v => formatNumber(v)}
        />
      ) : (
        <Text style={styles.hint}>
          Log food in Fuel and connect your health data in Burn to compare what
          you eat with what you burn.
        </Text>
      )}
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  card: { padding: space.l, gap: space.s },
  title: { fontSize: 16, fontWeight: '800', color: color.charcoal },
  hint: { fontSize: 13, fontWeight: '500', lineHeight: 19, color: color.muted },
}));
