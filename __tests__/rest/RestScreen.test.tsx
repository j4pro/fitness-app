import React from 'react';
import { act } from 'react-test-renderer';
import notifee from '@notifee/react-native';
import { RestScreen } from '../../src/rest/RestScreen';
import { loadRestSettings, nightFor } from '../../src/rest/sleep';
import { createMemoryStore } from '../../src/hydration/store';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useIsFocused: () => true,
}));
jest.useFakeTimers();

const now = new Date(2026, 11, 10, 9);
const press = async (r: any, id: string) =>
  act(async () =>
    r.root
      .findAll(
        (n: any) =>
          n.props.testID === id && typeof n.props.onPress === 'function',
      )[0]
      .props.onPress(),
  );

async function render(store = createMemoryStore()) {
  const r = await renderWith(<RestScreen onBack={jest.fn()} />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  return { r, store };
}

test('a night from health data shows duration, times and stages', async () => {
  const store = createMemoryStore();
  const t = (d: number, h: number, m = 0) =>
    new Date(2026, 11, d, h, m).getTime();
  store.set(
    'rest.health.2026-12-10',
    JSON.stringify([
      { start: t(9, 23, 5), end: t(10, 2, 0), stage: 'light' },
      { start: t(10, 2, 0), end: t(10, 3, 40), stage: 'deep' },
      { start: t(10, 3, 40), end: t(10, 6, 25), stage: 'rem' },
    ]),
  );
  const { r } = await render(store);
  const text = allText(r);
  expect(text).toContain('7h 20m');
  expect(text).toContain('23:05 → 06:25 · goal 8h');
  expect(text).toContain('Deep sleep 1h 40m');
  await act(async () => r.unmount());
});

test('logging a night by hand and rating it', async () => {
  const { r, store } = await render();
  expect(allText(r)).toContain('No sleep recorded · goal 8h');
  await press(r, 'rest-log');
  await press(r, 'rest-log-save');
  expect(nightFor(store, '2026-12-10')?.minutes).toBe(480);
  await press(r, 'rate-3');
  expect(nightFor(store, '2026-12-10')?.rating).toBe(3);
  await act(async () => r.unmount());
});

test('the bedtime reminder can be turned on', async () => {
  const { r, store } = await render();
  await press(r, 'reminder-toggle');
  expect(loadRestSettings(store).reminderMin).toBe(22 * 60 + 30);
  expect(notifee.createTriggerNotification).toHaveBeenCalled();
  await act(async () => r.unmount());
});
