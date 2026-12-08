import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useReducedMotion } from '../motion';
import { useSvgId } from './smooth';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const clampProgress = (p: number) =>
  Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 0;

interface Ring {
  progress: number;
  from: string;
  to: string;
}

interface Props {
  size: number;
  rings: Ring[];
  /** Stroke width; rings are spaced by stroke + gap. */
  stroke?: number;
  gap?: number;
  track?: string;
  children?: React.ReactNode;
}

/** Concentric glowing gradient rings that sweep in. */
export function RingStack({
  size,
  rings,
  stroke = Math.round(size * 0.075),
  gap = Math.round(size * 0.03),
  track = 'rgba(255,255,255,0.08)',
  children,
}: Props) {
  const id = useSvgId('ring');
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const key = rings.map(r => clampProgress(r.progress).toFixed(3)).join();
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
  }, [key, reduced, t]);

  const c = size / 2;
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', top: 0, left: 0 }}
      >
        <Defs>
          {rings.map((r, i) => (
            <LinearGradient
              key={i}
              id={`${id}${i}`}
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <Stop offset="0" stopColor={r.from} />
              <Stop offset="1" stopColor={r.to} />
            </LinearGradient>
          ))}
        </Defs>
        {rings.map((r, i) => {
          const radius = c - stroke / 2 - 4 - i * (stroke + gap);
          const circ = 2 * Math.PI * radius;
          const p = clampProgress(r.progress);
          const offset = t.interpolate({
            inputRange: [0, 1],
            outputRange: [circ, circ * (1 - p)],
          });
          return (
            <React.Fragment key={i}>
              <Circle
                cx={c}
                cy={c}
                r={radius}
                stroke={track}
                strokeWidth={stroke}
                fill="none"
              />
              {p > 0 ? (
                <>
                  {stroke >= 6 ? (
                    <AnimatedCircle
                      cx={c}
                      cy={c}
                      r={radius}
                      stroke={r.to}
                      strokeOpacity={0.28}
                      strokeWidth={stroke + 6}
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={`${circ} ${circ}`}
                      strokeDashoffset={offset}
                      transform={`rotate(-90 ${c} ${c})`}
                    />
                  ) : null}
                  <AnimatedCircle
                    testID="ring-arc"
                    cx={c}
                    cy={c}
                    r={radius}
                    stroke={`url(#${id}${i})`}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={`${circ} ${circ}`}
                    strokeDashoffset={offset}
                    transform={`rotate(-90 ${c} ${c})`}
                  />
                </>
              ) : null}
            </React.Fragment>
          );
        })}
      </Svg>
      {children}
    </View>
  );
}
