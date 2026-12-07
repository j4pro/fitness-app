import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckIcon, DropIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import type { WeekDayStatus } from '../useHydration';

const { color, radius, space, font } = tokens;

export function WeekStrip({ days }: { days: WeekDayStatus[] }) {
  return (
    <View style={styles.row}>
      {days.map(d => (
        <View
          key={d.key}
          style={styles.day}
          accessibilityLabel={`${d.label} ${d.pct ?? 0}%`}
        >
          <Text style={[styles.label, d.isToday && styles.labelToday]}>
            {d.label}
          </Text>
          <View
            style={[
              styles.dot,
              d.isFuture
                ? styles.future
                : d.isToday
                ? styles.today
                : d.met
                ? styles.met
                : styles.missed,
            ]}
          >
            {d.isToday ? (
              <DropIcon size={16} color={color.onAccent} />
            ) : d.met ? (
              <CheckIcon color={color.onAccent} />
            ) : null}
          </View>
          <Text style={[styles.pct, d.isToday && styles.pctToday]}>
            {d.pct === null ? '–' : `${d.pct}%`}
          </Text>
        </View>
      ))}
    </View>
  );
}

const DOT = 36;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', gap: space.xs + 2 },
  label: {
    fontSize: font.small,
    fontWeight: '600',
    color: color.charcoal,
    paddingHorizontal: 6,
  },
  labelToday: {
    backgroundColor: color.card,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  met: {
    backgroundColor: color.charcoal,
    borderWidth: 2,
    borderColor: color.charcoal,
  },
  missed: {
    backgroundColor: color.card,
    borderWidth: 2,
    borderColor: color.charcoal,
  },
  today: {
    backgroundColor: color.accent,
    borderWidth: 3,
    borderColor: color.accentSoft,
  },
  future: { backgroundColor: color.track },
  pct: { fontSize: 11, color: color.muted },
  pctToday: { color: color.accent, fontWeight: '700' },
});
