import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../../App';
import { addLog, saveSettings } from '../../src/hydration/repository';
import { getAppStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { saveProfile } from '../../src/profile/profile';

jest.useFakeTimers();

let current: ReactTestRenderer.ReactTestRenderer | undefined;
afterEach(async () => {
  await act(async () => current?.unmount());
  current = undefined;
});

async function render(name = '') {
  const store = getAppStore();
  store.keys().forEach(k => store.remove(k));
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, new Date());
  saveProfile(store, { name });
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

test('greets by name and says how far through today’s goals you are', async () => {
  const r = await render('Sam');
  const header = textOf(r, 'home-header');
  expect(header).toContain('Sam');
  expect(header.join(' ')).toContain('40%');
});

test('without a name the greeting still reads naturally', async () => {
  const r = await render();
  const header = textOf(r, 'home-header').join(' ');
  expect(header).toMatch(/Good (morning|afternoon|evening)/);
  expect(header).not.toContain('undefined');
});

test('the Hydrate tile shows today’s water and opens Hydrate', async () => {
  const r = await render();
  expect(textOf(r, 'feature-hydrate')).toContain('1 L');
  await act(async () => {
    r.root
      .findAll(
        n =>
          n.props.testID === 'feature-hydrate' &&
          typeof n.props.onPress === 'function',
      )[0]
      .props.onPress();
  });
  expect(
    r.root.findAll(n => n.props.testID === 'hydration-screen').length,
  ).toBeGreaterThan(0);
});

test('coming-soon features say so and cannot be opened', async () => {
  const r = await render();
  for (const id of ['move', 'fuel', 'rest']) {
    expect(textOf(r, `feature-${id}`).join(' ')).toContain('Soon');
    expect(
      r.root.findAll(
        n =>
          n.props.testID === `feature-${id}` &&
          typeof n.props.onPress === 'function',
      ),
    ).toHaveLength(0);
  }
});
