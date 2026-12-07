import React from 'react';
import { act } from 'react-test-renderer';
import { HydrationScreen } from '../../src/hydration/screens/HydrationScreen';
import { createMemoryStore } from '../../src/hydration/store';
import { addLog, saveSettings } from '../../src/hydration/repository';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import {
  allText,
  byTestId,
  fakeNotifier,
  renderWith,
} from '../../test/hydrationHelpers';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.useFakeTimers();

const now = new Date(2026, 11, 10, 14, 2);

function seededStore() {
  const store = createMemoryStore();
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, now);
  addLog(store, 300, new Date(2026, 11, 10, 7, 50));
  addLog(store, 250, new Date(2026, 11, 10, 9, 30));
  addLog(store, 250, new Date(2026, 11, 10, 11, 5));
  addLog(store, 500, new Date(2026, 11, 10, 13, 40));
  return store;
}

test('screen shows totals and quick add updates them', async () => {
  const r = await renderWith(<HydrationScreen />, {
    store: seededStore(),
    now: () => now,
    notifier: fakeNotifier(),
  });
  const t = allText(r);
  expect(t).toContain('1,300');
  expect(t).toContain('of 2,500 ml');
  expect(t).toContain('1.2 L to go · 7 h left today');
  expect(t).toContain('Next reminder 15:40');
  expect(t).toContain('4 drinks');

  await act(async () => {
    byTestId(r, 'preset-250')[0].props.onPress();
  });
  expect(allText(r)).toContain('1,550');
  expect(allText(r)).toContain('Added 250 ml');
  await act(async () => {
    jest.advanceTimersByTime(4000);
  });
  expect(allText(r)).not.toContain('Added 250 ml');
  await act(async () => r.unmount());
});

test('goal reached shows celebration instead of remaining', async () => {
  const store = seededStore();
  addLog(store, 1200, new Date(2026, 11, 10, 14, 0));
  const r = await renderWith(<HydrationScreen />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  expect(allText(r)).toContain('Goal reached 🎉');
  await act(async () => r.unmount());
});

test('permission banner when denied', async () => {
  const r = await renderWith(<HydrationScreen />, {
    store: seededStore(),
    now: () => now,
    notifier: fakeNotifier('denied'),
  });
  expect(
    r.root.findAll(n => n.props.testID === 'permission-banner').length,
  ).toBeGreaterThan(0);
  expect(allText(r).some(s => s.startsWith('Next reminder'))).toBe(false);
  await act(async () => r.unmount());
});

test('no banner when permission granted', async () => {
  const r = await renderWith(<HydrationScreen />, {
    store: seededStore(),
    now: () => now,
    notifier: fakeNotifier('granted'),
  });
  expect(
    r.root.findAll(n => n.props.testID === 'permission-banner'),
  ).toHaveLength(0);
  await act(async () => r.unmount());
});
