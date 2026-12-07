import React from 'react';
import { act } from 'react-test-renderer';
import { Root } from '../../App';
import { validateSettings } from '../../src/hydration/screens/HydrationSettingsSheet';
import { CustomAmountSheet } from '../../src/hydration/screens/CustomAmountSheet';
import { HydrationSettingsSheet } from '../../src/hydration/screens/HydrationSettingsSheet';
import { createMemoryStore } from '../../src/hydration/store';
import { loadSettings } from '../../src/hydration/repository';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.useFakeTimers();

const now = new Date(2026, 11, 10, 9, 0);
type Node = { props: Record<string, any> };
// Prefer the element that carries accessibilityState (the inner Pressable) over wrappers.
const byId = (r: { root: { findAll: Function } }, id: string): Node => {
  const all: Node[] = r.root.findAll((n: Node) => n.props.testID === id);
  const interactive = (n: Node) =>
    ['onPress', 'onChangeText', 'onValueChange'].some(
      k => typeof n.props[k] === 'function',
    );
  return (
    all.find(n => interactive(n) && n.props.accessibilityState) ??
    all.find(interactive) ??
    all[0]
  );
};

test('validateSettings', () => {
  expect(validateSettings({ ...DEFAULT_SETTINGS, goalMl: 400 })).toBe(
    'Goal must be between 500 and 6,000 ml',
  );
  expect(validateSettings({ ...DEFAULT_SETTINGS, goalMl: 6100 })).toBe(
    'Goal must be between 500 and 6,000 ml',
  );
  expect(
    validateSettings({
      ...DEFAULT_SETTINGS,
      wakeStartMin: 600,
      wakeEndMin: 600,
    }),
  ).toBe('Bedtime must be after wake-up time');
  expect(validateSettings(DEFAULT_SETTINGS)).toBeNull();
});

test('first run shows setup, Start saves and requests permission', async () => {
  const store = createMemoryStore();
  const n = fakeNotifier();
  const r = await renderWith(<Root />, { store, now: () => now, notifier: n });
  expect(allText(r)).toContain("Let's set your daily goal");

  await act(async () => {
    byId(r, 'goal-plus').props.onPress();
  });
  expect(allText(r)).toContain('2,600 ml');

  await act(async () => {
    byId(r, 'setup-start').props.onPress();
  });
  expect(loadSettings(store)).toMatchObject({ setupDone: true, goalMl: 2600 });
  expect(n.requestPermission).toHaveBeenCalledTimes(1);
  expect(allText(r)).not.toContain("Let's set your daily goal");
  expect(
    r.root.findAll(x => x.props.testID === 'home-hydration-card').length,
  ).toBeGreaterThan(0);
  await act(async () => r.unmount());
});

test('setup with reminders off does not ask for permission', async () => {
  const store = createMemoryStore();
  const n = fakeNotifier();
  const r = await renderWith(<Root />, { store, now: () => now, notifier: n });
  await act(async () => {
    byId(r, 'reminders-switch').props.onValueChange(false);
  });
  await act(async () => {
    byId(r, 'setup-start').props.onPress();
  });
  expect(loadSettings(store)).toMatchObject({
    setupDone: true,
    remindersEnabled: false,
  });
  expect(n.requestPermission).not.toHaveBeenCalled();
  await act(async () => r.unmount());
});

test('custom amount rejects 0 and 2500, accepts 330', async () => {
  const onAdd = jest.fn();
  const r = await renderWith(
    <CustomAmountSheet visible unit="ml" onAdd={onAdd} onClose={() => {}} />,
    { store: createMemoryStore(), now: () => now, notifier: fakeNotifier() },
  );
  for (const bad of ['0', '2500', 'abc']) {
    await act(async () => byId(r, 'custom-input').props.onChangeText(bad));
    expect(byId(r, 'custom-add').props.accessibilityState.disabled).toBe(true);
  }
  await act(async () => byId(r, 'custom-input').props.onChangeText('330'));
  expect(byId(r, 'custom-add').props.accessibilityState.disabled).toBe(false);
  await act(async () => byId(r, 'custom-add').props.onPress());
  expect(onAdd).toHaveBeenCalledWith(330);
  await act(async () => r.unmount());
});

test('custom amount in oz converts to ml', async () => {
  const onAdd = jest.fn();
  const r = await renderWith(
    <CustomAmountSheet visible unit="oz" onAdd={onAdd} onClose={() => {}} />,
    { store: createMemoryStore(), now: () => now, notifier: fakeNotifier() },
  );
  await act(async () => byId(r, 'custom-input').props.onChangeText('12'));
  await act(async () => byId(r, 'custom-add').props.onPress());
  expect(onAdd).toHaveBeenCalledWith(355);
  await act(async () => r.unmount());
});

test('settings sheet saves interval and unit; invalid hours block Save', async () => {
  const onSave = jest.fn();
  const r = await renderWith(
    <HydrationSettingsSheet
      visible
      settings={{ ...DEFAULT_SETTINGS, setupDone: true }}
      onSave={onSave}
      onClose={() => {}}
    />,
    { store: createMemoryStore(), now: () => now, notifier: fakeNotifier() },
  );
  await act(async () => byId(r, 'interval-90').props.onPress());
  await act(async () => byId(r, 'unit-oz').props.onPress());
  await act(async () => byId(r, 'settings-save').props.onPress());
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ intervalMin: 90, unit: 'oz', goalMl: 2500 }),
  );

  // push bedtime down to wake-up time → Save disabled with message
  for (let i = 0; i < 28; i++) {
    await act(async () => byId(r, 'end-minus').props.onPress());
  }
  expect(allText(r)).toContain('Bedtime must be after wake-up time');
  expect(byId(r, 'settings-save').props.accessibilityState.disabled).toBe(true);
  await act(async () => r.unmount());
});
