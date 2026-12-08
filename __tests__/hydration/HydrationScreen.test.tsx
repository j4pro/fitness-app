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
  expect(t).toContain('1.3 L');
  expect(t).toContain('of 2.5 L');
  expect(t).toContain('52% · 1.2 L to go · 7 h left');
  expect(t).toContain('Next at 15:40');
  expect(t).toContain('4 drinks · 1.3 L');

  // Tapping a tile asks first, previewing where you'll land.
  await act(async () => {
    byTestId(r, 'preset-250')[0].props.onPress();
  });
  expect(allText(r)).toEqual(
    expect.arrayContaining([
      'Add a glass · 250 ml?',
      "You'll be at 1.6 L of 2.5 L (62%)",
      'Add 250 ml',
    ]),
  );
  expect(allText(r)).toContain('1.3 L'); // nothing added yet
  await act(async () => {
    byTestId(r, 'confirm-add')[0].props.onPress();
  });
  expect(allText(r)).toContain('1.6 L');
  // Rich confirmation: what was added and the new progress.
  expect(allText(r)).toEqual(
    expect.arrayContaining(['+250 ml added', "62% of today's goal"]),
  );
  // Undo stays up for 6 seconds
  await act(async () => {
    jest.advanceTimersByTime(5500);
  });
  expect(allText(r)).toContain('+250 ml added');
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  expect(allText(r)).not.toContain('+250 ml added');
  await act(async () => r.unmount());
});

test('cancelling the confirmation adds nothing', async () => {
  const store = seededStore();
  const r = await renderWith(<HydrationScreen />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  await act(async () => byTestId(r, 'preset-500')[0].props.onPress());
  expect(allText(r)).toContain('Add a bottle · 500 ml?');
  await act(async () => byTestId(r, 'confirm-cancel')[0].props.onPress());
  await act(async () => {
    jest.advanceTimersByTime(400);
  });
  expect(allText(r)).toContain('1.3 L');
  expect(allText(r)).not.toContain('+500 ml added');
  await act(async () => r.unmount());
});

test('the confirmation can log a drink a little earlier, and Undo removes it', async () => {
  const store = seededStore();
  const r = await renderWith(<HydrationScreen />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  await act(async () => byTestId(r, 'preset-150')[0].props.onPress());
  expect(allText(r)).toContain('14:02 · now');
  await act(async () => byTestId(r, 'confirm-time-minus')[0].props.onPress());
  await act(async () => byTestId(r, 'confirm-time-minus')[0].props.onPress());
  expect(allText(r)).toContain('13:30');
  await act(async () => byTestId(r, 'confirm-add')[0].props.onPress());
  const logged = store.getString('hydration.day.2026-12-10')!;
  const at = JSON.parse(logged).logs.find(
    (l: { ml: number }) => l.ml === 150,
  ).at;
  expect(new Date(at).getHours()).toBe(13);
  expect(new Date(at).getMinutes()).toBe(30);
  await act(async () => byTestId(r, 'undo')[0].props.onPress());
  expect(allText(r)).toContain('1.3 L');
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
  expect(allText(r).some(s => s.startsWith('Next at'))).toBe(false);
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

const press = (r: { root: { find: Function } }, id: string) =>
  (r.root as any)
    .find(
      (n: any) =>
        n.props.testID === id && typeof n.props.onPress === 'function',
    )
    .props.onPress();

test('deleting from the menu shows Undo, which restores the drink', async () => {
  const store = seededStore();
  const r = await renderWith(<HydrationScreen />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  const id = (r.root as any)
    .findAll(
      (n: any) =>
        typeof n.props.testID === 'string' &&
        n.props.testID.startsWith('more-'),
    )[0]
    .props.testID.slice('more-'.length);
  await act(async () => press(r, `more-${id}`));
  await act(async () => press(r, 'menu-delete'));
  expect(allText(r)).toContain('800 ml');
  expect(allText(r)).toContain('Deleted 500 ml');
  await act(async () => press(r, 'undo'));
  expect(allText(r)).toContain('1.3 L');
  expect(allText(r)).not.toContain('Deleted 500 ml');
  await act(async () => r.unmount());
});

test('editing a drink from the menu changes its amount', async () => {
  const store = seededStore();
  const r = await renderWith(<HydrationScreen />, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
  });
  const id = (r.root as any)
    .findAll(
      (n: any) =>
        typeof n.props.testID === 'string' &&
        n.props.testID.startsWith('more-'),
    )[0]
    .props.testID.slice('more-'.length);
  await act(async () => press(r, `more-${id}`));
  await act(async () => press(r, 'menu-edit'));
  // The editor opens once the menu has fully dismissed.
  await act(async () => {
    jest.advanceTimersByTime(400);
  });
  await act(async () =>
    (r.root as any)
      .find((n: any) => n.props.testID === 'drink-menu' && n.props.onDismiss)
      .props.onDismiss(),
  );
  expect(allText(r)).toContain('Edit amount');
  const input = (r.root as any).find(
    (n: any) => n.props.testID === 'custom-input' && n.props.onChangeText,
  );
  expect(input.props.value).toBe('500');
  await act(async () => input.props.onChangeText('750'));
  await act(async () => press(r, 'custom-add'));
  expect(allText(r)).toContain('1.6 L');
  await act(async () => r.unmount());
});

test('segments: Yesterday opens that day, Week and Month open Stats', async () => {
  const onOpenDay = jest.fn();
  const onOpenHistory = jest.fn();
  const r = await renderWith(
    <HydrationScreen onOpenDay={onOpenDay} onOpenHistory={onOpenHistory} />,
    { store: seededStore(), now: () => now, notifier: fakeNotifier() },
  );
  await act(async () => byTestId(r, 'seg-yesterday')[0].props.onPress());
  expect(onOpenDay).toHaveBeenCalledWith('2026-12-09');
  await act(async () => byTestId(r, 'seg-week')[0].props.onPress());
  expect(onOpenHistory).toHaveBeenLastCalledWith('week');
  await act(async () => byTestId(r, 'seg-month')[0].props.onPress());
  expect(onOpenHistory).toHaveBeenLastCalledWith('month');
  expect(byTestId(r, 'seg-today')[0].props.accessibilityState).toEqual({
    selected: true,
  });
  await act(async () => r.unmount());
});
