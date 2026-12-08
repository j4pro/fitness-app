import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackHeader } from '../../components/BackHeader';
import { Glass } from '../../components/Glass';
import { ScreenBackground } from '../../components/ScreenBackground';
import { Segment } from '../../components/Segment';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles } from '../../theme/theme';
import { TAB_BAR_SPACE } from '../../navigation/FloatingTabBar';
import { AreaChart } from '../../components/charts/AreaChart';
import { BarChart } from '../../components/charts/BarChart';
import { hydrate } from '../../features/hydrate';
import { MonthCalendar } from '../components/MonthCalendar';
import { dayKey } from '../day';
import {
  formatDayLabel,
  historyDays,
  historyStats,
  lastNDays,
  monthGrid,
} from '../history';
import { useHydrationDeps } from '../HydrationContext';
import { loadSettings } from '../repository';
import { formatAmount } from '../units';
import { useHydration } from '../useHydration';

const { radius, space, font } = tokens;
const RANGES: { key: Range; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
];
export type Range = 'week' | 'month';

interface Props {
  /** Omitted when shown as the Stats tab. */
  onBack?(): void;
  onOpenDay(key: string): void;
  initialRange?: Range;
  /** Changes on every request, so the same range can be re-applied. */
  rangeRequestAt?: number;
  /** Replaces the title area (Stats puts its score header here). */
  header?: React.ReactNode;
}

export function HistoryScreen({
  onBack,
  onOpenDay,
  initialRange,
  rangeRequestAt,
  header,
}: Props) {
  const styles = useStyles();
  useHydration(); // re-render when drinks change anywhere
  const { store, now } = useHydrationDeps();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<Range>(initialRange ?? 'week');
  // Opening Stats again in a given mode (Week/Month on the Water tab) switches to it.
  useEffect(() => {
    if (initialRange) {
      setRange(initialRange);
    }
  }, [initialRange, rangeRequestAt]);
  const today = now();
  const todayKey = dayKey(today);
  const [cursor, setCursor] = useState({
    y: today.getFullYear(),
    m: today.getMonth(),
  });
  const settings = loadSettings(store);
  const unit = settings.unit;

  const statKeys =
    range === 'week'
      ? lastNDays(today, 7)
      : (monthGrid(today.getFullYear(), today.getMonth()).filter(
          Boolean,
        ) as string[]);
  const stats = historyStats(store, settings, today, statKeys);
  const chartDays = historyDays(
    store,
    lastNDays(today, range === 'week' ? 7 : 30),
    settings,
  );
  const calKeys = monthGrid(cursor.y, cursor.m).filter(Boolean) as string[];
  const calDays = useMemo(
    () =>
      Object.fromEntries(
        historyDays(store, calKeys, settings).map(d => [d.key, d]),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, cursor.y, cursor.m, stats.average, settings.goalMl],
  );
  const canNextMonth =
    cursor.y < today.getFullYear() ||
    (cursor.y === today.getFullYear() && cursor.m < today.getMonth());
  const shiftMonth = (d: number) =>
    setCursor(c => {
      const dt = new Date(c.y, c.m + d, 1);
      return { y: dt.getFullYear(), m: dt.getMonth() };
    });
  const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
  const chartWidth = width - (space.l + 2) * 2 - space.m * 2 - 2;

  return (
    <View testID="history-screen" style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + (header ? TAB_BAR_SPACE + 12 : 40),
          },
        ]}
      >
        {header ?? <BackHeader title="History" onBack={() => onBack?.()} />}

        <Segment<Range>
          idPrefix="range"
          fill
          options={RANGES}
          value={range}
          onChange={setRange}
        />

        <View style={styles.stats}>
          <Stat
            k="Average a day"
            v={stats.average === null ? '–' : formatAmount(stats.average, unit)}
            sub={`goal ${formatAmount(settings.goalMl, unit)}`}
          />
          <Stat
            k="Goal reached"
            v={`${stats.goalMet} / ${stats.counted}`}
            sub={range === 'week' ? 'days this week' : 'days this month'}
          />
          <Stat
            k="In a row"
            v={days(stats.streak)}
            sub={`longest: ${days(stats.bestStreak)}`}
          />
          <Stat
            k="Best day"
            v={stats.best ? formatAmount(stats.best.total, unit) : '–'}
            sub={stats.best ? formatDayLabel(stats.best.key) : 'no data yet'}
          />
        </View>

        <Glass style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>
              {range === 'week' ? 'Last 7 days' : 'Last 30 days'}
            </Text>
            <Text style={styles.cardSub}>water per day</Text>
          </View>
          {range === 'week' ? (
            <BarChart
              values={chartDays.map(d => d.total)}
              labels={chartDays.map(d =>
                d.key === todayKey
                  ? 'Today'
                  : formatDayLabel(d.key).slice(0, 3),
              )}
              from={hydrate.colors.from}
              to={hydrate.colors.to}
              width={chartWidth}
              height={170}
              goal={settings.goalMl}
              activeIndex={chartDays.length - 1}
              format={v => formatAmount(v, unit)}
            />
          ) : (
            <AreaChart
              values={chartDays.map(d => d.total)}
              labels={chartDays.map(d => String(Number(d.key.slice(8))))}
              color={hydrate.colors.to}
              width={chartWidth}
              height={170}
              format={v => formatAmount(v, unit)}
            />
          )}
          <Text style={styles.hint}>
            {range === 'week'
              ? 'Taller bar = more water that day. The line is your goal.'
              : 'Tap the line to see any day.'}
          </Text>
        </Glass>

        <Glass style={styles.card}>
          <MonthCalendar
            year={cursor.y}
            month0={cursor.m}
            days={calDays}
            todayKey={todayKey}
            canNext={canNextMonth}
            onPrev={() => shiftMonth(-1)}
            onNext={() => shiftMonth(1)}
            onOpenDay={onOpenDay}
          />
        </Glass>
      </ScrollView>
    </View>
  );
}

function Stat({ k, v, sub }: { k: string; v: string; sub: string }) {
  const styles = useStyles();
  return (
    <Glass style={styles.stat}>
      <Text style={styles.statK}>{k}</Text>
      <Text style={styles.statV}>{v}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  hint: {
    fontSize: 13,
    fontWeight: '500',
    color: color.muted,
    marginTop: space.s,
  },
  tabHead: { gap: space.m },
  tabTitle: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
    marginTop: space.s,
  },
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.m },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  stat: {
    width: '48.5%',
    paddingHorizontal: space.m,
    paddingVertical: space.m - 1,
    borderRadius: radius.card,
  },
  statK: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    color: color.tabInactive,
  },
  statV: {
    fontSize: 21,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.5,
    marginTop: 3,
  },
  statSub: { fontSize: 11.5, fontWeight: '600', color: color.muted },
  card: { padding: space.m },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.xs,
  },
  cardTitle: {
    fontSize: font.body - 1,
    fontWeight: '800',
    color: color.charcoal,
  },
  cardSub: { fontSize: 11.5, fontWeight: '600', color: color.muted },
}));
