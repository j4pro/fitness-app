import type { DayRecord } from './types';

const LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface WeekDay {
  key: string;
  label: string;
  isToday: boolean;
  isFuture: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function atMinute(d: Date, minuteOfDay: number): Date {
  return new Date(
    d.getFullYear(),
    d.getMonth(),
    d.getDate(),
    Math.floor(minuteOfDay / 60),
    minuteOfDay % 60,
  );
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

export function totalForDay(rec: DayRecord | undefined): number {
  return rec ? rec.logs.reduce((sum, l) => sum + l.ml, 0) : 0;
}

export function remainingMl(
  rec: DayRecord | undefined,
  goalMl: number,
): number {
  return Math.max(0, goalMl - totalForDay(rec));
}

export function weekDays(now: Date): WeekDay[] {
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = addDays(now, -mondayOffset);
  const todayKey = dayKey(now);
  return LABELS.map((label, i) => {
    const key = dayKey(addDays(monday, i));
    return {
      key,
      label,
      isToday: key === todayKey,
      isFuture: i > mondayOffset,
    };
  });
}
