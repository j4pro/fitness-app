import {
  historyDays,
  historyStats,
  keyToDate,
  lastNDays,
  monthGrid,
} from '../../src/hydration/history';
import {
  addLog,
  listDayKeys,
  saveSettings,
} from '../../src/hydration/repository';
import { createMemoryStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';

const s = { ...DEFAULT_SETTINGS, setupDone: true };
const now = new Date(2026, 11, 7, 21, 0); // Mon 7 Dec

function seed() {
  const st = createMemoryStore();
  saveSettings(st, s, new Date(2026, 10, 1));
  // day of Dec -> ml
  const data: Record<number, number> = {
    1: 2800,
    2: 1800,
    3: 2550,
    4: 1600,
    5: 2600,
    6: 2500,
    7: 900,
  };
  Object.entries(data).forEach(([d, ml]) =>
    addLog(st, ml, new Date(2026, 11, Number(d), 12)),
  );
  // an older 3-day streak in November
  [20, 21, 22].forEach(d => addLog(st, 2600, new Date(2026, 10, d, 12)));
  return st;
}

test('lastNDays ends today, oldest first', () => {
  expect(lastNDays(now, 3)).toEqual(['2026-12-05', '2026-12-06', '2026-12-07']);
});

test('keyToDate is local midnight', () => {
  const d = keyToDate('2026-12-01');
  expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([
    2026, 11, 1, 0,
  ]);
});

test('listDayKeys returns stored days sorted', () => {
  const keys = listDayKeys(seed());
  expect(keys[0]).toBe('2026-11-20');
  expect(keys[keys.length - 1]).toBe('2026-12-07');
  expect(keys).toHaveLength(10);
});

test('historyDays reports totals, goal and whether met', () => {
  const days = historyDays(
    seed(),
    ['2026-12-01', '2026-12-07', '2026-12-08'],
    s,
  );
  expect(days.map(d => [d.total, d.pct, d.met, d.hasData])).toEqual([
    [2800, 112, true, true],
    [900, 36, false, true],
    [0, 0, false, false],
  ]);
});

test('week stats: average of logged days, goal met, streak, best', () => {
  const st = seed();
  const stats = historyStats(st, s, now, lastNDays(now, 7));
  expect(stats.average).toBe(2107); // (2800+1800+2550+1600+2600+2500+900)/7
  expect(stats.goalMet).toBe(4); // 1, 3, 5, 6
  expect(stats.counted).toBe(7);
  expect(stats.streak).toBe(2); // 5 and 6 met; today not yet, streak still alive
  expect(stats.bestStreak).toBe(3); // 20-22 Nov
  expect(stats.best).toMatchObject({ key: '2026-12-01', total: 2800 });
});

test('streak is 0 once a past day misses', () => {
  const st = createMemoryStore();
  saveSettings(st, s, now);
  addLog(st, 2600, new Date(2026, 11, 4, 12));
  addLog(st, 100, new Date(2026, 11, 6, 12));
  expect(historyStats(st, s, now, lastNDays(now, 7)).streak).toBe(0);
});

test('no data → empty stats', () => {
  const st = createMemoryStore();
  const stats = historyStats(st, s, now, lastNDays(now, 7));
  expect(stats).toMatchObject({
    average: null,
    goalMet: 0,
    streak: 0,
    bestStreak: 0,
    best: null,
  });
});

test('monthGrid pads to a Monday start', () => {
  const g = monthGrid(2026, 11); // Dec 2026 starts on Tuesday
  expect(g[0]).toBeNull();
  expect(g[1]).toBe('2026-12-01');
  expect(g.filter(Boolean)).toHaveLength(31);
});

test('days before the first ever log are not counted as misses', () => {
  const st = createMemoryStore();
  saveSettings(st, s, now);
  addLog(st, 2600, new Date(2026, 11, 6, 12)); // first use: yesterday
  addLog(st, 900, new Date(2026, 11, 7, 12));
  const stats = historyStats(st, s, now, lastNDays(now, 7));
  expect(stats.goalMet).toBe(1);
  expect(stats.counted).toBe(2);
});
