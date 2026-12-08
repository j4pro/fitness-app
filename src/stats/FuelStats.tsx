import React, { useEffect, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeInUp } from '../components/Animated';
import { AreaChart } from '../components/charts/AreaChart';
import { BarChart } from '../components/charts/BarChart';
import { Glass } from '../components/Glass';
import { ScreenBackground } from '../components/ScreenBackground';
import { Segment } from '../components/Segment';
import { Text } from '../components/Text';
import { fuel, fuelOnTarget } from '../features/fuel';
import { dayEntries, dayTotals, subscribeFuel } from '../fuel/log';
import { dailyTarget } from '../fuel/targets';
import { useHealthDays } from '../health/HealthContext';
import { sum } from '../health/types';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import type { Range } from '../hydration/screens/HistoryScreen';
import { formatNumber } from '../hydration/units';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { useProfile } from '../profile/profile';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { useSyncExternalStore } from 'react';

const { radius, space } = tokens;
const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

export function FuelStats({
  header,
  initialRange,
  rangeRequestAt,
}: {
  header: React.ReactNode;
  initialRange?: Range;
  rangeRequestAt?: number;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { store, now } = useHydrationDeps();
  useSyncExternalStore(subscribeFuel, () =>
    store.getString(`fuel.day.${dayKey(now())}`),
  );
  const { body } = useProfile();
  const [range, setRange] = useState<Range>(initialRange ?? 'week');
  useEffect(() => {
    if (initialRange) {
      setRange(initialRange);
    }
  }, [initialRange, rangeRequestAt]);

  const keys = lastNDays(now(), range === 'week' ? 7 : 30);
  const health = useHealthDays(keys);
  const target = body ? dailyTarget(body, now()) : null;
  const totals = keys.map(k => dayTotals(dayEntries(store, k)));
  const kcal = totals.map(t => t.kcal);
  const logged = totals.filter(t => t.kcal > 0);
  const avg = (f: (t: (typeof totals)[number]) => number) =>
    logged.length
      ? Math.round(logged.reduce((a, t) => a + f(t), 0) / logged.length)
      : null;
  const onTarget = target
    ? keys.filter(
        (k, i) =>
          totals[i].kcal > 0 &&
          fuelOnTarget(
            totals[i].kcal,
            target.kcal + (health[i] ? sum(health[i]!.activeKcal) : 0),
          ),
      ).length
    : 0;
  const chartW = width - (space.l + 2) * 2 - space.l * 2 - 2;
  const todayKey = dayKey(now());
  const avgKcal = avg(t => t.kcal);
  const avgProtein = avg(t => t.protein);

  return (
    <View testID="stats-fuel" style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + TAB_BAR_SPACE + space.m,
          },
        ]}
      >
        {header}
        <Segment<Range>
          idPrefix="range"
          fill
          options={RANGES}
          value={range}
          onChange={setRange}
        />
        <FadeInUp delay={0}>
          <View style={styles.tiles}>
            <Tile
              k="Calories a day"
              v={avgKcal === null ? '–' : formatNumber(avgKcal)}
              sub={
                target ? `target ${formatNumber(target.kcal)}` : 'no target yet'
              }
            />
            <Tile
              k="Protein a day"
              v={avgProtein === null ? '–' : `${avgProtein} g`}
              sub={target ? `target ${target.protein} g` : 'no target yet'}
            />
            <Tile
              k="On target"
              v={`${onTarget} / ${logged.length}`}
              sub="days logged"
            />
            <Tile
              k="Days logged"
              v={`${logged.length}`}
              sub={range === 'week' ? 'of 7' : 'of 30'}
            />
          </View>
        </FadeInUp>
        <FadeInUp delay={80}>
          <Glass style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>
                {range === 'week' ? 'Last 7 days' : 'Last 30 days'}
              </Text>
              <Text style={styles.cardSub}>calories eaten</Text>
            </View>
            {range === 'week' ? (
              <BarChart
                values={kcal}
                labels={keys.map(k =>
                  k === todayKey ? 'Today' : formatDayLabel(k).slice(0, 3),
                )}
                from={fuel.colors.from}
                to={fuel.colors.to}
                width={chartW}
                height={170}
                goal={target?.kcal}
                activeIndex={kcal.length - 1}
                format={v => `${formatNumber(v)} cal`}
              />
            ) : (
              <AreaChart
                values={kcal}
                labels={keys.map(k => String(Number(k.slice(8))))}
                color={fuel.colors.to}
                width={chartW}
                height={170}
                format={v => `${formatNumber(v)} cal`}
              />
            )}
            <Text style={styles.hint}>
              {target
                ? 'The line is your daily target.'
                : 'Set up Fuel to see your target here.'}
            </Text>
          </Glass>
        </FadeInUp>
      </ScrollView>
    </View>
  );
}

function Tile({ k, v, sub }: { k: string; v: string; sub: string }) {
  const styles = useStyles();
  return (
    <Glass style={styles.tile}>
      <Text style={styles.tileK}>{k}</Text>
      <Text style={styles.tileV}>{v}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s + 2 },
  tile: { width: '48.4%', padding: space.m + 2, borderRadius: radius.tile + 4 },
  tileK: { fontSize: 13, fontWeight: '600', color: color.muted },
  tileV: {
    fontSize: 22,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: 2,
  },
  tileSub: { fontSize: 13, fontWeight: '600', color: color.muted },
  card: { padding: space.l },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.s,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: color.charcoal },
  cardSub: { fontSize: 13, fontWeight: '600', color: color.muted },
  hint: {
    fontSize: 13,
    fontWeight: '500',
    color: color.muted,
    marginTop: space.s,
  },
}));
