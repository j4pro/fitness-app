import React from 'react';
import { Pressable, View } from 'react-native';
import { SpringPressable } from '../../components/Animated';
import { Glass } from '../../components/Glass';
import { ChartIcon } from '../../components/icons';
import { Text } from '../../components/Text';
import { makeStyles, useColors } from '../../theme/theme';
import { tokens } from '../../theme/tokens';
import type { WeekDayStatus } from '../useHydration';

const { radius, space, font } = tokens;
const BAR_H = 86;
const MIN_H = 7;

interface Props {
  days: WeekDayStatus[];
  onOpenDay?(key: string): void;
  onOpenHistory?(): void;
}

/** "This week" as bars: goal met = green, today = amber, others muted. */
export function WeekBars({ days, onOpenDay, onOpenHistory }: Props) {
  const styles = useStyles();
  const color = useColors();
  const elapsed = days.filter(d => !d.isFuture).length;
  const met = days.filter(d => !d.isFuture && d.met).length;

  const fillFor = (d: WeekDayStatus) =>
    d.isFuture
      ? color.track
      : d.met
      ? color.accent
      : d.isToday
      ? color.amber
      : color.waterPale;

  return (
    <Glass style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.title}>This week</Text>
          <Text style={styles.sub}>{`${met} of ${elapsed} ${
            elapsed === 1 ? 'goal' : 'goals'
          } met`}</Text>
        </View>
        <SpringPressable
          testID="open-history"
          accessibilityRole="button"
          accessibilityLabel="Open history"
          hitSlop={8}
          onPress={onOpenHistory}
          style={styles.pill}
        >
          <ChartIcon color={color.accentDeep} />
          <Text style={styles.pillText}>History</Text>
        </SpringPressable>
      </View>
      <View style={styles.bars}>
        {days.map(d => {
          const pct = Math.min(100, Math.max(0, d.pct ?? 0));
          const h = d.isFuture ? MIN_H : Math.max(MIN_H, (BAR_H * pct) / 100);
          return (
            <Pressable
              key={d.key}
              testID={`week-${d.key}`}
              disabled={d.isFuture}
              onPress={() => onOpenDay?.(d.key)}
              accessibilityRole="button"
              accessibilityLabel={`${d.label} ${d.pct ?? 0}%`}
              style={({ pressed }) => [styles.col, pressed && styles.pressed]}
            >
              <View style={styles.slot}>
                <View
                  testID={`bar-${d.key}`}
                  style={[
                    styles.bar,
                    { height: h, backgroundColor: fillFor(d) },
                  ]}
                />
              </View>
              <Text style={[styles.day, d.isToday && styles.dayToday]}>
                {d.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  card: { padding: space.l },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space.m,
  },
  title: { fontSize: font.body + 1, fontWeight: '800', color: color.charcoal },
  sub: {
    fontSize: font.small,
    fontWeight: '600',
    color: color.muted,
    marginTop: 1,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.m - 1,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: color.accentSoft,
  },
  pillText: {
    fontSize: font.small,
    fontWeight: '700',
    color: color.accentDeep,
  },
  bars: { flexDirection: 'row', gap: space.s },
  col: { flex: 1, alignItems: 'center', gap: space.xs + 2 },
  slot: { height: BAR_H, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 9 },
  pressed: { opacity: 0.6 },
  day: { fontSize: 10.5, fontWeight: '600', color: color.muted },
  dayToday: { color: color.charcoal, fontWeight: '800' },
}));
