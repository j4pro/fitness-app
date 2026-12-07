import notifee, { AlarmType, AuthorizationStatus } from '@notifee/react-native';
import { notifications } from '../../src/hydration/notifications';
import type { PlannedReminder } from '../../src/hydration/planner';

const plan: PlannedReminder[] = [
  {
    id: 'hydration-2026-12-10-1540',
    fireAt: new Date(2026, 11, 10, 15, 40),
    title: 'T',
    body: 'B',
  },
];

function permission(status: AuthorizationStatus) {
  (notifee.getNotificationSettings as jest.Mock).mockResolvedValue({
    authorizationStatus: status,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  (notifee.getTriggerNotificationIds as jest.Mock).mockResolvedValue([
    'hydration-2026-12-10-1340',
    'other-1',
  ]);
});

test('applyPlan cancels only hydration triggers then schedules', async () => {
  permission(AuthorizationStatus.AUTHORIZED);
  await expect(notifications.applyPlan(plan, 'ml')).resolves.toBe('scheduled');
  expect(notifee.cancelTriggerNotifications).toHaveBeenCalledWith([
    'hydration-2026-12-10-1340',
  ]);
  expect(notifee.createTriggerNotification).toHaveBeenCalledTimes(1);
  const [n, trigger] = (notifee.createTriggerNotification as jest.Mock).mock
    .calls[0];
  expect(n.id).toBe('hydration-2026-12-10-1540');
  expect(n.data).toEqual({ amountMl: '250' });
  expect(n.ios.categoryId).toBe('hydration-reminder');
  expect(n.android.actions[0]).toEqual({
    title: '+250 ml',
    pressAction: { id: 'quick-log' },
  });
  expect(trigger.timestamp).toBe(plan[0].fireAt.getTime());
  // inexact alarm: no SCHEDULE_EXACT_ALARM permission needed on Android 12+
  expect(trigger.alarmManager).toEqual({
    type: AlarmType.SET_AND_ALLOW_WHILE_IDLE,
  });
});

test('applyPlan with permission denied cancels but schedules nothing', async () => {
  permission(AuthorizationStatus.DENIED);
  await expect(notifications.applyPlan(plan, 'ml')).resolves.toBe('denied');
  expect(notifee.cancelTriggerNotifications).toHaveBeenCalled();
  expect(notifee.createTriggerNotification).not.toHaveBeenCalled();
});

test('ensureSetup registers the oz action title', async () => {
  await notifications.ensureSetup('oz');
  expect(notifee.setNotificationCategories).toHaveBeenCalledWith([
    {
      id: 'hydration-reminder',
      actions: [{ id: 'quick-log', title: '+8 oz' }],
    },
  ]);
});

test('getPermission maps statuses', async () => {
  permission(AuthorizationStatus.NOT_DETERMINED);
  await expect(notifications.getPermission()).resolves.toBe('undetermined');
  permission(AuthorizationStatus.PROVISIONAL);
  await expect(notifications.getPermission()).resolves.toBe('granted');
});
