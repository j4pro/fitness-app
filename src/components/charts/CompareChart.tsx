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
import { Reveal } from './Reveal';
import { smoothPath, useSvgId, type Pt } from './smooth';

const TOP = 16;
const LABEL_H = 18;

interface Series {
  values: number[];
  color: string;
  label: string;
}

/** Two smooth lines (e.g. calories in vs out); tap a day to compare. */
export function CompareChart({
  a,
  b,
  labels,
  width,
  height,
  format,
}: {
  a: Series;
  b: Series;
  labels: string[];
  width: number;
  height: number;
  format(v: number): string;
}) {
  const styles = useStyles();
  const c = useColors();
  const id = useSvgId('cmp');
  const n = labels.length;
  const [sel, setSel] = useState(n - 1);
  const plotH = height - LABEL_H;
  const max = Math.max(...a.values, ...b.values, 1) * 1.1;
  const pts = (vs: number[]): Pt[] =>
    vs.map((v, i) => [
      n === 1 ? width / 2 : (i * width) / (n - 1),
      TOP + (plotH - TOP - 4) * (1 - v / max),
    ]);
  const pa = pts(a.values);
  const pb = pts(b.values);
  const la = smoothPath(pa);
  const lb = smoothPath(pb);
  const x = pa[sel]?.[0] ?? 0;
  const diff = (a.values[sel] ?? 0) - (b.values[sel] ?? 0);

  return (
    <Reveal>
      <View style={styles.legend}>
        <Text style={[styles.legendText, { color: a.color }]}>{`● ${
          a.label
        } ${format(a.values[sel] ?? 0)}`}</Text>
        <Text style={[styles.legendText, { color: b.color }]}>{`● ${
          b.label
        } ${format(b.values[sel] ?? 0)}`}</Text>
      </View>
      <Text style={styles.verdict}>
        {diff > 0
          ? `${labels[sel]}: you ate ${format(diff)} more than you burned`
          : diff < 0
          ? `${labels[sel]}: you burned ${format(-diff)} more than you ate`
          : `${labels[sel]}: in and out were even`}
      </Text>
      <View style={{ width, height }}>
        <Svg width={width} height={plotH}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={a.color} stopOpacity={0.35} />
              <Stop offset="1" stopColor={a.color} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d={`${la} L${width},${plotH} L0,${plotH} Z`}
            fill={`url(#${id})`}
          />
          <Path
            d={la}
            fill="none"
            stroke={a.color}
            strokeOpacity={0.3}
            strokeWidth={8}
            strokeLinecap="round"
          />
          <Path
            d={la}
            fill="none"
            stroke={a.color}
            strokeWidth={3}
            strokeLinecap="round"
          />
          <Path
            d={lb}
            fill="none"
            stroke={b.color}
            strokeWidth={3}
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
          <Line
            x1={x}
            x2={x}
            y1={TOP}
            y2={plotH}
            stroke={c.muted}
            strokeOpacity={0.4}
            strokeDasharray="3 4"
          />
          {pa[sel] ? (
            <Circle
              cx={pa[sel][0]}
              cy={pa[sel][1]}
              r={5}
              fill={c.card}
              stroke={a.color}
              strokeWidth={3}
            />
          ) : null}
          {pb[sel] ? (
            <Circle
              cx={pb[sel][0]}
              cy={pb[sel][1]}
              r={5}
              fill={c.card}
              stroke={b.color}
              strokeWidth={3}
            />
          ) : null}
        </Svg>
        <View style={[styles.hits, { height: plotH }]}>
          {labels.map((l, i) => (
            <Pressable
              key={i}
              testID={`cmp-${i}`}
              accessibilityLabel={l}
              onPress={() => setSel(i)}
              style={styles.hit}
            />
          ))}
        </View>
        <View style={styles.labels}>
          {labels.map((l, i) => (
            <Text key={i} style={[styles.label, i === sel && styles.labelOn]}>
              {l}
            </Text>
          ))}
        </View>
      </View>
    </Reveal>
  );
}

const useStyles = makeStyles(color => ({
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  legendText: { fontSize: 13, fontWeight: '800' },
  verdict: {
    fontSize: 13,
    fontWeight: '600',
    color: color.charcoalSoft,
    marginBottom: 6,
  },
  hits: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
  },
  hit: { flex: 1 },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: LABEL_H,
  },
  label: { fontSize: 11, fontWeight: '600', color: color.muted, marginTop: 3 },
  labelOn: { color: color.charcoal, fontWeight: '800' },
}));
