import { dayKey } from './day';
import type { KeyValueStore } from './store';
import {
  DEFAULT_SETTINGS,
  type DayRecord,
  type DrinkLog,
  type HydrationSettings,
} from './types';

const SETTINGS_KEY = 'hydration.settings';
const DAY_PREFIX = 'hydration.day.';
const dayStorageKey = (key: string) => `${DAY_PREFIX}${key}`;

function readJson<T>(store: KeyValueStore, key: string): T | undefined {
  const raw = store.getString(key);
  if (raw === undefined) {
    return undefined;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

export function loadSettings(store: KeyValueStore): HydrationSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<HydrationSettings>>(store, SETTINGS_KEY),
  };
}

export function saveSettings(
  store: KeyValueStore,
  s: HydrationSettings,
  now: Date,
): void {
  store.set(SETTINGS_KEY, JSON.stringify(s));
  const todayKey = dayKey(now);
  const today = getDay(store, todayKey);
  if (today && today.goalMl !== s.goalMl) {
    putDay(store, todayKey, { ...today, goalMl: s.goalMl });
  }
}

export function getDay(
  store: KeyValueStore,
  key: string,
): DayRecord | undefined {
  return readJson<DayRecord>(store, dayStorageKey(key));
}

function putDay(store: KeyValueStore, key: string, rec: DayRecord): void {
  store.set(dayStorageKey(key), JSON.stringify(rec));
}

export function addLog(store: KeyValueStore, ml: number, at: Date): DrinkLog {
  const key = dayKey(at);
  const rec = getDay(store, key) ?? {
    goalMl: loadSettings(store).goalMl,
    logs: [],
  };
  const log: DrinkLog = {
    id: `${at.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    ml: Math.round(ml),
    at: at.getTime(),
  };
  putDay(store, key, { ...rec, logs: [...rec.logs, log] });
  return log;
}

export function deleteLog(store: KeyValueStore, key: string, id: string): void {
  const rec = getDay(store, key);
  if (rec) {
    putDay(store, key, { ...rec, logs: rec.logs.filter(l => l.id !== id) });
  }
}

export function updateLog(
  store: KeyValueStore,
  key: string,
  id: string,
  ml: number,
): void {
  const rec = getDay(store, key);
  if (rec) {
    putDay(store, key, {
      ...rec,
      logs: rec.logs.map(l => (l.id === id ? { ...l, ml: Math.round(ml) } : l)),
    });
  }
}

/** Puts a deleted drink back exactly as it was (used by Undo). */
export function restoreLog(store: KeyValueStore, log: DrinkLog): void {
  const key = dayKey(new Date(log.at));
  const rec = getDay(store, key) ?? {
    goalMl: loadSettings(store).goalMl,
    logs: [],
  };
  if (rec.logs.some(l => l.id === log.id)) {
    return;
  }
  putDay(store, key, { ...rec, logs: [...rec.logs, log] });
}

/** Every stored day key (YYYY-MM-DD), oldest first. */
export function listDayKeys(store: KeyValueStore): string[] {
  return store
    .keys()
    .filter(k => k.startsWith(DAY_PREFIX))
    .map(k => k.slice(DAY_PREFIX.length))
    .sort();
}
