import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import App from '../../App';
import { addLog, saveSettings } from '../../src/hydration/repository';
import { getAppStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { saveProfile } from '../../src/profile/profile';
import { dayKey } from '../../src/hydration/day';
import { sampleDay } from '../../test/healthHelpers';

jest.useFakeTimers();

let current: ReactTestRenderer.ReactTestRenderer | undefined;
afterEach(async () => {
  await act(async () => current?.unmount());
  current = undefined;
});

async function render(name = '', health = false) {
  const store = getAppStore();
  store.keys().forEach(k => store.remove(k));
  saveSettings(store, { ...DEFAULT_SETTINGS, setupDone: true }, new Date());
  saveProfile(store, { name });
  addLog(store, 1000, new Date());
  if (health) {
    store.set(
      `health.day.${dayKey(new Date())}`,
      JSON.stringify(sampleDay(4000, 250)),
    );
  }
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
  for (const id of ['rest', 'train']) {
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

test('overall progress averages every feature that has data today', async () => {
  const r = await render('', true);
  // water 40%, steps 4,000/8,000 = 50%, moving 250/500 = 50% -> 47%
  expect(textOf(r, 'home-header').join(' ')).toContain('47%');
  expect(textOf(r, 'feature-move').join(' ')).toContain('4,000');
});
