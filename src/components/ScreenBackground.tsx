import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { tokens } from '../theme/tokens';

const { color } = tokens;

/** Soft sage glow behind every screen. */
export function ScreenBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id="g1" cx="10%" cy="0%" rx="120%" ry="60%">
            <Stop offset="0" stopColor={color.bgGlow} stopOpacity={1} />
            <Stop offset="0.6" stopColor={color.bgGlow} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="g2" cx="100%" cy="30%" rx="90%" ry="50%">
            <Stop offset="0" stopColor={color.bgGlow2} stopOpacity={1} />
            <Stop offset="0.6" stopColor={color.bgGlow2} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={color.bg} />
        <Rect width="100%" height="100%" fill="url(#g1)" />
        <Rect width="100%" height="100%" fill="url(#g2)" />
      </Svg>
    </View>
  );
}
