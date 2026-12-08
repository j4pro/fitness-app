import type { KeyValueStore } from '../hydration/store';

export type Stage = 'inBed' | 'awake' | 'light' | 'deep' | 'rem' | 'asleep';
export interface StageSpan {
  start: number;
  end: number;
  stage: Stage;
}

export interface Night {
  bed: number;
  wake: number;
  /** Minutes actually asleep. */
  minutes: number;
  byStage: Partial<Record<Stage, number>>;
  stages: StageSpan[];
  source: 'health' | 'you';
  rating?: number;
}

export interface RestSettings {
  goalMin: number;
  /** Minutes after midnight, or null when the reminder is off. */
  reminderMin: number | null;
}

export const RATINGS = [
  { value: 1, emoji: '😫', label: 'Rough' },
  { value: 2, emoji: '😐', label: 'Okay' },
  { value: 3, emoji: '😊', label: 'Good' },
  { value: 4, emoji: '🤩', label: 'Great' },
];

const HEALTH = (k: string) => `rest.health.${k}`;
const LOG = (k: string) => `rest.log.${k}`;
const SETTINGS = 'rest.settings';
const ASLEEP: Stage[] = ['light', 'deep', 'rem', 'asleep'];

const listeners = new Set<() => void>();
export const subscribeRest = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const notifyRest = () => listeners.forEach(l => l());

const read = <T>(store: KeyValueStore, key: string, fallback: T): T => {
  try {
    const raw = store.getString(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const mins = (ms: number) => Math.round(ms / 60000);

/** Turn sleep stages into a night: first to last time asleep. */
export function nightFromStages(stages: StageSpan[]): Night | null {
  const sorted = [...stages]
    .filter(s => s.end > s.start)
    .sort((a, b) => a.start - b.start);
  const asleep = sorted.filter(s => ASLEEP.includes(s.stage));
  if (!asleep.length) {
    return null;
  }
  const byStage: Partial<Record<Stage, number>> = {};
  for (const s of sorted) {
    byStage[s.stage] = (byStage[s.stage] ?? 0) + mins(s.end - s.start);
  }
  return {
    bed: asleep[0].start,
    wake: Math.max(...asleep.map(s => s.end)),
    minutes: asleep.reduce((a, s) => a + mins(s.end - s.start), 0),
    byStage,
    stages: sorted,
    source: 'health',
  };
}

export const saveHealthSleep = (
  store: KeyValueStore,
  key: string,
  stages: StageSpan[],
) => {
  store.set(HEALTH(key), JSON.stringify(stages));
  notifyRest();
};

interface Log {
  bed?: number;
  wake?: number;
  rating?: number;
}

/** The night ending on `key`: your own log wins over health data. */
export function nightFor(store: KeyValueStore, key: string): Night | null {
  const log = read<Log>(store, LOG(key), {});
  let night: Night | null = null;
  if (log.bed && log.wake && log.wake > log.bed) {
    night = {
      bed: log.bed,
      wake: log.wake,
      minutes: mins(log.wake - log.bed),
      byStage: {},
      stages: [],
      source: 'you',
    };
  } else {
    night = nightFromStages(read<StageSpan[]>(store, HEALTH(key), []));
  }
  return night ? { ...night, rating: log.rating } : null;
}

export const ratingFor = (store: KeyValueStore, key: string) =>
  read<Log>(store, LOG(key), {}).rating;

export function logNight(
  store: KeyValueStore,
  key: string,
  bed: number,
  wake: number,
) {
  store.set(
    LOG(key),
    JSON.stringify({ ...read<Log>(store, LOG(key), {}), bed, wake }),
  );
  notifyRest();
}

export function clearLoggedNight(store: KeyValueStore, key: string) {
  const { rating } = read<Log>(store, LOG(key), {});
  store.set(LOG(key), JSON.stringify({ rating }));
  notifyRest();
}

export function setRating(store: KeyValueStore, key: string, rating: number) {
  store.set(
    LOG(key),
    JSON.stringify({ ...read<Log>(store, LOG(key), {}), rating }),
  );
  notifyRest();
}

export function loadRestSettings(store: KeyValueStore): RestSettings {
  return {
    goalMin: 480,
    reminderMin: null,
    ...read<Partial<RestSettings>>(store, SETTINGS, {}),
  };
}

export function saveRestSettings(store: KeyValueStore, s: RestSettings) {
  store.set(SETTINGS, JSON.stringify(s));
  notifyRest();
}

export function formatSleep(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) {
    return `${m}m`;
  }
  return m ? `${h}h ${m}m` : `${h}h`;
}
