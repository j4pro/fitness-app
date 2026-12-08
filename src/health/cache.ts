import type { KeyValueStore } from '../hydration/store';
import type { HealthDay, HealthSource } from './types';

const dayKeyFor = (key: string) => `health.day.${key}`;
const CONNECTED = 'health.connected';
const SETTINGS = 'activity.settings';

const num = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
const hours = (xs: unknown) =>
  Array.from({ length: 24 }, (_, i) => num(Array.isArray(xs) ? xs[i] : 0));

/** Always 24 hourly values and non-negative finite numbers. */
export function normalizeDay(raw: Partial<HealthDay>): HealthDay {
  return {
    steps: hours(raw.steps),
    activeKcal: hours(raw.activeKcal),
    restingKcal: num(raw.restingKcal),
    distanceM: num(raw.distanceM),
    floors: num(raw.floors),
    activeMin: num(raw.activeMin),
  };
}

export function readDay(store: KeyValueStore, key: string): HealthDay | null {
  try {
    const raw = store.getString(dayKeyFor(key));
    return raw ? normalizeDay(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Fetch a day and cache it; on failure keep whatever was cached. */
export async function refreshDay(
  source: HealthSource,
  store: KeyValueStore,
  key: string,
): Promise<HealthDay | null> {
  try {
    const day = normalizeDay(await source.getDay(key));
    store.set(dayKeyFor(key), JSON.stringify(day));
    return day;
  } catch {
    return readDay(store, key);
  }
}

export const isConnected = (store: KeyValueStore) =>
  store.getString(CONNECTED) === '1';
export const setConnected = (store: KeyValueStore) => store.set(CONNECTED, '1');

export interface ActivitySettings {
  stepsGoal: number;
  activeGoal: number;
}
export const DEFAULT_ACTIVITY: ActivitySettings = {
  stepsGoal: 8000,
  activeGoal: 500,
};

export function loadActivitySettings(store: KeyValueStore): ActivitySettings {
  try {
    const raw = store.getString(SETTINGS);
    return { ...DEFAULT_ACTIVITY, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return DEFAULT_ACTIVITY;
  }
}

export function saveActivitySettings(
  store: KeyValueStore,
  s: ActivitySettings,
): void {
  store.set(SETTINGS, JSON.stringify(s));
}
