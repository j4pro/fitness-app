import { dayKey, totalForDay } from './day';
import {
  EventType,
  notifications,
  QUICK_LOG_ACTION,
  type Notifier,
} from './notifications';
import { goalReachedCopy, planReminders } from './planner';
import {
  addLog,
  deleteLog,
  getDay,
  loadSettings,
  restoreLog,
  updateLog,
} from './repository';
import type { KeyValueStore } from './store';
import type { DrinkLog } from './types';
import { actionAmountMl } from './units';

// Re-plans run one at a time, each reading storage when it starts, so a slower
// earlier run can never overwrite the schedule a later one produced.
let queue: Promise<unknown> = Promise.resolve();

export function replan(
  store: KeyValueStore,
  now: Date,
  notifier: Notifier = notifications,
): Promise<'scheduled' | 'denied'> {
  const run = queue.then(async () => {
    const settings = loadSettings(store);
    const plan = planReminders({
      settings,
      today: getDay(store, dayKey(now)),
      now,
    });
    await notifier.ensureSetup(settings.unit);
    return notifier.applyPlan(plan, settings.unit);
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Like replan, but a notification failure never breaks the caller's flow. */
export async function replanSafely(
  store: KeyValueStore,
  now: Date,
  notifier: Notifier = notifications,
): Promise<'scheduled' | 'denied' | 'failed'> {
  try {
    return await replan(store, now, notifier);
  } catch (e) {
    console.warn('Could not schedule hydration reminders', e);
    return 'failed';
  }
}

export function logDrink(
  store: KeyValueStore,
  ml: number,
  now: Date,
  notifier: Notifier = notifications,
): Promise<DrinkLog> {
  return logDrinkAt(store, ml, now, now, notifier);
}

/**
 * Log a drink at a specific time (now, or one you forgot earlier). Celebrates
 * only when it completes today's goal; reminders are always re-planned from now.
 */
export async function logDrinkAt(
  store: KeyValueStore,
  ml: number,
  at: Date,
  now: Date,
  notifier: Notifier = notifications,
): Promise<DrinkLog> {
  const key = dayKey(at);
  const before = totalForDay(getDay(store, key));
  const log = addLog(store, ml, at);
  const day = getDay(store, key)!;
  const after = totalForDay(day);
  const isToday = key === dayKey(now);
  if (isToday && before < day.goalMl && after >= day.goalMl) {
    const copy = goalReachedCopy(after, loadSettings(store).unit);
    try {
      await notifier.showNow(copy.title, copy.body);
    } catch (e) {
      console.warn('Could not show goal notification', e);
    }
  }
  await replanSafely(store, now, notifier);
  return log;
}

export async function removeDrink(
  store: KeyValueStore,
  key: string,
  id: string,
  now: Date,
  notifier: Notifier = notifications,
): Promise<void> {
  deleteLog(store, key, id);
  await replanSafely(store, now, notifier);
}

export async function editDrink(
  store: KeyValueStore,
  key: string,
  id: string,
  ml: number,
  now: Date,
  notifier: Notifier = notifications,
): Promise<void> {
  updateLog(store, key, id, ml);
  await replanSafely(store, now, notifier);
}

export async function restoreDrink(
  store: KeyValueStore,
  log: DrinkLog,
  now: Date,
  notifier: Notifier = notifications,
): Promise<void> {
  restoreLog(store, log);
  await replanSafely(store, now, notifier);
}

export interface NotificationEventLike {
  type: number;
  detail: {
    pressAction?: { id: string };
    notification?: {
      id?: string;
      data?: Record<string, string | number | object>;
    };
  };
}

export async function handleNotificationEvent(
  event: NotificationEventLike,
  store: KeyValueStore,
  now: Date,
  notifier: Notifier = notifications,
): Promise<void> {
  if (
    event.type !== EventType.ACTION_PRESS ||
    event.detail.pressAction?.id !== QUICK_LOG_ACTION
  ) {
    return;
  }
  const n = event.detail.notification;
  const amount =
    Number(n?.data?.amountMl) || actionAmountMl(loadSettings(store).unit);
  await logDrink(store, amount, now, notifier);
  if (n?.id) {
    await notifier.cancel(n.id);
  }
}
