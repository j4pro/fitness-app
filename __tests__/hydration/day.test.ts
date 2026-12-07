import {
  atMinute,
  dayKey,
  remainingMl,
  totalForDay,
  weekDays,
} from '../../src/hydration/day';

test('dayKey is local YYYY-MM-DD', () => {
  expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
});

test('atMinute returns local time on the same date', () => {
  const d = atMinute(new Date(2026, 11, 10, 14, 2), 1320);
  expect([
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    d.getHours(),
    d.getMinutes(),
  ]).toEqual([2026, 11, 10, 22, 0]);
});

test('totalForDay counts logs before waking hours', () => {
  const at = new Date(2026, 11, 10, 7, 50).getTime();
  expect(totalForDay({ goalMl: 2500, logs: [{ id: 'a', ml: 300, at }] })).toBe(
    300,
  );
});

test('totalForDay of a missing day is 0', () => {
  expect(totalForDay(undefined)).toBe(0);
});

test('remainingMl never negative', () => {
  expect(
    remainingMl({ goalMl: 2500, logs: [{ id: 'a', ml: 3000, at: 0 }] }, 2500),
  ).toBe(0);
  expect(remainingMl(undefined, 2500)).toBe(2500);
});

test('weekDays Mon–Sun', () => {
  const w = weekDays(new Date(2026, 11, 10, 14, 0)); // Thu
  expect(w.map(d => d.label)).toEqual([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ]);
  expect(w[0].key).toBe('2026-12-07');
  expect(w[3].isToday).toBe(true);
  expect(w[2].isFuture).toBe(false);
  expect(w[4].isFuture).toBe(true);
});

test('weekDays on a Sunday', () => {
  const w = weekDays(new Date(2026, 11, 13));
  expect(w[6].isToday).toBe(true);
  expect(w[0].key).toBe('2026-12-07');
});
