import {
  FEATURES,
  liveFeatures,
  weeklyScore,
} from '../../src/features/registry';
import type { FeatureDescriptor } from '../../src/features/types';
import { loadProfile, saveProfile } from '../../src/profile/profile';
import { addLog, saveSettings } from '../../src/hydration/repository';
import { createMemoryStore } from '../../src/hydration/store';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { sampleDay } from '../../test/healthHelpers';

test('features in order, each with a plain subtitle', () => {
  expect(FEATURES.map(f => [f.id, f.name, f.subtitle])).toEqual([
    ['hydrate', 'Hydrate', 'Water'],
    ['move', 'Move', 'Steps'],
    ['burn', 'Burn', 'Calories burned'],
    ['fuel', 'Fuel', 'Food & calories'],
    ['rest', 'Rest', 'Sleep'],
    ['train', 'Train', 'Workouts'],
  ]);
});

test('Hydrate, Move, Burn, Fuel and Rest are live', () => {
  expect(liveFeatures().map(f => f.id)).toEqual([
    'hydrate',
    'move',
    'burn',
    'fuel',
    'rest',
  ]);
});

test('Move and Burn goals come from cached health days', () => {
  const store = createMemoryStore();
  const move = FEATURES.find(f => f.id === 'move')!;
  const burn = FEATURES.find(f => f.id === 'burn')!;
  expect(move.goalMet!(store, '2026-12-08')).toBeNull();
  store.set('health.day.2026-12-08', JSON.stringify(sampleDay(9000, 300)));
  store.set('health.day.2026-12-09', JSON.stringify(sampleDay(4000, 650)));
  expect(move.goalMet!(store, '2026-12-08')).toBe(true);
  expect(move.goalMet!(store, '2026-12-09')).toBe(false);
  expect(burn.goalMet!(store, '2026-12-08')).toBe(false);
  expect(burn.goalMet!(store, '2026-12-09')).toBe(true);
});

const thu = new Date(2026, 11, 10, 12); // Mon 7 .. Thu 10 elapsed

test('weekly score is 0 when nothing can be counted', () => {
  expect(weeklyScore([], createMemoryStore(), thu)).toEqual({
    score: 0,
    hit: 0,
    possible: 0,
  });
});

test('weekly score counts goals hit over elapsed days', () => {
  const store = createMemoryStore();
  saveSettings(store, { ...DEFAULT_SETTINGS, goalMl: 1000 }, thu);
  addLog(store, 1000, new Date(2026, 11, 7, 9));
  addLog(store, 1200, new Date(2026, 11, 8, 9));
  addLog(store, 300, new Date(2026, 11, 9, 9));
  addLog(store, 1000, new Date(2026, 11, 10, 9));
  expect(weeklyScore([FEATURES[0]], store, thu)).toEqual({
    score: 75,
    hit: 3,
    possible: 4,
  });
});

test('features whose goal check returns null are not counted', () => {
  const unknown: FeatureDescriptor = {
    ...FEATURES[0],
    id: 'move',
    goalMet: () => null,
  };
  expect(weeklyScore([unknown], createMemoryStore(), thu).possible).toBe(0);
});

test('profile name round-trips and defaults to empty', () => {
  const store = createMemoryStore();
  expect(loadProfile(store)).toEqual({ name: '' });
  saveProfile(store, { name: 'Sam' });
  expect(loadProfile(store)).toEqual({ name: 'Sam' });
});
