export type Sex = 'male' | 'female';
export type Activity = 'low' | 'light' | 'moderate' | 'high';
export type Goal = 'lose' | 'maintain' | 'build';

export interface Body {
  sex: Sex;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  activity: Activity;
  goal: Goal;
  /** Set when the user types their own calorie target. */
  kcalOverride?: number;
}

export interface Target {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export const ACTIVITY: Record<
  Activity,
  { factor: number; label: string; hint: string }
> = {
  low: {
    factor: 1.2,
    label: 'Mostly sitting',
    hint: 'Desk job, little walking',
  },
  light: {
    factor: 1.375,
    label: 'A bit active',
    hint: 'Some walking, light exercise',
  },
  moderate: { factor: 1.55, label: 'Active', hint: 'Exercise 3–5 days a week' },
  high: {
    factor: 1.725,
    label: 'Very active',
    hint: 'Hard exercise most days',
  },
};

export const GOALS: Record<
  Goal,
  { adjust: number; proteinPerKg: number; label: string }
> = {
  lose: { adjust: -500, proteinPerKg: 1.8, label: 'Lose weight' },
  maintain: { adjust: 0, proteinPerKg: 1.4, label: 'Stay the same' },
  build: { adjust: 300, proteinPerKg: 2.0, label: 'Build muscle' },
};

const complete = (b: Body) =>
  b.weightKg > 0 && b.heightCm > 0 && b.birthYear > 1900;

/** Calories the body uses at rest (Mifflin-St Jeor). */
export function bmr(b: Body, now: Date): number {
  const age = now.getFullYear() - b.birthYear;
  const base = 10 * b.weightKg + 6.25 * b.heightCm - 5 * age;
  return Math.round(base + (b.sex === 'male' ? 5 : -161));
}

/** Daily calories and protein/carbs/fat in grams, or null without body details. */
export function dailyTarget(b: Body, now: Date): Target | null {
  if (!complete(b)) {
    return null;
  }
  const g = GOALS[b.goal];
  const kcal =
    b.kcalOverride && b.kcalOverride > 0
      ? Math.round(b.kcalOverride)
      : Math.round(
          (bmr(b, now) * ACTIVITY[b.activity].factor + g.adjust) / 10,
        ) * 10;
  const protein = Math.round(g.proteinPerKg * b.weightKg);
  const fatKcal = kcal * 0.25;
  const fat = Math.round(fatKcal / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fatKcal) / 4));
  return { kcal, protein, carbs, fat };
}
