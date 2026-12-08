/** One day of activity, as read from Apple Health / Health Connect. */
export interface HealthDay {
  /** Steps in each hour, 0..23. */
  steps: number[];
  /** Active ("from moving") calories in each hour. */
  activeKcal: number[];
  /** Resting ("just by living") calories for the whole day. */
  restingKcal: number;
  distanceM: number;
  floors: number;
  activeMin: number;
}

export type HealthAvailability = 'available' | 'unavailable' | 'needs-install';

export interface HealthSource {
  availability(): Promise<HealthAvailability>;
  /** Shows the system access sheet; true once it was answered. */
  requestAccess(): Promise<boolean>;
  getDay(key: string): Promise<HealthDay>;
  /** Sleep stages for the night ending on `key`. */
  getSleep?(
    key: string,
  ): Promise<{ start: number; end: number; stage: string }[]>;
}

export type HealthStatus =
  | 'connected'
  | 'not-connected'
  | 'unavailable'
  | 'needs-install';

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
