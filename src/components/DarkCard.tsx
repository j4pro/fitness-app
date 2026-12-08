import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { tokens } from '../theme/tokens';
import { SvgFill } from './SvgFill';
import { useSvgId } from './charts/smooth';

/** Where a soft colour glow sits on the card (fractions of its size). */
export interface Glow {
  color: string;
  x: number;
  y: number;
  r: number;
  opacity?: number;
}

/** Deep green-black hero card with soft colour glows, same in both modes. */
export function DarkCard({
  glows = [],
  style,
  children,
  testID,
}: {
  glows?: Glow[];
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
}) {
  const id = useSvgId('dark');
  return (
    <View
      testID={testID}
      style={[
        {
          borderRadius: tokens.radius.xl,
          overflow: 'hidden',
          backgroundColor: '#141B17',
        },
        style,
      ]}
    >
      <SvgFill>
        <Defs>
          <LinearGradient id={`${id}bg`} x1="0" y1="0" x2="0.6" y2="1">
            <Stop offset="0" stopColor="#27322C" />
            <Stop offset="1" stopColor="#111714" />
          </LinearGradient>
          {glows.map((g, i) => (
            <RadialGradient key={i} id={`${id}g${i}`} cx="50%" cy="50%" r="50%">
              <Stop
                offset="0"
                stopColor={g.color}
                stopOpacity={g.opacity ?? 0.5}
              />
              <Stop offset="1" stopColor={g.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}bg)`} />
        {glows.map((g, i) => (
          <Circle
            key={i}
            cx={`${g.x * 100}%`}
            cy={`${g.y * 100}%`}
            r={`${g.r * 100}%`}
            fill={`url(#${id}g${i})`}
          />
        ))}
      </SvgFill>
      {children}
    </View>
  );
}
