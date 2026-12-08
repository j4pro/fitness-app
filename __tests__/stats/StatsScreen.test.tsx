import React from 'react';
import { act } from 'react-test-renderer';
import { StatsScreen } from '../../src/stats/StatsScreen';
import { addLog, saveSettings } from '../../src/hydration/repository';
import { createMemoryStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';
import { sampleDay } from '../../test/healthHelpers';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.useFakeTimers();

const thu = new Date(2026, 11, 10, 12);

function store() {
  const s = createMemoryStore();
  saveSettings(s, { ...DEFAULT_SETTINGS, goalMl: 1000, setupDone: true }, thu);
  addLog(s, 1000, new Date(2026, 11, 7, 9));
  addLog(s, 1200, new Date(2026, 11, 8, 9));
  addLog(s, 300, new Date(2026, 11, 9, 9));
  addLog(s, 1000, new Date(2026, 11, 10, 9));
  return s;
}

const pressables = (r: any, id: string) =>
  r.root.findAll(
    (n: any) => n.props.testID === id && typeof n.props.onPress === 'function',
  );

async function render(feature?: 'hydrate' | 'move' | 'fuel') {
  return renderWith(<StatsScreen onOpenDay={jest.fn()} feature={feature} />, {
    store: store(),
    now: () => thu,
    notifier: fakeNotifier(),
  });
}

test('header shows the weekly score in plain words', async () => {
  const r = await render();
  const t = allText(r);
  expect(t).toContain('75');
  expect(t).toContain('You hit 3 of 4 goals this week');
  expect(t).toContain('Good progress');
  await act(async () => r.unmount());
});

test('feature switcher offers All plus live features only', async () => {
  const r = await render();
  expect(pressables(r, 'stats-feature-all')).toHaveLength(1);
  expect(pressables(r, 'stats-feature-hydrate')).toHaveLength(1);
  expect(pressables(r, 'stats-feature-train')).toHaveLength(0);
  await act(async () => r.unmount());
});

test('All shows a goals grid with a cell per feature and day', async () => {
  const r = await render();
  const cell = (key: string) =>
    r.root.findAll((n: any) => n.props.testID === `grid-hydrate-${key}`)[0];
  expect(cell('2026-12-07').props.accessibilityLabel).toContain('reached');
  expect(cell('2026-12-09').props.accessibilityLabel).toContain('missed');
  expect(cell('2026-12-13').props.accessibilityLabel).toContain('not yet');
  await act(async () => r.unmount());
});

test('choosing Hydrate shows its water history', async () => {
  const r = await render();
  await act(async () =>
    pressables(r, 'stats-feature-hydrate')[0].props.onPress(),
  );
  expect(
    r.root.findAll((n: any) => n.props.testID === 'history-screen').length,
  ).toBeGreaterThan(0);
  expect(allText(r)).toContain('Average a day');
  await act(async () => r.unmount());
});

test('Move in Stats shows average steps a day', async () => {
  const s = store();
  s.set('health.day.2026-12-09', JSON.stringify(sampleDay(6000, 300)));
  s.set('health.day.2026-12-10', JSON.stringify(sampleDay(10000, 600)));
  const r = await renderWith(
    <StatsScreen onOpenDay={jest.fn()} feature="move" />,
    {
      store: s,
      now: () => thu,
      notifier: fakeNotifier(),
    },
  );
  const t = allText(r);
  expect(t).toContain('Average a day');
  expect(t).toContain('8,000');
  expect(t).toContain('1 / 2');
  await act(async () => r.unmount());
});

test('Fuel in Stats shows average calories and protein', async () => {
  const s = store();
  s.set(
    'fuel.day.2026-12-10',
    JSON.stringify([
      {
        id: 'a',
        meal: 'lunch',
        name: 'x',
        kcal: 2000,
        protein: 120,
        carbs: 0,
        fat: 0,
        at: 0,
      },
    ]),
  );
  const r = await renderWith(
    <StatsScreen onOpenDay={jest.fn()} feature="fuel" />,
    {
      store: s,
      now: () => thu,
      notifier: fakeNotifier(),
    },
  );
  const t = allText(r);
  expect(t).toContain('Calories a day');
  expect(t).toContain('2,000');
  expect(t).toContain('120 g');
  await act(async () => r.unmount());
});

test('Rest in Stats shows average sleep a night', async () => {
  const s = store();
  const t = (d: number, h: number) => new Date(2026, 11, d, h).getTime();
  s.set(
    'rest.log.2026-12-09',
    JSON.stringify({ bed: t(8, 23), wake: t(9, 6) }),
  );
  s.set(
    'rest.log.2026-12-10',
    JSON.stringify({ bed: t(9, 23), wake: t(10, 8), rating: 4 }),
  );
  const r = await renderWith(
    <StatsScreen onOpenDay={jest.fn()} feature="rest" />,
    {
      store: s,
      now: () => thu,
      notifier: fakeNotifier(),
    },
  );
  const text = allText(r);
  expect(text).toContain('Sleep a night');
  expect(text).toContain('8h');
  expect(text).toContain('1 / 2');
  expect(text).toContain('🤩 Great');
  await act(async () => r.unmount());
});
