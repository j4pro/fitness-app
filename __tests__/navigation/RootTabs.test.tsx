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

const texts = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

test('home shows the hydration card and the tab bar switches to Hydration', async () => {
  const r = await render();
  expect(texts(r)).toContain('Hydration');
  expect(r.root.findAllByProps({ testID: 'hydration-screen' })).toHaveLength(0);
  await act(async () => {
    r.root.findByProps({ testID: 'tab-Hydration' }).props.onPress();
  });
  expect(
    r.root.findAllByProps({ testID: 'hydration-screen' }).length,
  ).toBeGreaterThan(0);
});

test('home card navigates to Hydration', async () => {
  const r = await render();
  await act(async () => {
    r.root.findByProps({ testID: 'home-hydration-card' }).props.onPress();
  });
  expect(
    r.root.findAllByProps({ testID: 'hydration-screen' }).length,
  ).toBeGreaterThan(0);
});

test('the tab bar has Home, Water, Stats and Profile, and Profile opens its screen', async () => {
  const r = await render();
  const tabs = r.root.findAll(
    n =>
      typeof n.props.testID === 'string' &&
      n.props.testID.startsWith('tab-') &&
      typeof n.props.onPress === 'function',
  );
  expect(tabs.map(t => t.props.accessibilityLabel)).toEqual([
    'Home',
    'Water',
    'Stats',
    'Profile',
  ]);
  await act(async () => {
    r.root.findByProps({ testID: 'tab-Profile' }).props.onPress();
  });
  expect(
    r.root.findAll(n => n.props.testID === 'profile-screen').length,
  ).toBeGreaterThan(0);
});

test('Stats tab shows history without a back button', async () => {
  const r = await render();
  await act(async () => {
    r.root.findByProps({ testID: 'tab-Stats' }).props.onPress();
  });
  expect(
    r.root.findAll(n => n.props.testID === 'history-screen').length,
  ).toBeGreaterThan(0);
  expect(r.root.findAll(n => n.props.testID === 'back')).toHaveLength(0);
});

test('only the active tab shows its label', async () => {
  const r = await render();
  const label = (name: string) =>
    r.root.findAll(n => n.props.testID === `tab-label-${name}`).length;
  expect(label('Home')).toBeGreaterThan(0);
  expect(label('Hydration')).toBe(0);
});

test('Week on the Water tab always opens Stats on Week, even after switching to Month', async () => {
  const r = await render();
  const press = async (id: string) =>
    act(async () => {
      r.root
        .findAll(
          n => n.props.testID === id && typeof n.props.onPress === 'function',
        )[0]
        .props.onPress();
    });
  const selected = (id: string) =>
    r.root.findAll(
      n => n.props.testID === id && n.props.accessibilityState?.selected,
    ).length > 0;
  await press('tab-Hydration');
  await press('seg-week');
  expect(selected('range-week')).toBe(true);
  await press('range-month');
  expect(selected('range-month')).toBe(true);
  await press('tab-Hydration');
  await press('seg-week');
  expect(selected('range-week')).toBe(true);
});

test('Stats has a back pill naming where you came from, and it goes back there', async () => {
  const r = await render();
  const press = async (id: string) =>
    act(async () => {
      r.root
        .findAll(
          n => n.props.testID === id && typeof n.props.onPress === 'function',
        )[0]
        .props.onPress();
    });
  const label = () =>
    r.root
      .findAll(n => n.props.testID === 'stats-back')[0]
      .findAll(n => (n.type as unknown) === 'Text')
      .map(n => [n.props.children].flat().join(''));
  await press('tab-Hydration');
  await press('seg-week');
  expect(label()).toContain('Water');
  await press('stats-back');
  const focused = r.root.findAll(
    n =>
      n.props.testID === 'tab-Hydration' &&
      n.props.accessibilityState?.selected,
  );
  expect(focused.length).toBeGreaterThan(0);

  await press('tab-Home');
  await press('tab-Stats');
  expect(label()).toContain('Home');
});
