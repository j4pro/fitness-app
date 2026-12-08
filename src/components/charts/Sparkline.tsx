import React from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { smoothPath, useSvgId, type Pt } from './smooth';

/** Tiny trend line with a soft gradient underneath. */
export function Sparkline({
  values,
  color,
  width,
  height,
}: {
  values: number[];
  color: string;
  width: number;
  height: number;
}) {
  const id = useSvgId('spark');
  const n = values.length;
  const max = Math.max(...values, 1);
  const pts: Pt[] = values.map((v, i) => [
    n === 1 ? width / 2 : (i * width) / (n - 1),
    3 + (height - 6) * (1 - v / max),
  ]);
  const line = smoothPath(pts);
  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.35} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path
        d={`${line} L${width},${height} L0,${height} Z`}
        fill={`url(#${id})`}
      />
      <Path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}
