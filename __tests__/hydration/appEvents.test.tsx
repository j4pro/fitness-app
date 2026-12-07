import React from 'react';
import { act } from 'react-test-renderer';
import { EventType } from '@notifee/react-native';
import { Root } from '../../App';
import {
  useHydration,
  type HydrationState,
} from '../../src/hydration/useHydration';
import { createMemoryStore } from '../../src/hydration/store';
import { getDay, saveSettings } from '../../src/hydration/repository';
import { totalForDay } from '../../src/hydration/day';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.useFakeTimers();

const now = new Date(2026, 11, 10, 14, 0);

function setup() {
  const store = createMemoryStore();
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, now);
  const n = fakeNotifier();
  let handler: ((e: { type: number; detail: object }) => unknown) | undefined;
  n.subscribe.mockImplementation(h => {
    handler = h;
    return () => {};
  });
  return {
    store,
    n,
    fire: (e: { type: number; detail: object }) => handler?.(e),
  };
}

let a: HydrationState;
let b: HydrationState;
const ProbeA = () => {
  a = useHydration();
  return null;
};
const ProbeB = () => {
  b = useHydration();
  return null;
};

test('a foreground "+250 ml" press is logged once with several screens mounted', async () => {
  const { store, n, fire } = setup();
  const r = await renderWith(
    <>
      <ProbeA />
      <ProbeB />
    </>,
    { store, now: () => now, notifier: n },
  );
  expect(n.subscribe).toHaveBeenCalledTimes(1);
  await act(async () => {
    await fire({
      type: EventType.ACTION_PRESS,
      detail: {
        pressAction: { id: 'quick-log' },
        notification: { id: 'hydration-x', data: { amountMl: '250' } },
      },
    });
  });
  expect(totalForDay(getDay(store, '2026-12-10'))).toBe(250);
  expect(a.total).toBe(250);
  expect(b.total).toBe(250);
  await act(async () => r.unmount());
});

test('tapping a notification opens the Hydration tab', async () => {
  const { store, n, fire } = setup();
  const r = await renderWith(<Root />, { store, now: () => now, notifier: n });
  expect(
    r.root.findAll(x => x.props.testID === 'hydration-screen'),
  ).toHaveLength(0);
  await act(async () => {
    await fire({
      type: EventType.PRESS,
      detail: { notification: { id: 'x' } },
    });
  });
  expect(
    r.root.findAll(x => x.props.testID === 'hydration-screen').length,
  ).toBeGreaterThan(0);
  await act(async () => r.unmount());
});

test('opening the app from a notification lands on the Hydration tab', async () => {
  const { store, n } = setup();
  n.getInitialNotification.mockResolvedValue({ pressActionId: 'default' });
  const r = await renderWith(<Root />, { store, now: () => now, notifier: n });
  await act(async () => {});
  expect(
    r.root.findAll(x => x.props.testID === 'hydration-screen').length,
  ).toBeGreaterThan(0);
  await act(async () => r.unmount());
});

test('a failing schedule does not break logging in the UI', async () => {
  const { store, n } = setup();
  n.applyPlan.mockRejectedValue(new Error('schedule failed'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const r = await renderWith(<ProbeA />, {
    store,
    now: () => now,
    notifier: n,
  });
  await act(async () => {
    await a.add(250);
  });
  expect(a.total).toBe(250);
  warn.mockRestore();
  await act(async () => r.unmount());
});
