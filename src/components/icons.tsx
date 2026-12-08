import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

interface IconProps {
  size?: number;
  color: string;
}

export function DropIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11z" fill={color} />
    </Svg>
  );
}

export function HomeIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"
        fill={color}
      />
    </Svg>
  );
}

export function PersonIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={4} fill={color} />
      <Path d="M4 20c0-4 4-6 8-6s8 2 8 6z" fill={color} />
    </Svg>
  );
}

export function SparkleIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"
        fill={color}
      />
    </Svg>
  );
}

export function CheckIcon({ size = 16, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5 12.5l4.5 4.5L19 7.5"
        fill="none"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Three sliders with knobs: the common "adjust settings" symbol. */
export function SlidersIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7h9M17 7h3M4 17h3M11 17h9"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx={15} cy={7} r={2.3} stroke={color} strokeWidth={2} />
      <Circle cx={9} cy={17} r={2.3} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function BellIcon({ size = 14, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0z"
        fill={color}
      />
    </Svg>
  );
}

export function TrashIcon({
  size = 17,
  color,
  testID,
}: IconProps & { testID?: string }) {
  return (
    <Svg
      testID={testID}
      color={color}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <Path
        d="M3.5 6.5h17M9 6.5V4.8c0-.7.6-1.3 1.3-1.3h3.4c.7 0 1.3.6 1.3 1.3v1.7M5.8 6.5l.9 12.2c.1 1 .9 1.8 1.9 1.8h6.8c1 0 1.8-.8 1.9-1.8l.9-12.2M10 10.5v6M14 10.5v6"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MoreIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={5.5} cy={12} r={1.8} fill={color} />
      <Circle cx={12} cy={12} r={1.8} fill={color} />
      <Circle cx={18.5} cy={12} r={1.8} fill={color} />
    </Svg>
  );
}

export function PencilIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4zM13.5 6.5l4 4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const stroke = (color: string) => ({
  stroke: color,
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
});

export function CupIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" {...stroke(color)} />
      <Path
        d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2M11 3v2.5"
        {...stroke(color)}
      />
    </Svg>
  );
}

export function GlassIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M6 4h12l-1.5 15a1.5 1.5 0 0 1-1.5 1.3H9a1.5 1.5 0 0 1-1.5-1.3z"
        {...stroke(color)}
      />
      <Path d="M7 10c2 1 3.5-1 5 0s3 1 5 0" {...stroke(color)} />
    </Svg>
  );
}

export function BottleIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M10 3h4v3c0 1 3 2 3 5v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8c0-3 3-4 3-5z"
        {...stroke(color)}
      />
      <Path d="M7 13h10" {...stroke(color)} />
    </Svg>
  );
}

export function PlusIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" {...stroke(color)} strokeWidth={2} />
    </Svg>
  );
}

export function HomeOutlineIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"
        {...stroke(color)}
      />
    </Svg>
  );
}

export function UserOutlineIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={8.5} r={3.6} {...stroke(color)} />
      <Path d="M5 19.5c1.2-3.3 4-5 7-5s5.8 1.7 7 5" {...stroke(color)} />
    </Svg>
  );
}

export function ChartIcon({ size = 14, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 20v-8M10 20V6M15 20v-9M20 20V9"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function ChevronIcon({
  size = 18,
  color,
  direction = 'left',
}: IconProps & { direction?: 'left' | 'right' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={direction === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function StepsIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M8 3c2 0 3 2.2 3 5s-1 4.5-3 4.5S5 10.8 5 8s1-5 3-5zM6 14.5h4.5V17a2.2 2.2 0 0 1-4.5 0zM16 7c2 0 3 2.2 3 5s-1 4.5-3 4.5-3-1.7-3-4.5 1-5 3-5zM14 18.5h4.5V21a2.2 2.2 0 0 1-4.5 0z"
        fill={color}
      />
    </Svg>
  );
}

export function FlameIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3c.5 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.8 1.6-4.3 2.6-5.6.4 1.8 1.3 2.6 2.1 2.9C11 8.6 11 5.5 12 3z"
        fill={color}
      />
    </Svg>
  );
}

export function ForkIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M9 3v6M17 3c-2 1-3 3.5-3 7h3v11"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function MoonIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill={color} />
    </Svg>
  );
}

export function DumbbellIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function GridIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
