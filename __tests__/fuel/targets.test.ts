import { bmr, dailyTarget } from '../../src/fuel/targets';

const body = {
  sex: 'male' as const,
  birthYear: 1996,
  heightCm: 180,
  weightKg: 75,
  activity: 'moderate' as const,
  goal: 'build' as const,
};
const now = new Date(2026, 11, 10);

test('BMR follows Mifflin-St Jeor', () => {
  // 10*75 + 6.25*180 - 5*30 + 5 = 1730
  expect(bmr(body, now)).toBe(1730);
  expect(bmr({ ...body, sex: 'female' }, now)).toBe(1564);
});

test('daily target applies activity and goal, then splits protein/carbs/fat', () => {
  const t = dailyTarget(body, now)!;
  // 1730 * 1.55 = 2681.5 -> +300 = 2982 (rounded to 10 -> 2980)
  expect(t.kcal).toBe(2980);
  expect(t.protein).toBe(150); // 2.0 g/kg
  expect(t.fat).toBe(83); // 25% / 9
  expect(t.carbs).toBe(409); // (2980 - 600 - 745) / 4
});

test('losing weight takes 500 off and uses 1.8 g/kg protein', () => {
  const t = dailyTarget({ ...body, goal: 'lose' }, now)!;
  expect(t.kcal).toBe(2180);
  expect(t.protein).toBe(135);
});

test('a manual calorie target overrides the formula', () => {
  expect(dailyTarget({ ...body, kcalOverride: 2400 }, now)!.kcal).toBe(2400);
});

test('missing body details give no target', () => {
  expect(dailyTarget({ ...body, weightKg: 0 }, now)).toBeNull();
});
