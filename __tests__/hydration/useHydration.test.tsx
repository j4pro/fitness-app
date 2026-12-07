import React from 'react';
import { act } from 'react-test-renderer';
import {
  useHydration,
  type HydrationState,
} from '../../src/hydration/useHydration';
import { createMemoryStore } from '../../src/hydration/store';
import { saveSettings } from '../../src/hydration/repository';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.useFakeTimers();

let latest: HydrationState;
function Probe() {
  latest = useHydration();
  return null;
}

test('rollover at midnight resets today', async () => {
  let now = new Date(2026, 11, 10, 23, 59);
  const store = createMemoryStore();
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, now);
  const r = await renderWith(<Probe />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });

  await act(async () => {
    await latest.add(500);
  });
  expect(latest.total).toBe(500);
  expect(latest.todayKey).toBe('2026-12-10');

  now = new Date(2026, 11, 11, 0, 1);
  await act(async () => {
    jest.advanceTimersByTime(60_000);
  });
  expect(latest.todayKey).toBe('2026-12-11');
  expect(latest.total).toBe(0);
  await act(async () => r.unmount());
});

test('week marks met days and future days', async () => {
  const now = new Date(2026, 11, 10, 14, 0);
  const store = createMemoryStore();
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, now);
  const n = fakeNotifier();
  const r = await renderWith(<Probe />, { store, now: () => now, notifier: n });
  await act(async () => {
    await latest.add(2500);
  });
  const thu = latest.week[3];
  expect(thu).toMatchObject({ isToday: true, pct: 100, met: true });
  expect(latest.week[4].pct).toBeNull();
  expect(latest.week[0]).toMatchObject({ pct: 0, met: false });
  await act(async () => r.unmount());
});

test('undoLast removes the most recent drink', async () => {
  const now = new Date(2026, 11, 10, 14, 0);
  const store = createMemoryStore();
  const r = await renderWith(<Probe />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  await act(async () => {
    await latest.add(250);
    await latest.add(500);
    await latest.undoLast();
  });
  expect(latest.total).toBe(250);
  await act(async () => r.unmount());
});
