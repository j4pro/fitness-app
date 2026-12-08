import {
  formatSleep,
  loadRestSettings,
  logNight,
  nightFor,
  nightFromStages,
  setRating,
} from '../../src/rest/sleep';
import { createMemoryStore } from '../../src/hydration/store';

const t = (d: number, h: number, m = 0) =>
  new Date(2026, 11, d, h, m).getTime();

test('a night from stages: first to last asleep, minus time awake', () => {
  const n = nightFromStages([
    { start: t(9, 22, 50), end: t(9, 23, 5), stage: 'inBed' },
    { start: t(9, 23, 5), end: t(10, 1, 0), stage: 'light' },
    { start: t(10, 1, 0), end: t(10, 2, 30), stage: 'deep' },
    { start: t(10, 2, 30), end: t(10, 2, 50), stage: 'awake' },
    { start: t(10, 2, 50), end: t(10, 6, 25), stage: 'rem' },
  ])!;
  expect(new Date(n.bed).getHours()).toBe(23);
  expect(new Date(n.wake).getMinutes()).toBe(25);
  expect(n.minutes).toBe(7 * 60);
  expect(n.byStage).toMatchObject({
    light: 115,
    deep: 90,
    awake: 20,
    rem: 215,
  });
});

test('no asleep stages means no night', () => {
  expect(
    nightFromStages([{ start: t(9, 23), end: t(10, 6), stage: 'inBed' }]),
  ).toBeNull();
});

test('a hand-logged night wins over health data and keeps its rating', () => {
  const s = createMemoryStore();
  s.set(
    'rest.health.2026-12-10',
    JSON.stringify([{ start: t(9, 23), end: t(10, 7), stage: 'asleep' }]),
  );
  expect(nightFor(s, '2026-12-10')?.minutes).toBe(480);
  logNight(s, '2026-12-10', t(9, 22, 30), t(10, 6, 0));
  setRating(s, '2026-12-10', 3);
  const n = nightFor(s, '2026-12-10')!;
  expect(n.source).toBe('you');
  expect(n.minutes).toBe(450);
  expect(n.rating).toBe(3);
});

test('durations read plainly', () => {
  expect(formatSleep(440)).toBe('7h 20m');
  expect(formatSleep(480)).toBe('8h');
  expect(formatSleep(35)).toBe('35m');
});

test('settings default to an 8 hour goal with the reminder off', () => {
  expect(loadRestSettings(createMemoryStore())).toEqual({
    goalMin: 480,
    reminderMin: null,
  });
});
