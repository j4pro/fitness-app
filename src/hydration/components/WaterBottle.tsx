import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { useReducedMotion } from '../../components/motion';
import { useColors } from '../../theme/theme';

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const BOTTLE =
  'M34 8h24v16c0 6 22 12 22 34v94a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V58c0-22 22-28 22-34z';
const TOP = 30; // y of the neck where the bottle counts as full
const BOTTOM = 162; // y of the inside base
const WAVE = 46; // wavelength in viewBox units

/** A periodic sine-like surface from x0 to x1, extending far below so it can rise. */
export function wavePath(
  amp: number,
  x0 = -WAVE * 2,
  x1 = 92 + WAVE * 2,
): string {
  let d = `M${x0} 0 Q${x0 + WAVE / 4} ${-amp} ${x0 + WAVE / 2} 0`;
  for (let x = x0 + WAVE / 2; x < x1; x += WAVE / 2) {
    d += ` T${x + WAVE / 2} 0`;
  }
  return `${d} V220 H${x0} Z`;
}

// Bubbles: x position, size, rise duration, delay.
const BUBBLES = [
  { x: 30, r: 1.8, ms: 2600, delay: 0 },
  { x: 58, r: 1.3, ms: 3200, delay: 900 },
  { x: 44, r: 2.2, ms: 2900, delay: 1800 },
  { x: 66, r: 1.5, ms: 3500, delay: 2500 },
];

interface Props {
  /** 0..1 */
  progress: number;
  width?: number;
}

/**
 * Bottle whose water surface gently moves: two waves drift at different
 * speeds, the level springs up with a little slosh when you drink, and small
 * bubbles rise through the water. Loops stop when Reduce Motion is on.
 */
export function WaterBottle({ progress, width = 82 }: Props) {
  const color = useColors();
  const height = (width * 170) / 92;
  const clamped = Math.min(1, Math.max(0, progress));
  const reduced = useReducedMotion();
  const level = useRef(new Animated.Value(clamped)).current;
  const front = useRef(new Animated.Value(0)).current;
  const back = useRef(new Animated.Value(0)).current;
  const rise = useRef(BUBBLES.map(() => new Animated.Value(0))).current;
  const frontPath = useMemo(() => wavePath(3.2), []);
  const backPath = useMemo(() => wavePath(4.2), []);

  // Level: a springy rise (slight overshoot reads as sloshing water).
  useEffect(() => {
    if (reduced) {
      level.setValue(clamped);
      return;
    }
    Animated.spring(level, {
      toValue: clamped,
      damping: 9,
      stiffness: 70,
      mass: 1,
      useNativeDriver: false,
    }).start();
  }, [level, clamped, reduced]);

  // Surface drift and bubbles.
  useEffect(() => {
    if (reduced) {
      return;
    }
    const drift = (v: Animated.Value, ms: number) =>
      Animated.loop(
        Animated.timing(v, {
          toValue: 1,
          duration: ms,
          easing: Easing.linear,
          useNativeDriver: false,
        }),
      );
    const loops = [
      drift(front, 2600),
      drift(back, 4100),
      ...rise.map((v, i) =>
        Animated.loop(
          Animated.sequence([
            Animated.delay(BUBBLES[i].delay),
            Animated.timing(v, {
              toValue: 1,
              duration: BUBBLES[i].ms,
              easing: Easing.out(Easing.quad),
              useNativeDriver: false,
            }),
            Animated.timing(v, {
              toValue: 0,
              duration: 0,
              useNativeDriver: false,
            }),
          ]),
        ),
      ),
    ];
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, [reduced, front, back, rise]);

  const surfaceY = level.interpolate({
    inputRange: [0, 1],
    outputRange: [BOTTOM + 4, TOP],
  });
  const frontX = front.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -WAVE],
  });
  const backX = back.interpolate({
    inputRange: [0, 1],
    outputRange: [-WAVE, 0],
  });
  const showBubbles = !reduced && clamped > 0.08;

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 92 170"
      accessibilityLabel={`Bottle ${Math.round(clamped * 100)}% full`}
    >
      <Defs>
        <ClipPath id="bottleClip">
          <Path d={BOTTLE} />
        </ClipPath>
        <LinearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color.waterTop} />
          <Stop offset="1" stopColor={color.accent} />
        </LinearGradient>
      </Defs>
      <Path
        d={BOTTLE}
        fill="rgba(233,238,233,0.06)"
        stroke="rgba(233,238,233,0.25)"
        strokeWidth={1.5}
      />
      <G clipPath="url(#bottleClip)">
        <AnimatedG y={surfaceY}>
          {/* back wave: lighter, slower, drifting the other way */}
          <AnimatedG x={backX}>
            <Path d={backPath} fill={color.waterTop} opacity={0.35} y={-2} />
          </AnimatedG>
          <AnimatedG x={frontX}>
            <Path d={frontPath} fill="url(#water)" />
          </AnimatedG>
        </AnimatedG>
        {showBubbles
          ? BUBBLES.map((b, i) => {
              // Rise from the base to just under the surface, fading out.
              const cy = Animated.add(
                surfaceY,
                Animated.multiply(
                  Animated.subtract(BOTTOM, surfaceY),
                  rise[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0.08],
                  }),
                ),
              );
              return (
                <AnimatedCircle
                  key={i}
                  cx={b.x}
                  cy={cy}
                  r={b.r}
                  fill="rgba(240,248,243,0.75)"
                  opacity={rise[i].interpolate({
                    inputRange: [0, 0.1, 0.8, 1],
                    outputRange: [0, 0.9, 0.7, 0],
                  })}
                />
              );
            })
          : null}
      </G>
      {/* subtle glass highlight down the left side */}
      <Rect
        x={17}
        y={64}
        width={4}
        height={80}
        rx={2}
        fill="rgba(255,255,255,0.10)"
      />
      <Rect
        x={32}
        y={2}
        width={28}
        height={8}
        rx={3}
        fill={color.accentOnDark}
      />
    </Svg>
  );
}
