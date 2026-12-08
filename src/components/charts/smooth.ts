import { useId } from 'react';

export type Pt = [number, number];

const f = (n: number) => Math.round(n * 10) / 10;

/** Smooth curve through the points (Catmull-Rom as cubic Béziers). */
export function smoothPath(points: Pt[]): string {
  if (points.length === 0) {
    return '';
  }
  let d = `M${f(points[0][0])},${f(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(
      p2[1],
    )}`;
  }
  return d;
}

/** SVG-safe unique id (React ids contain colons). */
export function useSvgId(prefix: string): string {
  return `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}
