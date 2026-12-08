import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { makeStyles, useColors } from '../../theme/theme';
import { Text } from '../Text';
import { Bubble } from './Bubble';
import { Reveal } from './Reveal';
import { useSvgId } from './smooth';

const TOP = 34; // band for the value bubble, above every bar
const LABEL_H = 18;
const GAP = 8;

interface Props {
  values: number[];
  labels: string[];
  from: string;
  to: string;
  width: number;
  height: number;
  activeIndex: number;
  format(v: number): string;
  onSelect?(i: number): void;
  /** Optional dashed goal line. */
  goal?: number;
}

/** Rounded gradient bars; the selected one glows and shows its value. */
export function BarChart({
  values,
  labels,
  from,
  to,
  width,
  height,
  activeIndex,
  format,
  onSelect,
  goal,
}: Props) {
  const styles = useStyles();
  const c = useColors();
  const id = useSvgId('bars');
  const [sel, setSel] = useState(activeIndex);
  useEffect(() => setSel(activeIndex), [activeIndex]);
  const n = values.length;
  const plotH = height - LABEL_H;
  const max = Math.max(...values, goal ?? 0, 1);
  const gap = n > 14 ? 3 : GAP;
  const bw = (width - gap * (n - 1)) / n;
  const r = Math.min(bw / 2, 10);
  const h = (v: number) => Math.max(bw > 8 ? 6 : 3, ((plotH - TOP) * v) / max);
  const x = (i: number) => i * (bw + gap);
  const goalY = goal ? plotH - ((plotH - TOP) * goal) / max : null;

  return (
    <Reveal>
      <View style={{ width, height }}>
        <Svg width={width} height={plotH}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={from} />
              <Stop offset="1" stopColor={to} />
            </LinearGradient>
          </Defs>
          {values.map((v, i) => (
            <React.Fragment key={i}>
              <Rect
                x={x(i)}
                y={TOP}
                width={bw}
                height={plotH - TOP}
                rx={r}
                fill={c.track}
                fillOpacity={0.55}
              />
              <Rect
                x={x(i)}
                y={plotH - h(v)}
                width={bw}
                height={h(v)}
                rx={r}
                fill={i === sel ? `url(#${id})` : from}
                fillOpacity={i === sel ? 1 : 0.42}
              />
            </React.Fragment>
          ))}
          {goalY !== null ? (
            <Rect
              x={0}
              y={goalY}
              width={width}
              height={1.5}
              fill={c.charcoal}
              fillOpacity={0.35}
            />
          ) : null}
        </Svg>
        {(values[sel] ?? 0) > 0 ? (
          <Bubble
            x={x(sel) + bw / 2}
            y={0}
            width={width}
            text={format(values[sel] ?? 0)}
          />
        ) : null}
        <View style={[styles.hits, { height: plotH }]}>
          {values.map((_, i) => (
            <Pressable
              key={i}
              testID={`bar-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`${labels[i] ?? ''} ${format(values[i])}`}
              onPress={() => {
                setSel(i);
                onSelect?.(i);
              }}
              style={{ width: bw + (i < n - 1 ? gap : 0) }}
            />
          ))}
        </View>
        <View style={styles.labels}>
          {labels.map((l, i) => (
            <Text
              key={i}
              numberOfLines={1}
              style={[
                styles.label,
                { width: bw + gap, left: x(i) - gap / 2 },
                i === sel && styles.labelOn,
              ]}
            >
              {l}
            </Text>
          ))}
        </View>
      </View>
    </Reveal>
  );
}

const useStyles = makeStyles(color => ({
  hits: { position: 'absolute', left: 0, top: 0, flexDirection: 'row' },
  labels: { height: LABEL_H },
  label: {
    position: 'absolute',
    top: 3,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: color.muted,
  },
  labelOn: { color: color.charcoal, fontWeight: '800' },
}));
