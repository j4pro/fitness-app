import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../../App';
import { saveSettings } from '../../src/hydration/repository';
import { getAppStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { loadProfile } from '../../src/profile/profile';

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
  await act(async () => {
    current = ReactTestRenderer.create(<App />);
  });
  return current!;
}

const pressables = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  r.root.findAll(
    n => n.props.testID === id && typeof n.props.onPress === 'function',
  );
const press = async (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  act(async () => pressables(r, id)[0].props.onPress());

test('the hub lists every feature; live ones open, soon ones do not', async () => {
  const r = await render();
  await press(r, 'tab-Features');
  for (const id of ['hydrate', 'move', 'burn', 'fuel', 'rest', 'train']) {
    expect(
      r.root.findAll(n => n.props.testID === `hub-${id}`).length,
    ).toBeGreaterThan(0);
  }
  for (const id of ['move', 'burn', 'fuel', 'rest', 'train']) {
    expect(pressables(r, `hub-${id}`)).toHaveLength(0);
  }
  await press(r, 'hub-hydrate');
  expect(
    r.root.findAll(n => n.props.testID === 'hydration-screen').length,
  ).toBeGreaterThan(0);
  const back = r.root
    .findAll(n => n.props.testID === 'hydrate-back')[0]
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));
  expect(back).toContain('Features');
});

test('your name can be set on Profile', async () => {
  const r = await render();
  await press(r, 'tab-Profile');
  const input = r.root.findAll(
    n =>
      n.props.testID === 'profile-name' &&
      typeof n.props.onChangeText === 'function',
  )[0];
  await act(async () => input.props.onChangeText('Sam'));
  expect(loadProfile(getAppStore()).name).toBe('Sam');
});
