import React, { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import Svg, {
  ClipPath,
  Defs,
  G,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { tokens } from '../../theme/tokens';

const AnimatedG = Animated.createAnimatedComponent(G);
const { color } = tokens;

const BOTTLE =
  'M34 8h24v16c0 6 22 12 22 34v94a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10V58c0-22 22-28 22-34z';
// Water body: wavy top edge at y=0, extends far below so it can rise.
const WATER = 'M-10 6 C 10 -2, 30 14, 50 6 S 90 -2, 110 6 V 200 H -10 Z';
const TOP = 30; // y of the neck where the bottle counts as full
const BOTTOM = 162; // y of the inside base

interface Props {
  /** 0..1 */
  progress: number;
  width?: number;
}

export function WaterBottle({ progress, width = 82 }: Props) {
  const height = (width * 170) / 92;
  const clamped = Math.min(1, Math.max(0, progress));
  const level = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.timing(level, {
      toValue: clamped,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [level, clamped]);

  const y = level.interpolate({
    inputRange: [0, 1],
    outputRange: [BOTTOM + 4, TOP],
  });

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
        <AnimatedG y={y}>
          <Path d={WATER} fill="url(#water)" />
        </AnimatedG>
      </G>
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
