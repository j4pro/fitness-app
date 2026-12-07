/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { saveSettings } from '../src/hydration/repository';
import { getAppStore } from '../src/hydration/store';
import { DEFAULT_SETTINGS } from '../src/hydration/types';

jest.useFakeTimers();

beforeEach(() => {
  saveSettings(
    getAppStore(),
    { ...DEFAULT_SETTINGS, setupDone: true },
    new Date(),
  );
});

test('renders correctly', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    r = ReactTestRenderer.create(<App />);
  });
  await ReactTestRenderer.act(async () => r.unmount());
});
