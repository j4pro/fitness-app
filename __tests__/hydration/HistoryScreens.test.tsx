import React from 'react';
import { act } from 'react-test-renderer';
import { HistoryScreen } from '../../src/hydration/screens/HistoryScreen';
import { DayScreen } from '../../src/hydration/screens/DayScreen';
import { WeekBars } from '../../src/hydration/components/WeekBars';
import { addLog, getDay, saveSettings } from '../../src/hydration/repository';
import { createMemoryStore } from '../../src/hydration/store';
import { totalForDay, weekDays } from '../../src/hydration/day';
import { DEFAULT_SETTINGS } from '../../src/hydration/types';
import { allText, fakeNotifier, renderWith } from '../../test/hydrationHelpers';

jest.useFakeTimers();

const now = new Date(2026, 11, 7, 21, 0); // Mon 7 Dec

function seeded() {
  const st = createMemoryStore();
  saveSettings(
    st,
    { ...DEFAULT_SETTINGS, setupDone: true },
    new Date(2026, 10, 1),
  );
  const data: Record<number, number> = {
    1: 2800,
    2: 1800,
    3: 2550,
    4: 1600,
    5: 2600,
    6: 2500,
    7: 900,
  };
  Object.entries(data).forEach(([d, ml]) =>
    addLog(st, ml, new Date(2026, 11, Number(d), 12)),
  );
  return st;
}

const pressable = (r: any, id: string) =>
  r.root.find(
    (n: any) => n.props.testID === id && typeof n.props.onPress === 'function',
  );

test('history shows week stats and opens a tapped calendar day', async () => {
  const onOpenDay = jest.fn();
  const r = await renderWith(
    <HistoryScreen onBack={jest.fn()} onOpenDay={onOpenDay} />,
    {
      store: seeded(),
      now: () => now,
      notifier: fakeNotifier(),
    },
  );
  const t = allText(r);
  expect(t).toEqual(
    expect.arrayContaining(['2.1 L', '4 / 7', '2 days', '2.8 L', 'Tue 1 Dec']),
  );
  await act(async () => pressable(r, 'cal-2026-12-01').props.onPress());
  expect(onOpenDay).toHaveBeenCalledWith('2026-12-01');
  // future days can't be opened
  expect(pressable(r, 'cal-2026-12-20').props.disabled).toBe(true);
  await act(async () => r.unmount());
});

test('month view covers the calendar month so far', async () => {
  const r = await renderWith(
    <HistoryScreen onBack={jest.fn()} onOpenDay={jest.fn()} />,
    {
      store: seeded(),
      now: () => now,
      notifier: fakeNotifier(),
    },
  );
  await act(async () => pressable(r, 'range-month').props.onPress());
  expect(allText(r)).toEqual(
    expect.arrayContaining(['4 / 7', 'days this month']),
  );
  await act(async () => r.unmount());
});

test('a past day shows its total and steps between days', async () => {
  const onChangeDay = jest.fn();
  const r = await renderWith(
    <DayScreen
      dayKey="2026-12-01"
      onBack={jest.fn()}
      onChangeDay={onChangeDay}
    />,
    { store: seeded(), now: () => now, notifier: fakeNotifier() },
  );
  expect(allText(r)).toEqual(
    expect.arrayContaining([
      'Tue 1 Dec',
      '2.8 L',
      '112% of 2.5 L',
      'Goal met 🎉',
    ]),
  );
  await act(async () => pressable(r, 'day-prev').props.onPress());
  expect(onChangeDay).toHaveBeenCalledWith('2026-11-30');
  await act(async () => pressable(r, 'day-next').props.onPress());
  expect(onChangeDay).toHaveBeenCalledWith('2026-12-02');
  await act(async () => r.unmount());
});

test('you cannot step past today', async () => {
  const r = await renderWith(
    <DayScreen
      dayKey="2026-12-07"
      onBack={jest.fn()}
      onChangeDay={jest.fn()}
    />,
    { store: seeded(), now: () => now, notifier: fakeNotifier() },
  );
  expect(pressable(r, 'day-next').props.disabled).toBe(true);
  await act(async () => r.unmount());
});

test('add a forgotten drink to a past day at a chosen time', async () => {
  const store = seeded();
  const r = await renderWith(
    <DayScreen
      dayKey="2026-12-02"
      onBack={jest.fn()}
      onChangeDay={jest.fn()}
    />,
    { store, now: () => now, notifier: fakeNotifier() },
  );
  await act(async () => pressable(r, 'add-past-drink').props.onPress());
  await act(async () => pressable(r, 'past-preset-250').props.onPress());
  await act(async () => pressable(r, 'past-time-plus').props.onPress()); // 12:00 -> 12:15
  await act(async () => pressable(r, 'past-save').props.onPress());
  const day = getDay(store, '2026-12-02')!;
  expect(totalForDay(day)).toBe(2050);
  const added = day.logs.find(l => l.ml === 250)!;
  expect(new Date(added.at).getHours()).toBe(12);
  expect(new Date(added.at).getMinutes()).toBe(15);
  expect(allText(r)).toContain('2.1 L');
  await act(async () => r.unmount());
});

test('week strip opens past days and history', async () => {
  const onOpenDay = jest.fn();
  const onOpenHistory = jest.fn();
  const days = weekDays(now).map(d => ({
    ...d,
    pct: d.isFuture ? null : 50,
    met: false,
  }));
  const r = await renderWith(
    <WeekBars
      days={days}
      onOpenDay={onOpenDay}
      onOpenHistory={onOpenHistory}
    />,
    { store: createMemoryStore(), now: () => now, notifier: fakeNotifier() },
  );
  await act(async () => pressable(r, 'open-history').props.onPress());
  expect(onOpenHistory).toHaveBeenCalled();
  // week of Mon 7 Dec: today is the only non-future day; open it
  await act(async () => pressable(r, 'week-2026-12-07').props.onPress());
  expect(onOpenDay).toHaveBeenCalledWith('2026-12-07');
  expect(pressable(r, 'week-2026-12-08').props.disabled).toBe(true);
  await act(async () => r.unmount());
});

test('week header summarises goals met so far and offers a History pill', async () => {
  const thu = new Date(2026, 11, 10, 12);
  const days = weekDays(thu).map((d, i) => ({
    ...d,
    pct: d.isFuture ? null : [100, 40, 110, 60][i],
    met: !d.isFuture && [true, false, true, false][i],
  }));
  const r = await renderWith(
    <WeekBars days={days} onOpenHistory={jest.fn()} />,
    {
      store: createMemoryStore(),
      now: () => thu,
      notifier: fakeNotifier(),
    },
  );
  expect(allText(r)).toEqual(
    expect.arrayContaining(['This week', '2 of 4 goals met', 'History']),
  );
  expect(pressable(r, 'open-history').props.accessibilityLabel).toBe(
    'Open history',
  );
  await act(async () => r.unmount());
});

test('week bars: met days green, today amber, empty today still visible, future muted', async () => {
  const thu = new Date(2026, 11, 10, 12);
  const days = weekDays(thu).map((d, i) => ({
    ...d,
    pct: d.isFuture ? null : [100, 40, 140, 0][i],
    met: !d.isFuture && [true, false, true, false][i],
  }));
  const r = await renderWith(<WeekBars days={days} />, {
    store: createMemoryStore(),
    now: () => thu,
    notifier: fakeNotifier(),
  });
  const bar = (key: string) =>
    r.root.find((n: any) => n.props.testID === `bar-${key}` && n.props.style)
      .props.style;
  const flat = (s: any) => Object.assign({}, ...[s].flat(3).filter(Boolean));
  const mon = flat(bar('2026-12-07'));
  const tue = flat(bar('2026-12-08'));
  const wed = flat(bar('2026-12-09'));
  const thuBar = flat(bar('2026-12-10'));
  const fri = flat(bar('2026-12-11'));
  expect(mon.backgroundColor).toBe(wed.backgroundColor); // both met
  expect(tue.backgroundColor).not.toBe(mon.backgroundColor);
  expect(thuBar.backgroundColor).not.toBe(mon.backgroundColor); // today: amber
  expect(thuBar.backgroundColor).not.toBe(tue.backgroundColor);
  expect(wed.height).toBe(mon.height); // clamped at 100%
  expect(thuBar.height).toBeGreaterThan(0); // 0 ml today still shows a stub
  expect(pressable(r, 'week-2026-12-11').props.disabled).toBe(true);
  expect(fri.height).toBeGreaterThan(0);
  await act(async () => r.unmount());
});
