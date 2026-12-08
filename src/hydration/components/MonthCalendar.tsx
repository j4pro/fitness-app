import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { RoundButton } from '../../components/BackHeader';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import { MONTH_NAMES, monthGrid, type HistoryDay } from '../history';

const { space, font } = tokens;
const SIZE = 34;
const STROKE = 3;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;
const HEAD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

interface Props {
  year: number;
  month0: number;
  days: Record<string, HistoryDay>;
  todayKey: string;
  canNext: boolean;
  onPrev(): void;
  onNext(): void;
  onOpenDay(key: string): void;
}

export function MonthCalendar({
  year,
  month0,
  days,
  todayKey,
  canNext,
  onPrev,
  onNext,
  onOpenDay,
}: Props) {
  const styles = useStyles();
  const color = useColors();
  const cells = monthGrid(year, month0);
  return (
    <View>
      <View style={styles.head}>
        <Text style={styles.title}>{`${MONTH_NAMES[month0]} ${year}`}</Text>
        <View style={styles.arrows}>
          <RoundButton
            testID="month-prev"
            direction="left"
            accessibilityLabel="Previous month"
            onPress={onPrev}
          />
          <RoundButton
            testID="month-next"
            direction="right"
            accessibilityLabel="Next month"
            disabled={!canNext}
            onPress={onNext}
          />
        </View>
      </View>
      <View style={styles.grid}>
        {HEAD.map((h, i) => (
          <Text key={`h${i}`} style={styles.dow}>
            {h}
          </Text>
        ))}
        {cells.map((key, i) => {
          if (!key) {
            return <View key={`e${i}`} style={styles.cell} />;
          }
          const d = days[key];
          const future = key > todayKey;
          const today = key === todayKey;
          const p = Math.min(1, d ? d.total / d.goal : 0);
          return (
            <Pressable
              key={key}
              testID={`cal-${key}`}
              disabled={future}
              onPress={() => onOpenDay(key)}
              accessibilityRole="button"
              accessibilityLabel={`${key}, ${d?.pct ?? 0}%`}
              style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
            >
              <View style={[styles.ring, today && styles.ringToday]}>
                <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
                  {!today ? (
                    <Circle
                      cx={SIZE / 2}
                      cy={SIZE / 2}
                      r={R}
                      fill="none"
                      stroke="rgba(35,42,37,0.08)"
                      strokeWidth={STROKE}
                    />
                  ) : null}
                  {!future && p > 0 ? (
                    <Circle
                      cx={SIZE / 2}
                      cy={SIZE / 2}
                      r={R}
                      fill="none"
                      stroke={today ? color.waterTop : color.accent}
                      strokeWidth={STROKE}
                      strokeLinecap="round"
                      strokeDasharray={`${C * p} ${C}`}
                      transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                    />
                  ) : null}
                </Svg>
                <Text
                  style={[
                    styles.num,
                    future && styles.numFuture,
                    today && styles.numToday,
                  ]}
                >
                  {String(Number(key.slice(8)))}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space.s,
  },
  title: { fontSize: font.body, fontWeight: '800', color: color.charcoal },
  arrows: { flexDirection: 'row', gap: space.s },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dow: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 10.5,
    fontWeight: '600',
    color: color.muted,
    marginBottom: space.xs,
  },
  cell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    paddingVertical: 3,
  },
  ring: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringToday: { backgroundColor: color.surfaceDark, borderRadius: SIZE / 2 },
  num: { fontSize: font.small, fontWeight: '700', color: color.charcoal },
  numFuture: { color: color.onDarkMuted },
  numToday: { color: color.onDark },
  pressed: { opacity: 0.6 },
}));
