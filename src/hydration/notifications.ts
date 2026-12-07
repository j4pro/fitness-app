// The only module that talks to Notifee. Swap the implementation here if the
// notification library ever changes; the rest of the app uses `Notifier`.
import notifee, {
  AlarmType,
  AndroidImportance,
  AuthorizationStatus,
  TriggerType,
} from '@notifee/react-native';
import { REMINDER_ID_PREFIX, type PlannedReminder } from './planner';
import type { Unit } from './types';
import { actionAmountMl, formatAmount } from './units';

export { EventType } from '@notifee/react-native';

export const CHANNEL_ID = 'hydration';
export const CATEGORY_ID = 'hydration-reminder';
export const QUICK_LOG_ACTION = 'quick-log';

export type Permission = 'granted' | 'denied' | 'undetermined';

export interface Notifier {
  ensureSetup(unit: Unit): Promise<void>;
  requestPermission(): Promise<'granted' | 'denied'>;
  getPermission(): Promise<Permission>;
  applyPlan(
    plan: PlannedReminder[],
    unit: Unit,
  ): Promise<'scheduled' | 'denied'>;
  showNow(title: string, body: string): Promise<void>;
  cancel(id: string): Promise<void>;
  /** The notification (if any) whose tap launched the app. */
  getInitialNotification?(): Promise<{ pressActionId?: string } | null>;
  /** Listen for notification events while the app is in the foreground. */
  subscribe?(
    handler: (event: { type: number; detail: object }) => void,
  ): () => void;
}

const actionTitle = (unit: Unit) =>
  `+${formatAmount(actionAmountMl(unit), unit)}`;

function toPermission(status: AuthorizationStatus): Permission {
  if (
    status === AuthorizationStatus.AUTHORIZED ||
    status === AuthorizationStatus.PROVISIONAL
  ) {
    return 'granted';
  }
  return status === AuthorizationStatus.DENIED ? 'denied' : 'undetermined';
}

export const notifications: Notifier = {
  async ensureSetup(unit) {
    await notifee.createChannel({
      id: CHANNEL_ID,
      name: 'Hydration reminders',
      importance: AndroidImportance.DEFAULT,
    });
    await notifee.setNotificationCategories([
      {
        id: CATEGORY_ID,
        actions: [{ id: QUICK_LOG_ACTION, title: actionTitle(unit) }],
      },
    ]);
  },

  async requestPermission() {
    const s = await notifee.requestPermission();
    return toPermission(s.authorizationStatus) === 'granted'
      ? 'granted'
      : 'denied';
  },

  async getPermission() {
    const s = await notifee.getNotificationSettings();
    return toPermission(s.authorizationStatus);
  },

  async applyPlan(plan, unit) {
    const pending = await notifee.getTriggerNotificationIds();
    await notifee.cancelTriggerNotifications(
      pending.filter(id => id.startsWith(REMINDER_ID_PREFIX)),
    );
    if ((await this.getPermission()) !== 'granted') {
      return 'denied';
    }
    const amountMl = String(actionAmountMl(unit));
    for (const r of plan) {
      await notifee.createTriggerNotification(
        {
          id: r.id,
          title: r.title,
          body: r.body,
          data: { amountMl },
          ios: { categoryId: CATEGORY_ID },
          android: {
            channelId: CHANNEL_ID,
            pressAction: { id: 'default' },
            actions: [
              {
                title: actionTitle(unit),
                pressAction: { id: QUICK_LOG_ACTION },
              },
            ],
          },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: r.fireAt.getTime(),
          alarmManager: { type: AlarmType.SET_AND_ALLOW_WHILE_IDLE },
        },
      );
    }
    return 'scheduled';
  },

  async showNow(title, body) {
    await notifee.displayNotification({
      title,
      body,
      android: { channelId: CHANNEL_ID, pressAction: { id: 'default' } },
    });
  },

  async cancel(id) {
    await notifee.cancelNotification(id);
  },

  async getInitialNotification() {
    const initial = await notifee.getInitialNotification();
    return initial ? { pressActionId: initial.pressAction?.id } : null;
  },

  subscribe(handler) {
    return notifee.onForegroundEvent(handler);
  },
};
