import React from 'react';
import { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SvgFill } from './SvgFill';

/** Diagonal gradient covering its parent (parent sets radius + overflow). */
export function GradientFill({
  id,
  from,
  to,
  radius = 0,
}: {
  id: string;
  from: string;
  to: string;
  /** Round the fill itself, for parents that keep overflow visible (shadows). */
  radius?: number;
}) {
  return (
    <SvgFill>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" rx={radius} fill={`url(#${id})`} />
    </SvgFill>
  );
}
