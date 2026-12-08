import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import Svg, { Circle } from 'react-native-svg';
import { Glass } from '../../components/Glass';
import { SpringPressable } from '../../components/Animated';
import { ChartIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import type { WeekDayStatus } from '../useHydration';

const { radius, space, font } = tokens;
const SIZE = 36;
const STROKE = 2.5;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

function DayRing({ day }: { day: WeekDayStatus }) {
  const styles = useStyles();
  const color = useColors();
  const pct = Math.min(100, day.pct ?? 0);
  const today = day.isToday;
  return (
    <View style={[styles.ring, today && styles.ringToday]}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke={today ? 'rgba(238,242,236,0.15)' : 'rgba(35,42,37,0.08)'}
          strokeWidth={STROKE}
        />
        {!day.isFuture && pct > 0 ? (
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            fill="none"
            stroke={today ? color.waterTop : color.accent}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${(C * pct) / 100} ${C}`}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        ) : null}
      </Svg>
      <Text style={[styles.date, today && styles.dateToday]}>
        {Number(day.key.slice(8))}
      </Text>
    </View>
  );
}

interface Props {
  days: WeekDayStatus[];
  onOpenDay?(key: string): void;
  onOpenHistory?(): void;
}

export function WeekStrip({ days, onOpenDay, onOpenHistory }: Props) {
  const styles = useStyles();
  const color = useColors();
  const elapsed = days.filter(d => !d.isFuture).length;
  const met = days.filter(d => !d.isFuture && d.met).length;
  return (
    <Glass style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.headTitle}>This week</Text>
          <Text style={styles.headSub}>{`${met} of ${elapsed} ${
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
      <View style={styles.strip}>
        {days.map(d => (
          <Pressable
            key={d.key}
            testID={`week-${d.key}`}
            disabled={d.isFuture}
            onPress={() => onOpenDay?.(d.key)}
            accessibilityRole="button"
            accessibilityLabel={`${d.label} ${d.pct ?? 0}%`}
            style={({ pressed }) => [styles.day, pressed && styles.pressed]}
          >
            <Text style={[styles.label, d.isToday && styles.labelToday]}>
              {d.label}
            </Text>
            <DayRing day={d} />
          </Pressable>
        ))}
      </View>
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  card: {
    paddingHorizontal: space.s + 2,
    paddingTop: space.m,
    paddingBottom: space.m,
    borderRadius: radius.card,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xs + 2,
    marginBottom: space.s + 2,
  },
  headTitle: {
    fontSize: font.small + 1,
    fontWeight: '800',
    color: color.charcoal,
  },
  headSub: {
    fontSize: 11,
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
    borderRadius: radius.md,
    backgroundColor: color.accentSoft,
  },
  pillText: {
    fontSize: font.small,
    fontWeight: '700',
    color: color.accentDeep,
  },
  pressed: { opacity: 0.6 },
  strip: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: space.xs + 2 },
  label: { fontSize: 10.5, fontWeight: '600', color: color.muted },
  labelToday: { color: color.charcoal, fontWeight: '800' },
  ring: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringToday: { backgroundColor: color.surfaceDark, borderRadius: SIZE / 2 },
  date: { fontSize: font.small + 1, fontWeight: '700', color: color.charcoal },
  dateToday: { color: color.onDark },
}));
