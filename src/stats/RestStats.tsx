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
import { rest } from '../features/rest';
import { daysInARow } from '../health/streak';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import type { Range } from '../hydration/screens/HistoryScreen';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { formatSleep, RATINGS } from '../rest/sleep';
import { useNights, useRestSettings } from '../rest/useRest';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { radius, space } = tokens;
const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];

export function RestStats({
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
  const { goalMin } = useRestSettings();
  const [range, setRange] = useState<Range>(initialRange ?? 'week');
  useEffect(() => {
    if (initialRange) {
      setRange(initialRange);
    }
  }, [initialRange, rangeRequestAt]);
  const keys = lastNDays(now(), range === 'week' ? 7 : 30);
  const nights = useNights(keys);
  const got = nights.filter(Boolean) as NonNullable<(typeof nights)[number]>[];
  const avg = got.length
    ? Math.round(got.reduce((a, n) => a + n.minutes, 0) / got.length)
    : null;
  const reached = got.filter(n => n.minutes >= goalMin).length;
  const best = got.length ? Math.max(...got.map(n => n.minutes)) : null;
  const rated = got.filter(n => n.rating);
  const mood = rated.length
    ? RATINGS[
        Math.round(rated.reduce((a, n) => a + n.rating!, 0) / rated.length) - 1
      ]
    : null;
  const inARow = daysInARow(store, now(), rest.goalMet!);
  const hours = nights.map(n =>
    n ? Math.round((n.minutes / 60) * 10) / 10 : 0,
  );
  const today = dayKey(now());
  const chartW = width - (space.l + 2) * 2 - space.l * 2 - 2;

  return (
    <View testID="stats-rest" style={styles.screen}>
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
              k="Sleep a night"
              v={avg === null ? '–' : formatSleep(avg)}
              sub={`goal ${formatSleep(goalMin)}`}
            />
            <Tile
              k="Goal reached"
              v={`${reached} / ${got.length}`}
              sub="nights"
            />
            <Tile
              k="In a row"
              v={`${inARow} ${inARow === 1 ? 'night' : 'nights'}`}
              sub="goal reached"
            />
            <Tile
              k={mood ? 'Usually feels' : 'Longest night'}
              v={
                mood
                  ? `${mood.emoji} ${mood.label}`
                  : best === null
                  ? '–'
                  : formatSleep(best)
              }
              sub={mood ? 'from your ratings' : 'this period'}
            />
          </View>
        </FadeInUp>
        <FadeInUp delay={80}>
          <Glass style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>
                {range === 'week' ? 'Last 7 nights' : 'Last 30 nights'}
              </Text>
              <Text style={styles.cardSub}>hours asleep</Text>
            </View>
            {range === 'week' ? (
              <BarChart
                values={hours}
                labels={keys.map(k =>
                  k === today ? 'Today' : formatDayLabel(k).slice(0, 3),
                )}
                from={rest.colors.from}
                to={rest.colors.to}
                width={chartW}
                height={170}
                goal={goalMin / 60}
                activeIndex={hours.length - 1}
                format={v => formatSleep(Math.round(v * 60))}
              />
            ) : (
              <AreaChart
                values={hours}
                labels={keys.map(k => String(Number(k.slice(8))))}
                color={rest.colors.to}
                width={chartW}
                height={170}
                format={v => formatSleep(Math.round(v * 60))}
              />
            )}
            <Text style={styles.hint}>
              Each bar is the night before that day. The line is your goal.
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
