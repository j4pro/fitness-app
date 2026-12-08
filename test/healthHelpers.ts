import type { HealthAvailability, HealthDay } from '../src/health/types';

/** A day whose steps and active calories are spread over 8:00–20:00. */
export function sampleDay(
  steps: number,
  active: number,
  resting = 1020,
): HealthDay {
  const spread = (total: number) =>
    Array.from({ length: 24 }, (_, h) =>
      h >= 8 && h < 20 ? Math.round(total / 12) : 0,
    ).map((v, h, arr) =>
      h === 19 ? total - arr.slice(0, 19).reduce((a, b) => a + b, 0) : v,
    );
  return {
    steps: spread(steps),
    activeKcal: spread(active),
    restingKcal: resting,
    distanceM: Math.round(steps * 0.72),
    floors: 9,
    activeMin: 42,
  };
}

/** In-memory HealthSource for tests and previews. */
export function fakeSource(
  days: Record<string, HealthDay>,
  availability: HealthAvailability = 'available',
) {
  return {
    availability: jest.fn(async () => availability),
    requestAccess: jest.fn(async () => true),
    getSleep: jest.fn(
      async (_key: string) =>
        [] as { start: number; end: number; stage: string }[],
    ),
    getDay: jest.fn(async (key: string) => {
      const d = days[key];
      if (!d) {
        return sampleDay(0, 0, 0);
      }
      return d;
    }),
  };
}
