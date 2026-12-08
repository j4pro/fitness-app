import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../../App';
import { saveSettings } from '../../src/hydration/repository';
import { getAppStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';

jest.useFakeTimers();

beforeEach(() => {
  saveSettings(
    getAppStore(),
    { ...DEFAULT_SETTINGS, setupDone: true },
    new Date(),
  );
});

async function render() {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(<App />);
  });
  current = r;
  return r;
}

let current: ReactTestRenderer.ReactTestRenderer | undefined;
afterEach(async () => {
  await act(async () => current?.unmount());
  current = undefined;
});

const press = async (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  act(async () => {
    r.root
      .findAll(
        n => n.props.testID === id && typeof n.props.onPress === 'function',
      )[0]
      .props.onPress();
  });
const exists = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  r.root.findAll(n => n.props.testID === id).length > 0;
const selected = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  r.root.findAll(
    n => n.props.testID === id && n.props.accessibilityState?.selected,
  ).length > 0;

test('tabs are Home, Features, Stats and Profile', async () => {
  const r = await render();
  const tabs = r.root.findAll(
    n =>
      typeof n.props.testID === 'string' &&
      n.props.testID.startsWith('tab-') &&
      !n.props.testID.startsWith('tab-label') &&
      typeof n.props.onPress === 'function',
  );
  expect(tabs.map(t => t.props.accessibilityLabel)).toEqual([
    'Home',
    'Features',
    'Stats',
    'Profile',
  ]);
  await press(r, 'tab-Features');
  expect(exists(r, 'features-screen')).toBe(true);
  await press(r, 'tab-Profile');
  expect(exists(r, 'profile-screen')).toBe(true);
});

test('only the active tab shows its label', async () => {
  const r = await render();
  expect(exists(r, 'tab-label-Home')).toBe(true);
  expect(exists(r, 'tab-label-Stats')).toBe(false);
});

test('Hydrate opens from Home and its back pill returns there', async () => {
  const r = await render();
  await press(r, 'feature-hydrate');
  expect(exists(r, 'hydration-screen')).toBe(true);
  await press(r, 'hydrate-back');
  expect(selected(r, 'tab-Home')).toBe(true);
});

test('Week and Month on Hydrate open Stats on Hydrate in that range', async () => {
  const r = await render();
  await press(r, 'feature-hydrate');
  await press(r, 'seg-week');
  expect(exists(r, 'history-screen')).toBe(true);
  expect(selected(r, 'stats-feature-hydrate')).toBe(true);
  expect(selected(r, 'range-week')).toBe(true);
  await press(r, 'range-month');
  await press(r, 'tab-Home');
  await press(r, 'feature-hydrate');
  await press(r, 'seg-week');
  expect(selected(r, 'range-week')).toBe(true);
});

test('Stats back pill names the tab you came from', async () => {
  const r = await render();
  await press(r, 'tab-Features');
  await press(r, 'tab-Stats');
  const label = r.root
    .findAll(n => n.props.testID === 'stats-back')[0]
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));
  expect(label).toContain('Features');
  await press(r, 'stats-back');
  expect(selected(r, 'tab-Features')).toBe(true);
});
