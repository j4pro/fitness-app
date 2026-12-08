import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { useColors, useScheme } from '../theme/theme';

/** Misty sage gradient (deep green-black in dark mode) with a soft glow. */
export function ScreenBackground() {
  const color = useColors();
  // Gradient ids are per scheme so a live switch never reuses stale defs.
  const id = useScheme();
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: color.bg }]}
      pointerEvents="none"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`bg-${id}`} x1="0" y1="0" x2="0.35" y2="1">
            <Stop offset="0" stopColor={color.bgTop} />
            <Stop offset="1" stopColor={color.bgBottom} />
          </LinearGradient>
          <RadialGradient
            id={`glow-${id}`}
            cx="100%"
            cy="0%"
            rx="90%"
            ry="45%"
          >
            <Stop offset="0" stopColor={color.bgGlow} stopOpacity={1} />
            <Stop offset="0.6" stopColor={color.bgGlow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#bg-${id})`} />
        <Rect width="100%" height="100%" fill={`url(#glow-${id})`} />
      </Svg>
    </View>
  );
}
