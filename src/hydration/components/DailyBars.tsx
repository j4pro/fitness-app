import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import { formatDayLabel, type HistoryDay } from '../history';
import type { Unit } from '../types';
import { formatAmount } from '../units';

const { space, font } = tokens;
const H = 150;
const PAD_B = 20;
const PAD_T = 14;
const AXIS_W = 28;

interface Props {
  days: HistoryDay[];
  goal: number;
  unit: Unit;
  width: number;
  todayKey: string;
}

/**
 * Daily totals as bars (single series, one hue) with the goal as a dashed
 * reference line. Tap a bar to read its exact amount.
 */
export function DailyBars({ days, goal, unit, width, todayKey }: Props) {
  const styles = useStyles();
  const color = useColors();
  const [selected, setSelected] = useState<string | null>(null);
  const max = Math.max(goal * 1.2, ...days.map(d => d.total), 1);
  const y = (v: number) => PAD_T + (H - PAD_B - PAD_T) * (1 - v / max);
  const plotW = width - AXIS_W;
  const slot = plotW / days.length;
  const bw = Math.min(26, slot * 0.62);
  const r = Math.min(4, bw / 2);
  const ticks = [0, goal / 2, goal].map(Math.round);
  const labelEvery = days.length > 10 ? 5 : 1;
  const sel = days.find(d => d.key === selected);

  return (
    <View>
      <Text style={styles.readout}>
        {sel
          ? `${formatDayLabel(sel.key)} · ${formatAmount(sel.total, unit)}`
          : 'Tap a bar for the exact amount'}
      </Text>
      <View>
        <Svg width={width} height={H}>
          {ticks.map(t => (
            <React.Fragment key={t}>
              <Line
                x1={AXIS_W}
                x2={width}
                y1={y(t)}
                y2={y(t)}
                stroke="rgba(35,42,37,0.06)"
              />
              <SvgText
                x={AXIS_W - 6}
                y={y(t) + 3}
                fontSize={9}
                fill={color.muted}
                textAnchor="end"
              >
                {formatAmount(t, unit)}
              </SvgText>
            </React.Fragment>
          ))}
          {days.map((d, i) => {
            const x = AXIS_W + i * slot + (slot - bw) / 2;
            const h = Math.max(0, y(0) - y(d.total));
            const isToday = d.key === todayKey;
            const fill =
              selected === d.key
                ? color.charcoal
                : isToday
                ? color.waterTop
                : color.accent;
            return (
              <React.Fragment key={d.key}>
                {h > r ? (
                  <Path
                    d={`M${x},${y(0)} v${-(h - r)} q0,${-r} ${r},${-r} h${
                      bw - 2 * r
                    } q${r},0 ${r},${r} v${h - r} z`}
                    fill={fill}
                  />
                ) : null}
                {i % labelEvery === 0 || isToday ? (
                  <SvgText
                    x={x + bw / 2}
                    y={H - 5}
                    fontSize={9.5}
                    fontWeight={isToday ? '700' : '500'}
                    fill={isToday ? color.charcoal : color.muted}
                    textAnchor="middle"
                  >
                    {isToday
                      ? 'Today'
                      : days.length > 10
                      ? String(d.date.getDate())
                      : formatDayLabel(d.key).slice(0, 3)}
                  </SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
          <Line
            x1={AXIS_W}
            x2={width}
            y1={y(goal)}
            y2={y(goal)}
            stroke={color.charcoal}
            strokeWidth={1.2}
            strokeDasharray="4 4"
          />
          <SvgText
            x={width}
            y={y(goal) - 4}
            fontSize={9.5}
            fontWeight="700"
            fill={color.charcoal}
            textAnchor="end"
          >
            {`Goal ${formatAmount(goal, unit)}`}
          </SvgText>
        </Svg>
        {/* Tap targets wider than the bars. */}
        <View style={[StyleSheet.absoluteFill, styles.hits, { left: AXIS_W }]}>
          {days.map(d => (
            <Pressable
              key={d.key}
              testID={`bar-${d.key}`}
              accessibilityLabel={`${formatDayLabel(d.key)}, ${formatAmount(
                d.total,
                unit,
              )}`}
              style={styles.hit}
              onPress={() => setSelected(s => (s === d.key ? null : d.key))}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  readout: {
    fontSize: font.small,
    fontWeight: '600',
    color: color.muted,
    marginBottom: space.xs,
  },
  hits: { flexDirection: 'row' },
  hit: { flex: 1 },
}));
