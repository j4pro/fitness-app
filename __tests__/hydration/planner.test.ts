import { goalReachedCopy, planReminders } from '../../src/hydration/planner';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';

const s = { ...DEFAULT_SETTINGS, setupDone: true };
const t = (h: number, m = 0) => new Date(2026, 11, 10, h, m);
const today = {
  goalMl: 2500,
  logs: [
    { id: '1', ml: 300, at: t(7, 50).getTime() },
    { id: '2', ml: 250, at: t(9, 30).getTime() },
    { id: '3', ml: 250, at: t(11, 5).getTime() },
    { id: '4', ml: 500, at: t(13, 40).getTime() },
  ],
}; // 1300 ml

test('today slots anchor on last log', () => {
  const r = planReminders({ settings: s, today, now: t(14, 2), daysAhead: 0 });
  expect(r.map(x => x.fireAt)).toEqual([
    t(15, 40),
    t(17, 40),
    t(19, 40),
    t(21, 40),
  ]);
  expect(r[0].body).toBe('Halfway there! 1.2 L left · 6 h to go');
  expect(r[0].title).toBe('Keep it up 💧');
  expect(r[3].body).toBe("Last call — 1.2 L to hit today's goal");
  expect(r[3].title).toBe('Last call 💧');
  expect(r[0].id).toBe('hydration-2026-12-10-1540');
});

test('below half uses default copy', () => {
  const r = planReminders({
    settings: s,
    today: undefined,
    now: t(7),
    daysAhead: 0,
  });
  expect(r[0].fireAt).toEqual(t(10));
  expect(r[0].title).toBe('Time for water 💧');
  expect(r[0].body).toBe('2.5 L to go · 12 h left today');
});

test('goal met → nothing today, future days still planned', () => {
  const r = planReminders({
    settings: s,
    today: { goalMl: 2500, logs: [{ id: 'x', ml: 2500, at: t(12).getTime() }] },
    now: t(12, 5),
  });
  expect(r.every(x => !x.id.includes('2026-12-10'))).toBe(true);
  expect(
    r.filter(x => x.id.includes('2026-12-11')).map(x => x.fireAt.getHours()),
  ).toEqual([10, 12, 14, 16, 18, 20]);
  expect(r.some(x => x.id.includes('2026-12-12'))).toBe(true);
  expect(r.some(x => x.id.includes('2026-12-13'))).toBe(false);
});

test('future days use the current settings goal', () => {
  const r = planReminders({
    settings: { ...s, goalMl: 3000 },
    today: undefined,
    now: t(22, 30),
    daysAhead: 1,
  });
  expect(r[0].body).toBe('3 L to go · 12 h left today');
});

test('after waking hours → nothing today', () => {
  expect(
    planReminders({
      settings: s,
      today: undefined,
      now: t(22, 30),
      daysAhead: 0,
    }),
  ).toEqual([]);
});

test('disabled → empty', () => {
  expect(
    planReminders({
      settings: { ...s, remindersEnabled: false },
      today: undefined,
      now: t(9),
    }),
  ).toEqual([]);
});

test('oz copy', () => {
  const r = planReminders({
    settings: { ...s, unit: 'oz' },
    today: undefined,
    now: t(7),
    daysAhead: 0,
  });
  expect(r[0].body).toBe('85 oz to go · 12 h left today');
});

test('never more than 60', () => {
  const r = planReminders({
    settings: { ...s, intervalMin: 60, wakeStartMin: 0, wakeEndMin: 1439 },
    today: undefined,
    now: t(0),
    daysAhead: 2,
  });
  expect(r.length).toBe(60);
  expect(r[0].fireAt).toEqual(t(1));
});

test('goalReachedCopy', () => {
  expect(goalReachedCopy(2600, 'ml')).toEqual({
    title: 'Goal reached 🎉',
    body: 'You drank 2.6 L today. Nice work!',
  });
});

test('nothing is planned before first-run setup is done', () => {
  expect(
    planReminders({
      settings: { ...s, setupDone: false },
      today: undefined,
      now: t(7),
    }),
  ).toEqual([]);
});
