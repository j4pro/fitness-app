import { dayKey, totalForDay } from './day';
import {
  EventType,
  notifications,
  QUICK_LOG_ACTION,
  type Notifier,
} from './notifications';
import { goalReachedCopy, planReminders } from './planner';
import { addLog, deleteLog, getDay, loadSettings } from './repository';
import type { KeyValueStore } from './store';
import type { DrinkLog } from './types';
import { actionAmountMl } from './units';

export async function replan(
  store: KeyValueStore,
  now: Date,
  notifier: Notifier = notifications,
): Promise<'scheduled' | 'denied'> {
  const settings = loadSettings(store);
  const plan = planReminders({
    settings,
    today: getDay(store, dayKey(now)),
    now,
  });
  await notifier.ensureSetup(settings.unit);
  return notifier.applyPlan(plan, settings.unit);
}

export async function logDrink(
  store: KeyValueStore,
  ml: number,
  now: Date,
  notifier: Notifier = notifications,
): Promise<DrinkLog> {
  const key = dayKey(now);
  const before = totalForDay(getDay(store, key));
  const log = addLog(store, ml, now);
  const day = getDay(store, key)!;
  const after = totalForDay(day);
  if (before < day.goalMl && after >= day.goalMl) {
    const copy = goalReachedCopy(after, loadSettings(store).unit);
    await notifier.showNow(copy.title, copy.body);
  }
  await replan(store, now, notifier);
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
  await replan(store, now, notifier);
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
