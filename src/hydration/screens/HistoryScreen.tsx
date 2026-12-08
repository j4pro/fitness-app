import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackHeader } from '../../components/BackHeader';
import { Glass } from '../../components/Glass';
import { ScreenBackground } from '../../components/ScreenBackground';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles } from '../../theme/theme';
import { TAB_BAR_SPACE } from '../../navigation/FloatingTabBar';
import { DailyBars } from '../components/DailyBars';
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
export type Range = 'week' | 'month';

interface Props {
  /** Omitted when shown as the Stats tab. */
  onBack?(): void;
  onOpenDay(key: string): void;
  initialRange?: Range;
}

export function HistoryScreen({ onBack, onOpenDay, initialRange }: Props) {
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
  }, [initialRange]);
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
            paddingBottom: insets.bottom + (onBack ? 40 : TAB_BAR_SPACE + 12),
          },
        ]}
      >
        {onBack ? (
          <BackHeader title="History" onBack={onBack} />
        ) : (
          <Text style={styles.tabTitle}>Stats</Text>
        )}

        <View style={styles.seg}>
          {(['week', 'month'] as Range[]).map(r => (
            <Pressable
              key={r}
              testID={`range-${r}`}
              accessibilityRole="button"
              accessibilityState={{ selected: range === r }}
              onPress={() => setRange(r)}
              style={[styles.segItem, range === r && styles.segOn]}
            >
              <Text style={[styles.segText, range === r && styles.segTextOn]}>
                {r === 'week' ? 'Week' : 'Month'}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.stats}>
          <Stat
            k="DAILY AVERAGE"
            v={stats.average === null ? '–' : formatAmount(stats.average, unit)}
            sub={`goal ${formatAmount(settings.goalMl, unit)}`}
          />
          <Stat
            k="GOAL MET"
            v={`${stats.goalMet} / ${stats.counted}`}
            sub={range === 'week' ? 'days this week' : 'days this month'}
          />
          <Stat
            k="STREAK"
            v={days(stats.streak)}
            sub={`best: ${days(stats.bestStreak)}`}
          />
          <Stat
            k="BEST DAY"
            v={stats.best ? formatAmount(stats.best.total, unit) : '–'}
            sub={stats.best ? formatDayLabel(stats.best.key) : 'no data yet'}
          />
        </View>

        <Glass style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>
              {range === 'week' ? 'Last 7 days' : 'Last 30 days'}
            </Text>
            <Text style={styles.cardSub}>{`${unit} per day`}</Text>
          </View>
          <DailyBars
            days={chartDays}
            goal={settings.goalMl}
            unit={unit}
            width={chartWidth}
            todayKey={todayKey}
          />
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
  tabTitle: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
    marginTop: space.s,
  },
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.m },
  seg: {
    flexDirection: 'row',
    backgroundColor: color.track,
    borderRadius: radius.md + 2,
    padding: 3,
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.s,
    borderRadius: radius.md,
  },
  segOn: { backgroundColor: color.accent },
  segText: { fontSize: font.small + 1, fontWeight: '700', color: color.muted },
  segTextOn: { color: color.onAccent },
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
