import { addDays, dayKey, totalForDay } from './day';
import { getDay, listDayKeys } from './repository';
import type { KeyValueStore } from './store';
import type { HydrationSettings } from './types';

export interface HistoryDay {
  key: string;
  date: Date;
  total: number;
  goal: number;
  /** Percent of that day's goal, rounded. */
  pct: number;
  met: boolean;
  hasData: boolean;
}

export interface HistoryStats {
  /** Mean ml over days in range that have any drinks; null if none. */
  average: number | null;
  goalMet: number;
  /** Days in range from the first ever log up to and including today. */
  counted: number;
  /** Consecutive days meeting the goal, ending today (or yesterday if today isn't met yet). */
  streak: number;
  bestStreak: number;
  best: HistoryDay | null;
}

export function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** The last n day keys ending today, oldest first. */
export function lastNDays(now: Date, n: number): string[] {
  return Array.from({ length: n }, (_, i) => dayKey(addDays(now, i - n + 1)));
}

/** Calendar cells for a month, padded with nulls to start on Monday. */
export function monthGrid(year: number, month0: number): (string | null)[] {
  const first = new Date(year, month0, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(year, month0 + 1, 0).getDate();
  return [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) =>
      dayKey(new Date(year, month0, i + 1)),
    ),
  ];
}

export function historyDays(
  store: KeyValueStore,
  keys: string[],
  settings: HydrationSettings,
): HistoryDay[] {
  return keys.map(key => {
    const rec = getDay(store, key);
    const goal = rec?.goalMl ?? settings.goalMl;
    const total = totalForDay(rec);
    const pct = goal ? Math.round((total / goal) * 100) : 0;
    return {
      key,
      date: keyToDate(key),
      total,
      goal,
      pct,
      met: total >= goal,
      hasData: !!rec && rec.logs.length > 0,
    };
  });
}

function metOn(store: KeyValueStore, key: string, settings: HydrationSettings) {
  return historyDays(store, [key], settings)[0].met;
}

export function historyStats(
  store: KeyValueStore,
  settings: HydrationSettings,
  now: Date,
  keys: string[],
): HistoryStats {
  const todayKey = dayKey(now);
  // Only days from the first ever log up to today count (no "misses" before install).
  const first = listDayKeys(store)[0] ?? todayKey;
  const days = historyDays(
    store,
    keys.filter(k => k >= first && k <= todayKey),
    settings,
  );
  const logged = days.filter(d => d.hasData);
  const average = logged.length
    ? Math.round(logged.reduce((s, d) => s + d.total, 0) / logged.length)
    : null;
  const best = logged.reduce<HistoryDay | null>(
    (b, d) => (!b || d.total > b.total ? d : b),
    null,
  );

  // Current streak: today counts if met; otherwise it's still "in progress".
  let streak = 0;
  let cursor = metOn(store, todayKey, settings) ? now : addDays(now, -1);
  while (metOn(store, dayKey(cursor), settings)) {
    streak++;
    cursor = addDays(cursor, -1);
  }

  // Best streak across everything stored.
  let bestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of listDayKeys(store)) {
    const consecutive = prev && dayKey(addDays(keyToDate(prev), 1)) === key;
    if (metOn(store, key, settings)) {
      run = consecutive ? run + 1 : 1;
      bestStreak = Math.max(bestStreak, run);
    } else {
      run = 0;
    }
    prev = key;
  }

  return {
    average,
    goalMet: days.filter(d => d.met).length,
    counted: days.length,
    streak,
    bestStreak,
    best,
  };
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "Tue 1 Dec" */
export function formatDayLabel(key: string): string {
  const d = keyToDate(key);
  return `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
}
