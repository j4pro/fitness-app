import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { HealthProvider } from '../src/health/HealthContext';
import type { HealthSource } from '../src/health/types';
import { HydrationProvider } from '../src/hydration/HydrationContext';
import { fakeSource } from './healthHelpers';
import type { Notifier, Permission } from '../src/hydration/notifications';
import type { PlannedReminder } from '../src/hydration/planner';
import type { KeyValueStore } from '../src/hydration/store';
import type { Unit } from '../src/hydration/types';

export function fakeNotifier(permission: Permission = 'granted') {
  const n: jest.Mocked<Required<Notifier>> = {
    ensureSetup: jest.fn(async (_unit: Unit) => {}),
    requestPermission: jest.fn(async () =>
      permission === 'denied' ? 'denied' : 'granted',
    ),
    getPermission: jest.fn(async () => permission),
    applyPlan: jest.fn(async (_plan: PlannedReminder[], _unit: Unit) =>
      permission === 'granted' ? ('scheduled' as const) : ('denied' as const),
    ),
    showNow: jest.fn(async (_title: string, _body: string) => {}),
    cancel: jest.fn(async (_id: string) => {}),
    getInitialNotification: jest.fn(
      async (): Promise<{ pressActionId?: string } | null> => null,
    ),
    subscribe: jest.fn(
      (_handler: (event: { type: number; detail: object }) => void) => () => {},
    ),
  };
  return n;
}

export async function renderWith(
  ui: React.ReactElement,
  deps: {
    store: KeyValueStore;
    now: () => Date;
    notifier: Notifier;
    health?: HealthSource;
  },
) {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(
      <HydrationProvider value={deps}>
        <HealthProvider source={deps.health ?? fakeSource({})}>
          {ui}
        </HealthProvider>
      </HydrationProvider>,
    );
  });
  return r;
}

export const allText = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

export const byTestId = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  r.root.findAll(
    n => n.props.testID === id && typeof n.props.onPress === 'function',
  );
