import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { useColors } from '../../theme/theme';
import { useReducedMotion } from '../motion';
import { clampProgress } from './RingStack';
import { useSvgId } from './smooth';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const SWEEP = 240; // degrees, opening at the bottom
const START = 150;
const TICKS = 40;

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

/** Speedometer-style gauge: tick marks plus a glowing gradient arc. */
export function Gauge({
  size,
  progress,
  from,
  to,
  children,
}: {
  size: number;
  progress: number;
  from: string;
  to: string;
  children?: React.ReactNode;
}) {
  const c = useColors();
  const id = useSvgId('gauge');
  const reduced = useReducedMotion();
  const p = clampProgress(progress);
  const t = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      t.setValue(1);
      return;
    }
    t.setValue(0);
    Animated.timing(t, {
      toValue: 1,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [p, reduced, t]);

  const cx = size / 2;
  const cy = size / 2 + 8;
  const rTick = size / 2 - 6;
  const r = rTick - 22;
  const [x0, y0] = polar(cx, cy, r, START);
  const [x1, y1] = polar(cx, cy, r, START + SWEEP);
  const track = `M${x0},${y0} A${r},${r} 0 1 1 ${x1},${y1}`;
  const len = (Math.PI * r * SWEEP) / 180;
  const offset = t.interpolate({
    inputRange: [0, 1],
    outputRange: [len, len * (1 - p)],
  });
  const [ex, ey] = polar(cx, cy, r, START + SWEEP * p);
  const height = size * 0.86;

  return (
    <View
      style={{
        width: size,
        height,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg
        width={size}
        height={height}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <Defs>
          <LinearGradient id={id} x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={to} />
            <Stop offset="1" stopColor={from} />
          </LinearGradient>
        </Defs>
        {Array.from({ length: TICKS + 1 }, (_, i) => {
          const deg = START + (SWEEP * i) / TICKS;
          const long = i % 5 === 0;
          const [ax, ay] = polar(cx, cy, rTick - (long ? 11 : 6), deg);
          const [bx, by] = polar(cx, cy, rTick, deg);
          return (
            <Line
              key={i}
              x1={ax}
              y1={ay}
              x2={bx}
              y2={by}
              stroke={p > 0 && i / TICKS <= p ? from : c.track}
              strokeWidth={3}
              strokeLinecap="round"
            />
          );
        })}
        <Path
          d={track}
          fill="none"
          stroke={c.track}
          strokeWidth={13}
          strokeLinecap="round"
        />
        {p > 0 ? (
          <>
            <AnimatedPath
              d={track}
              fill="none"
              stroke={from}
              strokeOpacity={0.3}
              strokeWidth={21}
              strokeLinecap="round"
              strokeDasharray={`${len} ${len}`}
              strokeDashoffset={offset}
            />
            <AnimatedPath
              d={track}
              fill="none"
              stroke={`url(#${id})`}
              strokeWidth={13}
              strokeLinecap="round"
              strokeDasharray={`${len} ${len}`}
              strokeDashoffset={offset}
            />
          </>
        ) : null}
        {p > 0 ? (
          <>
            <Circle cx={ex} cy={ey} r={10} fill="#FFFFFF" />
            <Circle cx={ex} cy={ey} r={4.5} fill={to} />
          </>
        ) : null}
      </Svg>
      {children}
    </View>
  );
}
