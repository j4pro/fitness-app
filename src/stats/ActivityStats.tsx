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
import type { FeatureDescriptor } from '../features/types';
import { useActivitySettings, useHealthDays } from '../health/HealthContext';
import { daysInARow } from '../health/streak';
import { sum, type HealthDay } from '../health/types';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import type { Range } from '../hydration/screens/HistoryScreen';
import { formatNumber } from '../hydration/units';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { radius, space } = tokens;
const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

/** What Stats needs to know about a health-based feature. */
export interface ActivityConfig {
  feature: FeatureDescriptor;
  valueOf(day: HealthDay): number;
  goal(settings: { stepsGoal: number; activeGoal: number }): number;
  /** "steps", "cal" */
  unit: string;
  what: string;
}

export function ActivityStats({
  config,
  header,
  initialRange,
  rangeRequestAt,
}: {
  config: ActivityConfig;
  header: React.ReactNode;
  initialRange?: Range;
  rangeRequestAt?: number;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { store, now } = useHydrationDeps();
  const settings = useActivitySettings();
  const [range, setRange] = useState<Range>(initialRange ?? 'week');
  useEffect(() => {
    if (initialRange) {
      setRange(initialRange);
    }
  }, [initialRange, rangeRequestAt]);

  const f = config.feature;
  const goal = config.goal(settings);
  const keys = lastNDays(now(), range === 'week' ? 7 : 30);
  const days = useHealthDays(keys);
  const values = days.map(d => (d ? Math.round(config.valueOf(d)) : 0));
  const counted = days.filter(Boolean).length;
  const reached = days.filter(d => d && config.valueOf(d) >= goal).length;
  const avg = counted
    ? Math.round(values.reduce((a, b) => a + b, 0) / counted)
    : null;
  const bestIdx = counted ? values.indexOf(Math.max(...values)) : -1;
  const inARow = daysInARow(store, now(), f.goalMet!);
  const todayKey = dayKey(now());
  const chartW = width - (space.l + 2) * 2 - space.l * 2 - 2;
  const fmt = (v: number) =>
    config.unit === 'cal' ? `${formatNumber(v)} cal` : formatNumber(v);

  return (
    <View testID={`stats-${f.id}`} style={styles.screen}>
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
              k="Average a day"
              v={avg === null ? '–' : fmt(avg)}
              sub={`goal ${fmt(goal)}`}
            />
            <Tile
              k="Goal reached"
              v={`${reached} / ${counted}`}
              sub={range === 'week' ? 'days this week' : 'days this month'}
            />
            <Tile
              k="In a row"
              v={`${inARow} ${inARow === 1 ? 'day' : 'days'}`}
              sub="goal reached"
            />
            <Tile
              k="Best day"
              v={bestIdx >= 0 ? fmt(values[bestIdx]) : '–'}
              sub={bestIdx >= 0 ? formatDayLabel(keys[bestIdx]) : 'no data yet'}
            />
          </View>
        </FadeInUp>
        <FadeInUp delay={80}>
          <Glass style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>
                {range === 'week' ? 'Last 7 days' : 'Last 30 days'}
              </Text>
              <Text style={styles.cardSub}>{`${config.what} per day`}</Text>
            </View>
            {range === 'week' ? (
              <BarChart
                values={values}
                labels={keys.map(k =>
                  k === todayKey ? 'Today' : formatDayLabel(k).slice(0, 3),
                )}
                from={f.colors.from}
                to={f.colors.to}
                width={chartW}
                height={170}
                goal={goal}
                activeIndex={values.length - 1}
                format={fmt}
              />
            ) : (
              <AreaChart
                values={values}
                labels={keys.map(k => String(Number(k.slice(8))))}
                color={f.colors.to}
                width={chartW}
                height={170}
                format={fmt}
              />
            )}
            <Text style={styles.hint}>
              {range === 'week'
                ? `Taller bar = more ${config.what} that day. The line is your goal.`
                : 'Tap the line to see any day.'}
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

export const moveStats = (feature: FeatureDescriptor): ActivityConfig => ({
  feature,
  valueOf: d => sum(d.steps),
  goal: s => s.stepsGoal,
  unit: 'steps',
  what: 'steps',
});

export const burnStats = (feature: FeatureDescriptor): ActivityConfig => ({
  feature,
  valueOf: d => sum(d.activeKcal),
  goal: s => s.activeGoal,
  unit: 'cal',
  what: 'calories from moving',
});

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
  cardSub: {
    fontSize: 13,
    fontWeight: '600',
    color: color.muted,
    flexShrink: 1,
    textAlign: 'right',
  },
  hint: {
    fontSize: 13,
    fontWeight: '500',
    color: color.muted,
    marginTop: space.s,
  },
}));
