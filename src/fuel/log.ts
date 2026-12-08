import type { KeyValueStore } from '../hydration/store';

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export const MEALS: { id: Meal; label: string; emoji: string }[] = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🥣' },
  { id: 'lunch', label: 'Lunch', emoji: '🍗' },
  { id: 'dinner', label: 'Dinner', emoji: '🍝' },
  { id: 'snacks', label: 'Snacks', emoji: '🍎' },
];

export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** A food from search, a barcode, or one you logged before. */
export interface Food {
  id: string;
  name: string;
  brand?: string;
  /** Per 100 g (or 100 ml). */
  per100: Nutrients;
  /** Grams in one serving, when known. */
  servingG?: number;
  servingLabel?: string;
}

export interface Entry extends Nutrients {
  id: string;
  meal: Meal;
  name: string;
  grams?: number;
  at: number;
  food?: Food;
}

const DAY = (key: string) => `fuel.day.${key}`;
const RECENT = 'fuel.recent';
const FAV = 'fuel.fav';
const MAX_RECENT = 30;

const listeners = new Set<() => void>();
export const subscribeFuel = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const notify = () => listeners.forEach(l => l());

const read = <T>(store: KeyValueStore, key: string, fallback: T): T => {
  try {
    const raw = store.getString(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Nutrients for a portion in grams. */
export function nutrientsFor(food: Food, grams: number): Nutrients {
  const k = grams / 100;
  return {
    kcal: Math.round(food.per100.kcal * k),
    protein: r1(food.per100.protein * k),
    carbs: r1(food.per100.carbs * k),
    fat: r1(food.per100.fat * k),
  };
}

export const dayEntries = (store: KeyValueStore, key: string): Entry[] =>
  read<Entry[]>(store, DAY(key), []);

export function dayTotals(entries: Entry[]): Nutrients {
  return entries.reduce<Nutrients>(
    (t, e) => ({
      kcal: t.kcal + e.kcal,
      protein: r1(t.protein + e.protein),
      carbs: r1(t.carbs + e.carbs),
      fat: r1(t.fat + e.fat),
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

let seq = 0;

export function addEntry(
  store: KeyValueStore,
  key: string,
  e: Omit<Entry, 'id' | 'at'> & { at?: number },
): Entry {
  const entry: Entry = {
    ...e,
    id: `${Date.now().toString(36)}-${(seq++).toString(36)}`,
    at: e.at ?? Date.now(),
  };
  store.set(DAY(key), JSON.stringify([...dayEntries(store, key), entry]));
  if (entry.food) {
    const rest = recentFoods(store).filter(f => f.id !== entry.food!.id);
    store.set(
      RECENT,
      JSON.stringify([entry.food, ...rest].slice(0, MAX_RECENT)),
    );
  }
  notify();
  return entry;
}

export function removeEntry(store: KeyValueStore, key: string, id: string) {
  store.set(
    DAY(key),
    JSON.stringify(dayEntries(store, key).filter(e => e.id !== id)),
  );
  notify();
}

export function restoreEntry(store: KeyValueStore, key: string, entry: Entry) {
  store.set(DAY(key), JSON.stringify([...dayEntries(store, key), entry]));
  notify();
}

export const recentFoods = (store: KeyValueStore): Food[] =>
  read<Food[]>(store, RECENT, []);
export const favouriteFoods = (store: KeyValueStore): Food[] =>
  read<Food[]>(store, FAV, []);
export const isFavourite = (store: KeyValueStore, id: string) =>
  favouriteFoods(store).some(f => f.id === id);

export function toggleFavourite(store: KeyValueStore, food: Food) {
  const favs = favouriteFoods(store);
  const next = favs.some(f => f.id === food.id)
    ? favs.filter(f => f.id !== food.id)
    : [food, ...favs];
  store.set(FAV, JSON.stringify(next));
  notify();
}
