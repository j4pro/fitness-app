import {
  addEntry,
  dayEntries,
  dayTotals,
  nutrientsFor,
  recentFoods,
  removeEntry,
  toggleFavourite,
  favouriteFoods,
  type Food,
} from '../../src/fuel/log';
import { createMemoryStore } from '../../src/hydration/store';

const chicken: Food = {
  id: 'off:123',
  name: 'Grilled chicken',
  per100: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 },
  servingG: 150,
};

test('nutrients scale from per-100 g to the portion', () => {
  expect(nutrientsFor(chicken, 150)).toEqual({
    kcal: 248,
    protein: 46.5,
    carbs: 0,
    fat: 5.4,
  });
});

test('entries are stored per day and meal and add up', () => {
  const s = createMemoryStore();
  const a = addEntry(s, '2026-12-10', {
    meal: 'lunch',
    name: chicken.name,
    grams: 150,
    ...nutrientsFor(chicken, 150),
    food: chicken,
  });
  addEntry(s, '2026-12-10', {
    meal: 'snacks',
    name: 'Just calories',
    kcal: 200,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  expect(dayEntries(s, '2026-12-10')).toHaveLength(2);
  expect(dayTotals(dayEntries(s, '2026-12-10')).kcal).toBe(448);
  removeEntry(s, '2026-12-10', a.id);
  expect(dayTotals(dayEntries(s, '2026-12-10')).kcal).toBe(200);
});

test('logged foods become recents (newest first, no duplicates)', () => {
  const s = createMemoryStore();
  const rice: Food = { ...chicken, id: 'off:9', name: 'Rice' };
  for (const f of [chicken, rice, chicken]) {
    addEntry(s, '2026-12-10', {
      meal: 'dinner',
      name: f.name,
      grams: 100,
      ...nutrientsFor(f, 100),
      food: f,
    });
  }
  expect(recentFoods(s).map(f => f.name)).toEqual(['Grilled chicken', 'Rice']);
});

test('favourites toggle on and off', () => {
  const s = createMemoryStore();
  toggleFavourite(s, chicken);
  expect(favouriteFoods(s).map(f => f.id)).toEqual(['off:123']);
  toggleFavourite(s, chicken);
  expect(favouriteFoods(s)).toEqual([]);
});
