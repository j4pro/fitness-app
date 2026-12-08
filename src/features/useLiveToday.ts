import { liveFeatures } from './registry';
import type { FeatureId, FeatureToday } from './types';

const LIVE = liveFeatures();

/** Today's summary for every live feature (fixed order, so hooks are stable). */
export function useLiveToday(): Partial<Record<FeatureId, FeatureToday>> {
  const out: Partial<Record<FeatureId, FeatureToday>> = {};
  for (const f of LIVE) {
    if (f.useToday) {
      out[f.id] = f.useToday();
    }
  }
  return out;
}

/** Average progress of features that have data today, as 0–100. */
export function overallPercent(
  today: Partial<Record<FeatureId, FeatureToday>>,
): number {
  const ps = Object.values(today)
    .map(t => t?.progress)
    .filter((p): p is number => typeof p === 'number');
  return ps.length
    ? Math.round((ps.reduce((a, b) => a + b, 0) / ps.length) * 100)
    : 0;
}
