import React from 'react';
import { act } from 'react-test-renderer';
import { FuelScreen } from '../../src/fuel/FuelScreen';
import { dayEntries } from '../../src/fuel/log';
import { createMemoryStore } from '../../src/hydration/store';
import { saveProfile } from '../../src/profile/profile';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.useFakeTimers();

const now = new Date(2026, 11, 10, 13);
const body = {
  sex: 'male' as const,
  birthYear: 1996,
  heightCm: 180,
  weightKg: 75,
  activity: 'moderate' as const,
  goal: 'build' as const,
};

const press = async (r: any, id: string) =>
  act(async () =>
    r.root
      .findAll(
        (n: any) =>
          n.props.testID === id && typeof n.props.onPress === 'function',
      )[0]
      .props.onPress(),
  );

beforeEach(() => {
  (globalThis as any).fetch = jest.fn(async () => {
    throw new Error('offline');
  });
});

test('without body details Fuel offers setup', async () => {
  const store = createMemoryStore();
  const r = await renderWith(<FuelScreen onBack={jest.fn()} />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  expect(allText(r)).toContain('Set up Fuel');
  await press(r, 'fuel-setup');
  await press(r, 'fuel-setup-save');
  expect(allText(r)).toContain('LEFT');
  await act(async () => r.unmount());
});

test('adding an everyday food from search logs it to the meal', async () => {
  const store = createMemoryStore();
  saveProfile(store, { name: '', body });
  const r = await renderWith(<FuelScreen onBack={jest.fn()} />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  expect(allText(r)).toContain('2,980');
  await press(r, 'add-dinner');
  const search = r.root.findAll(
    (n: any) => n.props.testID === 'food-search' && n.props.onChangeText,
  )[0];
  await act(async () => search.props.onChangeText('banana'));
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  await press(r, 'food-common:banana');
  await press(r, 'food-add');
  const entries = dayEntries(store, '2026-12-10');
  expect(entries).toHaveLength(1);
  expect(entries[0]).toMatchObject({
    meal: 'dinner',
    name: 'Banana',
    kcal: 107,
  });
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  expect(allText(r)).toContain('107 calories · 1 item');
  await act(async () => r.unmount());
});

test('just adding calories works without a food', async () => {
  const store = createMemoryStore();
  saveProfile(store, { name: '', body });
  const r = await renderWith(<FuelScreen onBack={jest.fn()} />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  await press(r, 'add-snacks');
  await press(r, 'food-tab-quick');
  await press(r, 'quick-kcal-plus');
  await press(r, 'quick-add');
  expect(dayEntries(store, '2026-12-10')[0]).toMatchObject({
    meal: 'snacks',
    kcal: 350,
  });
  await act(async () => r.unmount());
});
