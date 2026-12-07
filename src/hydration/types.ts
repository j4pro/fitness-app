export type Unit = 'ml' | 'oz';

export type ReminderInterval = 60 | 90 | 120 | 180;

export interface HydrationSettings {
  goalMl: number;
  unit: Unit;
  /** Minutes after local midnight. */
  wakeStartMin: number;
  /** Minutes after local midnight; always later than wakeStartMin. */
  wakeEndMin: number;
  intervalMin: ReminderInterval;
  remindersEnabled: boolean;
  setupDone: boolean;
}

export const DEFAULT_SETTINGS: HydrationSettings = {
  goalMl: 2500,
  unit: 'ml',
  wakeStartMin: 480,
  wakeEndMin: 1320,
  intervalMin: 120,
  remindersEnabled: true,
  setupDone: false,
};

export interface DrinkLog {
  id: string;
  ml: number;
  /** Epoch milliseconds. */
  at: number;
}

export interface DayRecord {
  /** The goal that applied on this day. */
  goalMl: number;
  logs: DrinkLog[];
}
