import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Reveal } from './Reveal';

/**
 * Ring split into coloured segments (e.g. protein/carbs/fat). Segments are
 * sized against `total`; any unfilled part shows the track.
 */
export function Donut({
  size,
  stroke,
  segments,
  total,
  track,
  children,
}: {
  size: number;
  stroke: number;
  segments: { value: number; color: string }[];
  total: number;
  track: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const gap = segments.filter(s => s.value > 0).length > 1 ? 6 : 0;
  let offset = 0;
  return (
    <Reveal>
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
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={track}
            strokeWidth={stroke}
            fill="none"
          />
          {segments.map((s, i) => {
            const len = total > 0 ? Math.min(1, s.value / total) * c : 0;
            const drawn = Math.max(0, len - gap);
            const el =
              drawn > 0 ? (
                <Circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={s.color}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${drawn} ${c}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              ) : null;
            offset += len;
            return el;
          })}
        </Svg>
        {children}
      </View>
    </Reveal>
  );
}
