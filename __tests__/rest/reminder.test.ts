import notifee, { RepeatFrequency } from '@notifee/react-native';
import { nextAt, scheduleBedtime } from '../../src/rest/reminder';

test('next reminder is today if still ahead, otherwise tomorrow', () => {
  const now = new Date(2026, 11, 10, 21, 0);
  expect(nextAt(22 * 60 + 30, now).getDate()).toBe(10);
  expect(nextAt(20 * 60, now).getDate()).toBe(11);
  expect(nextAt(20 * 60, now).getHours()).toBe(20);
});

test('turning the reminder on schedules a daily notification; off cancels it', async () => {
  await scheduleBedtime(22 * 60 + 30, new Date(2026, 11, 10, 21, 0));
  const [note, trigger] = (
    notifee.createTriggerNotification as jest.Mock
  ).mock.calls.at(-1);
  expect(note.id).toBe('rest-bedtime');
  expect(note.title).toContain('wind down');
  expect(trigger.repeatFrequency).toBe(RepeatFrequency.DAILY);
  await scheduleBedtime(null);
  expect(notifee.cancelNotification).toHaveBeenCalledWith('rest-bedtime');
});
