import React from 'react';
import { act } from 'react-test-renderer';
import {
  normalizeDay,
  readDay,
  refreshDay,
} from '../../src/health/cache';
import { fakeSource, sampleDay } from '../../test/healthHelpers';
import {
  HealthProvider,
  useHealthAccess,
  useHealthDay,
} from '../../src/health/HealthContext';
import { createMemoryStore } from '../../src/hydration/store';
import { Text } from '../../src/components/Text';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';

const now = new Date(2026, 11, 10, 14);

test('normalizeDay pads hours to 24 and drops bad numbers', () => {
  const d = normalizeDay({
    steps: [1, 2],
    activeKcal: [NaN as unknown as number],
    restingKcal: -5,
    distanceM: 1200,
    floors: 3,
    activeMin: 20,
  });
  expect(d.steps).toHaveLength(24);
  expect(d.steps.slice(0, 3)).toEqual([1, 2, 0]);
  expect(d.activeKcal[0]).toBe(0);
  expect(d.restingKcal).toBe(0);
});

test('refreshDay caches the day; a failure keeps the previous copy', async () => {
  const store = createMemoryStore();
  const src = fakeSource({ '2026-12-10': sampleDay(5420, 400) });
  const day = await refreshDay(src, store, '2026-12-10');
  expect(day?.steps.reduce((a, b) => a + b, 0)).toBe(5420);
  expect(readDay(store, '2026-12-10')).toEqual(day);
  src.getDay.mockRejectedValueOnce(new Error('offline'));
  expect(await refreshDay(src, store, '2026-12-10')).toEqual(day);
});

function Probe() {
  const { day } = useHealthDay('2026-12-10');
  const { status, connect } = useHealthAccess();
  const steps = day ? day.steps.reduce((a, b) => a + b, 0) : 'none';
  return (
    <Text testID="probe" onPress={connect}>{`${status}:${steps}`}</Text>
  );
}

test('connecting fetches today and the hook updates', async () => {
  const store = createMemoryStore();
  const src = fakeSource({ '2026-12-10': sampleDay(5420, 400) });
  const r = await renderWith(
    <HealthProvider source={src}>
      <Probe />
    </HealthProvider>,
    { store, now: () => now, notifier: fakeNotifier() },
  );
  expect(allText(r)).toContain('not-connected:none');
  await act(async () => {
    r.root.findByProps({ testID: 'probe' }).props.onPress();
  });
  expect(src.requestAccess).toHaveBeenCalled();
  expect(allText(r)).toContain('connected:5420');
  await act(async () => r.unmount());
});

test('an unavailable source says so and never asks for access', async () => {
  const store = createMemoryStore();
  const src = fakeSource({}, 'unavailable');
  const r = await renderWith(
    <HealthProvider source={src}>
      <Probe />
    </HealthProvider>,
    { store, now: () => now, notifier: fakeNotifier() },
  );
  expect(allText(r)).toContain('unavailable:none');
  await act(async () => r.unmount());
});
