import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import Svg, { Circle } from 'react-native-svg';
import { Glass } from '../../components/Glass';
import { tokens } from '../../theme/tokens';
import type { WeekDayStatus } from '../useHydration';

const { color, radius, space, font } = tokens;
const SIZE = 36;
const STROKE = 2.5;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

function DayRing({ day }: { day: WeekDayStatus }) {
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
  return (
    <Glass style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.headTitle}>This week</Text>
        <Pressable
          testID="open-history"
          accessibilityRole="button"
          accessibilityLabel="Open history"
          hitSlop={10}
          onPress={onOpenHistory}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.link}>History ›</Text>
        </Pressable>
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

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: space.s + 2,
    paddingTop: space.m,
    paddingBottom: space.m,
    borderRadius: radius.card,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: space.xs + 2,
    marginBottom: space.s + 2,
  },
  headTitle: {
    fontSize: font.small + 1,
    fontWeight: '800',
    color: color.charcoal,
  },
  link: { fontSize: font.small + 1, fontWeight: '700', color: color.accent },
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
});
