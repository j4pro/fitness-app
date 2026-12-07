import { addDays, atMinute, dayKey, remainingMl, totalForDay } from './day';
import type { DayRecord, HydrationSettings, Unit } from './types';
import { formatAmount, formatDuration } from './units';

export interface PlannedReminder {
  id: string;
  fireAt: Date;
  title: string;
  body: string;
}

export const MAX_PENDING = 60;
export const REMINDER_ID_PREFIX = 'hydration-';

const pad = (n: number) => String(n).padStart(2, '0');

function reminderCopy(
  remaining: number,
  consumed: number,
  goal: number,
  minutesLeft: number,
  isLast: boolean,
  unit: Unit,
): { title: string; body: string } {
  const amt = formatAmount(remaining, unit);
  const left = formatDuration(minutesLeft);
  if (isLast) {
    return {
      title: 'Last call 💧',
      body: `Last call — ${amt} to hit today's goal`,
    };
  }
  if (consumed >= goal / 2) {
    return {
      title: 'Keep it up 💧',
      body: `Halfway there! ${amt} left · ${left} to go`,
    };
  }
  return {
    title: 'Time for water 💧',
    body: `${amt} to go · ${left} left today`,
  };
}

export function planReminders(input: {
  settings: HydrationSettings;
  today: DayRecord | undefined;
  now: Date;
  daysAhead?: number;
}): PlannedReminder[] {
  const { settings, today, now } = input;
  const daysAhead = input.daysAhead ?? 2;
  if (!settings.remindersEnabled || !settings.setupDone) {
    return [];
  }
  const out: PlannedReminder[] = [];
  const intervalMs = settings.intervalMin * 60_000;

  for (let i = 0; i <= daysAhead; i++) {
    const d = addDays(now, i);
    const start = atMinute(d, settings.wakeStartMin);
    const end = atMinute(d, settings.wakeEndMin);

    let goal = settings.goalMl;
    let consumed = 0;
    let anchor = start.getTime();
    if (i === 0) {
      goal = today?.goalMl ?? settings.goalMl;
      consumed = totalForDay(today);
      const lastLog = today?.logs.reduce((m, l) => Math.max(m, l.at), 0) ?? 0;
      if (lastLog >= start.getTime()) {
        anchor = lastLog;
      }
    }
    const remaining = i === 0 ? remainingMl(today, goal) : goal;
    if (remaining === 0) {
      continue;
    }

    const slots: number[] = [];
    for (let at = anchor + intervalMs; at < end.getTime(); at += intervalMs) {
      if (at > now.getTime()) {
        slots.push(at);
      }
    }
    slots.forEach((at, idx) => {
      const fireAt = new Date(at);
      const minutesLeft = (end.getTime() - at) / 60_000;
      const copy = reminderCopy(
        remaining,
        consumed,
        goal,
        minutesLeft,
        idx === slots.length - 1,
        settings.unit,
      );
      out.push({
        id: `${REMINDER_ID_PREFIX}${dayKey(d)}-${pad(fireAt.getHours())}${pad(
          fireAt.getMinutes(),
        )}`,
        fireAt,
        ...copy,
      });
    });
  }
  return out.slice(0, MAX_PENDING);
}

export function goalReachedCopy(
  totalMl: number,
  unit: Unit,
): { title: string; body: string } {
  return {
    title: 'Goal reached 🎉',
    body: `You drank ${formatAmount(totalMl, unit)} today. Nice work!`,
  };
}
