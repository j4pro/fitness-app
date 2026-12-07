import { EventType } from '@notifee/react-native';
import { addLog, getDay, saveSettings } from '../../src/hydration/repository';
import {
  handleNotificationEvent,
  logDrink,
  logDrinkAt,
  removeDrink,
  replan,
} from '../../src/hydration/replan';
import { createMemoryStore } from '../../src/hydration/store';
import { totalForDay } from '../../src/hydration/day';
import { DEFAULT_SETTINGS, type Unit } from '../../src/hydration/types';
import type { Notifier } from '../../src/hydration/notifications';
import type { PlannedReminder } from '../../src/hydration/planner';

const t = (h: number, m = 0) => new Date(2026, 11, 10, h, m);

function fakeNotifier(result: 'scheduled' | 'denied' = 'scheduled') {
  const plans: PlannedReminder[][] = [];
  const n: jest.Mocked<Notifier> = {
    ensureSetup: jest.fn(async (_unit: Unit) => {}),
    requestPermission: jest.fn(async () => 'granted' as const),
    getPermission: jest.fn(async () => 'granted' as const),
    applyPlan: jest.fn(async (plan: PlannedReminder[], _unit: Unit) => {
      plans.push(plan);
      return result;
    }),
    showNow: jest.fn(async (_title: string, _body: string) => {}),
    cancel: jest.fn(async (_id: string) => {}),
  };
  return { n, plans, lastPlan: () => plans[plans.length - 1] };
}

function seeded() {
  const st = createMemoryStore();
  saveSettings(st, { ...DEFAULT_SETTINGS, setupDone: true }, t(8));
  return st;
}

test('logDrink crossing goal shows goal reached once and plans no more today', async () => {
  const st = seeded();
  addLog(st, 2300, t(12));
  const f = fakeNotifier();
  await logDrink(st, 250, t(15), f.n);
  expect(f.n.showNow).toHaveBeenCalledTimes(1);
  expect(f.n.showNow).toHaveBeenCalledWith(
    'Goal reached 🎉',
    'You drank 2.6 L today. Nice work!',
  );
  expect(f.lastPlan().some(r => r.id.includes('2026-12-10'))).toBe(false);
  expect(f.lastPlan().some(r => r.id.includes('2026-12-11'))).toBe(true);
  await logDrink(st, 250, t(15, 30), f.n);
  expect(f.n.showNow).toHaveBeenCalledTimes(1);
});

test('logDrink below goal re-plans from the new log', async () => {
  const st = seeded();
  const f = fakeNotifier();
  await logDrink(st, 250, t(14), f.n);
  expect(f.n.showNow).not.toHaveBeenCalled();
  expect(f.lastPlan()[0].fireAt).toEqual(t(16));
  expect(f.lastPlan()[0].body).toBe('2.3 L to go · 6 h left today');
});

test('deleting a log after goal reached brings reminders back', async () => {
  const st = seeded();
  const f = fakeNotifier();
  await logDrink(st, 2000, t(12), f.n);
  const last = await logDrink(st, 500, t(13), f.n);
  expect(f.lastPlan().some(r => r.id.includes('2026-12-10'))).toBe(false);
  await removeDrink(st, '2026-12-10', last.id, t(13, 5), f.n);
  expect(f.lastPlan().some(r => r.id.includes('2026-12-10'))).toBe(true);
});

test('quick-log action from background logs amount and re-plans', async () => {
  const st = seeded();
  const f = fakeNotifier();
  await handleNotificationEvent(
    {
      type: EventType.ACTION_PRESS,
      detail: {
        pressAction: { id: 'quick-log' },
        notification: {
          id: 'hydration-2026-12-10-1540',
          data: { amountMl: '250' },
        },
      },
    },
    st,
    t(15, 41),
    f.n,
  );
  expect(totalForDay(getDay(st, '2026-12-10'))).toBe(250);
  expect(f.n.applyPlan).toHaveBeenCalled();
  expect(f.n.cancel).toHaveBeenCalledWith('hydration-2026-12-10-1540');
});

test('other notification events are ignored', async () => {
  const st = seeded();
  const f = fakeNotifier();
  await handleNotificationEvent(
    { type: EventType.PRESS, detail: { notification: { id: 'x' } } },
    st,
    t(15),
    f.n,
  );
  expect(getDay(st, '2026-12-10')).toBeUndefined();
  expect(f.n.applyPlan).not.toHaveBeenCalled();
});

test('permission denied → replan returns denied without throwing', async () => {
  const st = seeded();
  const f = fakeNotifier('denied');
  await expect(replan(st, t(9), f.n)).resolves.toBe('denied');
});

test('replan registers the notification category for the current unit', async () => {
  const st = createMemoryStore();
  saveSettings(st, { ...DEFAULT_SETTINGS, unit: 'oz' }, t(8));
  const f = fakeNotifier();
  await replan(st, t(9), f.n);
  expect(f.n.ensureSetup).toHaveBeenCalledWith('oz');
  expect(f.n.applyPlan).toHaveBeenCalledWith(expect.any(Array), 'oz');
});

test('re-plans never overlap and the last one wins', async () => {
  const st = seeded();
  const f = fakeNotifier();
  let inFlight = 0;
  let maxInFlight = 0;
  f.n.applyPlan.mockImplementation(async (plan: PlannedReminder[]) => {
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise<void>(resolve => setImmediate(resolve));
    inFlight--;
    f.plans.push(plan);
    return 'scheduled';
  });
  await Promise.all([
    logDrink(st, 250, t(12), f.n),
    logDrink(st, 2250, t(12, 1), f.n),
  ]);
  expect(maxInFlight).toBe(1);
  expect(f.lastPlan().some(r => r.id.includes('2026-12-10'))).toBe(false);
});

test('logging still saves when notifications fail', async () => {
  const st = seeded();
  const f = fakeNotifier();
  f.n.showNow.mockRejectedValue(new Error('display failed'));
  f.n.applyPlan.mockRejectedValue(new Error('schedule failed'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  await expect(logDrink(st, 2500, t(12), f.n)).resolves.toBeDefined();
  expect(totalForDay(getDay(st, '2026-12-10'))).toBe(2500);
  await expect(
    removeDrink(
      st,
      '2026-12-10',
      getDay(st, '2026-12-10')!.logs[0].id,
      t(12, 5),
      f.n,
    ),
  ).resolves.toBeUndefined();
  expect(totalForDay(getDay(st, '2026-12-10'))).toBe(0);
  warn.mockRestore();
});

test('logging a forgotten drink on a past day saves it there and never celebrates', async () => {
  const st = seeded();
  addLog(st, 2300, new Date(2026, 11, 9, 12));
  const f = fakeNotifier();
  await logDrinkAt(st, 250, new Date(2026, 11, 9, 21, 30), t(10), f.n);
  expect(totalForDay(getDay(st, '2026-12-09'))).toBe(2550);
  expect(getDay(st, '2026-12-10')).toBeUndefined();
  expect(f.n.showNow).not.toHaveBeenCalled();
  expect(f.n.applyPlan).toHaveBeenCalled();
});

test('a forgotten drink earlier today re-plans from now, not from the drink time', async () => {
  const st = seeded();
  const f = fakeNotifier();
  await logDrinkAt(st, 250, t(9), t(15), f.n);
  expect(getDay(st, '2026-12-10')!.logs[0].at).toBe(t(9).getTime());
  expect(f.lastPlan().every(r => r.fireAt > t(15))).toBe(true);
});
