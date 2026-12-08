import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../../App';
import { addLog, saveSettings } from '../../src/hydration/repository';
import { getAppStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';

jest.useFakeTimers();

let current: ReactTestRenderer.ReactTestRenderer | undefined;
afterEach(async () => {
  await act(async () => current?.unmount());
  current = undefined;
});

async function render() {
  const store = getAppStore();
  store.keys().forEach(k => store.remove(k));
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, new Date());
  addLog(store, 1000, new Date());
  await act(async () => {
    current = ReactTestRenderer.create(<App />);
  });
  return current!;
}

const textOf = (r: ReactTestRenderer.ReactTestRenderer, testID: string) =>
  r.root
    .findAll(n => n.props.testID === testID)[0]
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

test('the water tile shows today’s amount', async () => {
  const r = await render();
  expect(textOf(r, 'tile-water')).toContain('1 L');
});

test('steps and kcal tiles are marked as coming soon', async () => {
  const r = await render();
  expect(textOf(r, 'tile-steps')).toContain('Soon');
  expect(textOf(r, 'tile-kcal')).toContain('Soon');
});

test('the hydration card says how much is left and opens the Water tab', async () => {
  const r = await render();
  expect(textOf(r, 'home-hydration-card')).toContain('1.5 L to go');
  await act(async () => {
    r.root.findByProps({ testID: 'home-hydration-card' }).props.onPress();
  });
  expect(
    r.root.findAll(n => n.props.testID === 'hydration-screen').length,
  ).toBeGreaterThan(0);
});
