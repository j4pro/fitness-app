import notifee, {
  AndroidImportance,
  RepeatFrequency,
  TriggerType,
} from '@notifee/react-native';

const ID = 'rest-bedtime';
const CHANNEL = 'rest';

/** The next time `minute` (after midnight) comes round. */
export function nextAt(minute: number, now: Date): Date {
  const d = new Date(now);
  d.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
  if (d.getTime() <= now.getTime()) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

/** Daily bedtime reminder; null turns it off. */
export async function scheduleBedtime(
  minute: number | null,
  now: Date = new Date(),
): Promise<void> {
  await notifee.cancelNotification(ID);
  if (minute === null) {
    return;
  }
  await notifee.createChannel({
    id: CHANNEL,
    name: 'Bedtime reminder',
    importance: AndroidImportance.DEFAULT,
  });
  await notifee.createTriggerNotification(
    {
      id: ID,
      title: 'Time to wind down 🌙',
      body: 'Put the screens away and get ready for bed. Good sleep starts now.',
      android: { channelId: CHANNEL, pressAction: { id: 'default' } },
    },
    {
      type: TriggerType.TIMESTAMP,
      timestamp: nextAt(minute, now).getTime(),
      repeatFrequency: RepeatFrequency.DAILY,
    },
  );
}
