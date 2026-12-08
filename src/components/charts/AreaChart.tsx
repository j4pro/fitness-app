import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { makeStyles, useColors } from '../../theme/theme';
import { Text } from '../Text';
import { Bubble } from './Bubble';
import { Reveal } from './Reveal';
import { smoothPath, useSvgId, type Pt } from './smooth';

const TOP = 34; // room for the bubble
const LABEL_H = 18;

interface Props {
  values: number[];
  labels: string[];
  color: string;
  width: number;
  height: number;
  format(v: number): string;
  /** Show every nth label (default: fits about 6). */
  labelEvery?: number;
}

/** Smooth gradient area with a glowing line; tap a point to read it. */
export function AreaChart({
  values,
  labels,
  color,
  width,
  height,
  format,
  labelEvery,
}: Props) {
  const styles = useStyles();
  const c = useColors();
  const id = useSvgId('area');
  const n = values.length;
  const maxIdx = values.indexOf(Math.max(...values));
  const [sel, setSel] = useState(maxIdx < 0 ? 0 : maxIdx);
  const plotH = height - LABEL_H;
  const max = Math.max(...values, 1) * 1.08;
  const pts: Pt[] = values.map((v, i) => [
    n === 1 ? width / 2 : (i * width) / (n - 1),
    TOP + (plotH - TOP - 4) * (1 - v / max),
  ]);
  const line = smoothPath(pts);
  const fill = `${line} L${width},${plotH} L0,${plotH} Z`;
  const every = labelEvery ?? Math.max(1, Math.ceil(n / 6));
  const [sx, sy] = pts[sel] ?? [0, 0];

  return (
    <Reveal>
      <View style={{ width, height }}>
        <Svg width={width} height={plotH}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.42} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path d={fill} fill={`url(#${id})`} />
          <Path
            d={line}
            fill="none"
            stroke={color}
            strokeOpacity={0.28}
            strokeWidth={8}
            strokeLinecap="round"
          />
          <Path
            d={line}
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Line
            x1={sx}
            x2={sx}
            y1={sy}
            y2={plotH}
            stroke={color}
            strokeOpacity={0.5}
            strokeDasharray="3 4"
          />
          <Circle cx={sx} cy={sy} r={10} fill={color} fillOpacity={0.22} />
          <Circle
            cx={sx}
            cy={sy}
            r={5}
            fill={c.card}
            stroke={color}
            strokeWidth={3}
          />
        </Svg>
        <Bubble
          x={sx}
          y={Math.max(0, sy - 34)}
          width={width}
          text={format(values[sel] ?? 0)}
        />
        <View style={[styles.hits, { height: plotH }]}>
          {values.map((_, i) => (
            <Pressable
              key={i}
              testID={`point-${i}`}
              accessibilityRole="button"
              accessibilityLabel={`${labels[i] ?? ''} ${format(values[i])}`}
              onPress={() => setSel(i)}
              style={styles.hit}
            />
          ))}
        </View>
        <View style={styles.labels}>
          {labels.map((l, i) =>
            i % every === 0 || (i === n - 1 && i % every >= every / 2) ? (
              <Text
                key={i}
                style={[
                  styles.label,
                  { left: Math.max(0, Math.min(width - 40, pts[i][0] - 20)) },
                  i === sel && styles.labelOn,
                ]}
              >
                {l}
              </Text>
            ) : null,
          )}
        </View>
      </View>
    </Reveal>
  );
}

const useStyles = makeStyles(color => ({
  hits: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
  },
  hit: { flex: 1 },
  labels: { height: LABEL_H, position: 'relative' },
  label: {
    position: 'absolute',
    width: 40,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: color.muted,
    top: 3,
  },
  labelOn: { color: color.charcoal, fontWeight: '800' },
}));
