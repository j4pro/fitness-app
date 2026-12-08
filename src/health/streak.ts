import { addDays, dayKey } from '../hydration/day';
import type { KeyValueStore } from '../hydration/store';

/**
 * Days in a row a goal was met, counting back from today (or from
 * yesterday when today isn't done yet). Stops at the first miss or gap.
 */
export function daysInARow(
  store: KeyValueStore,
  now: Date,
  met: (store: KeyValueStore, key: string) => boolean | null,
  max = 365,
): number {
  let n = 0;
  let start = 0;
  if (met(store, dayKey(now)) !== true) {
    start = 1;
  }
  for (let i = start; i < max; i++) {
    if (met(store, dayKey(addDays(now, -i))) !== true) {
      break;
    }
    n += 1;
  }
  return n;
}
