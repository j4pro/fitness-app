import {
  addLog,
  deleteLog,
  getDay,
  loadSettings,
  restoreLog,
  saveSettings,
  updateLog,
} from '../../src/hydration/repository';
import { createMemoryStore } from '../../src/hydration/store';
import { totalForDay } from '../../src/hydration/day';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';

test('loadSettings returns defaults when nothing is stored', () => {
  expect(loadSettings(createMemoryStore())).toEqual(DEFAULT_SETTINGS);
});

test('settings round-trip', () => {
  const st = createMemoryStore();
  const s = { ...DEFAULT_SETTINGS, unit: 'oz' as const, setupDone: true };
  saveSettings(st, s, new Date(2026, 11, 10, 9));
  expect(loadSettings(st)).toEqual(s);
});

test('day keeps its goal; goal change only affects today', () => {
  const st = createMemoryStore();
  addLog(st, 500, new Date(2026, 11, 9, 10));
  addLog(st, 250, new Date(2026, 11, 10, 9));
  saveSettings(
    st,
    { ...loadSettings(st), goalMl: 3000 },
    new Date(2026, 11, 10, 12),
  );
  expect(getDay(st, '2026-12-09')!.goalMl).toBe(2500);
  expect(getDay(st, '2026-12-10')!.goalMl).toBe(3000);
});

test('new day record snapshots the current goal', () => {
  const st = createMemoryStore();
  saveSettings(
    st,
    { ...DEFAULT_SETTINGS, goalMl: 2000 },
    new Date(2026, 11, 9, 8),
  );
  addLog(st, 250, new Date(2026, 11, 10, 9));
  expect(getDay(st, '2026-12-10')!.goalMl).toBe(2000);
});

test('deleteLog removes only that log', () => {
  const st = createMemoryStore();
  const a = addLog(st, 300, new Date(2026, 11, 10, 9));
  addLog(st, 200, new Date(2026, 11, 10, 10));
  deleteLog(st, '2026-12-10', a.id);
  expect(totalForDay(getDay(st, '2026-12-10'))).toBe(200);
});

test('log ids are unique', () => {
  const st = createMemoryStore();
  const at = new Date(2026, 11, 10, 9);
  expect(addLog(st, 100, at).id).not.toBe(addLog(st, 100, at).id);
});

test('updateLog changes only that drink', () => {
  const st = createMemoryStore();
  const a = addLog(st, 250, new Date(2026, 11, 10, 9));
  addLog(st, 300, new Date(2026, 11, 10, 10));
  updateLog(st, '2026-12-10', a.id, 500);
  const day = getDay(st, '2026-12-10')!;
  expect(day.logs.find(l => l.id === a.id)!.ml).toBe(500);
  expect(totalForDay(day)).toBe(800);
});

test('restoreLog puts a deleted drink back with the same id and time', () => {
  const st = createMemoryStore();
  const a = addLog(st, 250, new Date(2026, 11, 10, 9));
  deleteLog(st, '2026-12-10', a.id);
  restoreLog(st, a);
  expect(getDay(st, '2026-12-10')!.logs).toEqual([a]);
  restoreLog(st, a); // restoring twice must not duplicate
  expect(getDay(st, '2026-12-10')!.logs).toHaveLength(1);
});
