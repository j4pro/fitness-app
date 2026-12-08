import React from 'react';
import { act } from 'react-test-renderer';
import { MoveScreen } from '../../src/move/MoveScreen';
import { BurnScreen } from '../../src/burn/BurnScreen';
import { createMemoryStore } from '../../src/hydration/store';
import { fakeSource, sampleDay } from '../../test/healthHelpers';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.useFakeTimers();

const now = new Date(2026, 11, 10, 14);

function setup(connected: boolean) {
  const store = createMemoryStore();
  const day = sampleDay(5420, 400);
  if (connected) {
    store.set('health.connected', '1');
    store.set('health.day.2026-12-10', JSON.stringify(day));
  }
  const health = fakeSource({ '2026-12-10': day });
  return { store, health };
}

async function render(ui: React.ReactElement, connected = true) {
  const { store, health } = setup(connected);
  return renderWith(ui, {
    store,
    now: () => now,
    notifier: fakeNotifier(),
    health,
  });
}

test('Move shows today’s steps against the goal in plain words', async () => {
  const r = await render(<MoveScreen onBack={jest.fn()} />);
  const t = allText(r);
  expect(t).toContain('5,420');
  expect(t).toContain('of 8,000 steps');
  expect(t).toContain('2,580 to go');
  expect(t).toContain('3.9 km');
  await act(async () => r.unmount());
});

test('Move asks to connect health data when not connected', async () => {
  const r = await render(<MoveScreen onBack={jest.fn()} />, false);
  expect(
    r.root.findAll(
      (n: any) =>
        n.props.testID === 'health-connect' &&
        typeof n.props.onPress === 'function',
    ).length,
  ).toBeGreaterThan(0);
  await act(async () => r.unmount());
});

test('Burn splits today into "just by living" and "from moving"', async () => {
  const r = await render(<BurnScreen onBack={jest.fn()} />);
  const t = allText(r);
  expect(t).toContain('1,420');
  expect(t).toContain('Just by living 1,020');
  expect(t).toContain('From moving 400 of 500');
  await act(async () => r.unmount());
});
