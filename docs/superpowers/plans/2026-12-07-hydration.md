# Hydration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Gainly's first feature — a hydration tracker with a daily goal, one-tap logging, and on-device reminders whose text says how much water and how much of the day is left — inside a new app shell styled like the reference.

**Architecture:** Pure TypeScript core (units, day maths, reminder planner) with no React/native imports, fully unit-tested. A small storage layer behind a `KeyValueStore` interface (MMKV in the app, in-memory in tests). A notifications adapter wraps Notifee; `replan()` recomputes and re-schedules all hydration reminders after every log, settings change and app foreground. UI is React Navigation bottom tabs with a custom floating tab bar and theme tokens.

**Tech Stack:** React Native 0.88, TypeScript, `@notifee/react-native`, `react-native-mmkv` + `react-native-nitro-modules`, `@react-navigation/native` + `@react-navigation/bottom-tabs` + `react-native-screens`, `react-native-svg`, Jest + `react-test-renderer`.

**Spec:** `docs/superpowers/specs/2026-12-07-hydration-design.md` (UI reference: `docs/superpowers/specs/assets/2026-12-07-ui-reference.png`)

## Global Constraints

- iOS native linking stays on the existing SPM setup (`ios/ReactNativeSPM`); after adding/removing native packages run `npx react-native spm update`. Switching to CocoaPods is a last resort that needs the user's OK.
- Notifee fallback if it cannot build/run under RN 0.88: `expo-notifications` behind the same `src/hydration/notifications.ts` interface.
- All amounts stored in **ml** (integers). 1 oz = 29.5735 ml.
- Goal default 2,500 ml; range 500–6,000 ml; step 100 ml.
- Waking hours default 08:00–22:00; end must be later than start; latest end 23:59; never crosses midnight.
- Reminder interval options: 60, 90, 120 (default), 180 minutes.
- Quick-add presets: ml → 150, 250, 500; oz → 5, 8, 16. Notification action: "+250 ml" (ml) / "+8 oz" (oz).
- A day is local midnight to midnight. Each day stores the goal that applied that day.
- Schedule today + next 2 days; never more than 60 pending hydration notifications.
- Colours only from `src/theme/tokens.ts`: charcoal `#18181B` / `#27272A` / `#09090B`, orange `#F97316`, background `#F4F4F5`, track/border `#E4E4E7`, card `#FFFFFF`, muted text `#71717A`.
- Light mode only for now; no colour literals outside the theme module.
- Never mention AI tools in commit messages or code comments.

## Review Focus

1. **Midnight while the app is open** — the screen must roll over to a new empty day and reminders must re-plan; yesterday's logs must not count today. (Task 6: `useHydration` rollover test.)
2. **Deleting a log after the goal was reached** — total drops below goal, so reminders must come back. (Task 4: `replan` test.)
3. **Quick-log from a notification while the app is killed** — the background handler must log and re-plan without any React tree. (Task 4: `handleNotificationEvent` test with memory store.)
4. **Notification permission denied** — nothing crashes, nothing is scheduled, the screen shows the banner. (Task 4: `applyPlan` denied test; Task 6 banner test.)
5. **Drinks logged outside waking hours (e.g. 07:50)** — still count toward today's total. (Task 2: `totalForDay` test.)

---

## File Structure

```
index.js                              register Notifee background handler (modify)
App.tsx                               providers + first-run gate + navigation (modify)
jest.config.js / jest.setup.js        transforms + native mocks (modify / create)
src/theme/tokens.ts                   colours, radii, spacing, type scale
src/hydration/types.ts                HydrationSettings, DrinkLog, DayRecord, Unit
src/hydration/units.ts                ml/oz conversion + display formatting
src/hydration/day.ts                  dayKey, totals, remaining, week strip data
src/hydration/planner.ts              pure reminder planner + copy
src/hydration/store.ts                KeyValueStore, MMKV + memory impls
src/hydration/repository.ts           settings + day records on top of a store
src/hydration/notifications.ts        Notifee adapter (permission, categories, apply plan)
src/hydration/replan.ts               replan(), logDrink(), handleNotificationEvent()
src/hydration/useHydration.ts         React hook used by the screens
src/hydration/components/*.tsx        ProgressRing, WeekStrip, QuickAddRow, TodayList, PermissionBanner
src/hydration/screens/HydrationScreen.tsx
src/hydration/screens/HydrationSettingsSheet.tsx, CustomAmountSheet.tsx, SetupScreen.tsx
src/navigation/RootTabs.tsx, FloatingTabBar.tsx
src/home/HomeScreen.tsx
__tests__/…                           mirrors src/
```

---

### Task 1: Native dependencies spike + test harness

Prove every native library builds and runs on iOS before feature work.

**Files:**
- Modify: `package.json`, `package-lock.json`, `jest.config.js`, `ios/…` (generated by `spm update`)
- Create: `jest.setup.js`, `src/dev/NativeCheck.tsx` (temporary, deleted at the end of this task)

**Interfaces:**
- Produces: installed packages; Jest able to import all of them.

- [ ] **Step 1:** `npm i @notifee/react-native react-native-mmkv react-native-nitro-modules @react-navigation/native @react-navigation/bottom-tabs react-native-screens react-native-svg`
- [ ] **Step 2:** `npx react-native spm update` — Expected: completes; `git status` shows updated `ios/ReactNativeSPM` / project files.
- [ ] **Step 3:** Temporarily render `NativeCheck` from `App.tsx`: an SVG circle, an MMKV write+read shown as text ("mmkv ok"), a button that calls `notifee.requestPermission()` then `notifee.displayNotification({title:'Gainly test'})`, inside a `NavigationContainer` with one bottom tab.
- [ ] **Step 4:** Build and run: `npx react-native run-ios --udid 9391DFE3-C016-4236-829F-7F6B1D9A5251 --no-packager` (Metro on 8081). Expected: "Successfully launched the app". On the simulator (via the device tools): circle visible, "mmkv ok" visible, tapping the button shows a banner notification.
- [ ] **Step 5:** If Notifee fails to build or run: remove it, `npx install-expo-modules@latest`, `npx expo install expo-notifications`, repeat Step 2–4, and note the swap at the top of `src/hydration/notifications.ts` when Task 4 creates it. If MMKV fails: try `react-native-mmkv@3`; if any other library fails, stop and report.
- [ ] **Step 6:** Jest: add `jest.setup.js` with `jest.mock('@notifee/react-native', () => require('@notifee/react-native/jest-mock'))`, `jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default)`, and a manual mock for `react-native-mmkv` exporting `createMMKV` returning an in-memory object; in `jest.config.js` add `setupFiles: ['./jest.setup.js']` and `transformIgnorePatterns: ['node_modules/(?!(@react-native|react-native|@react-navigation|@notifee)/)']`.
- [ ] **Step 7:** Remove `NativeCheck` and restore `App.tsx`. Run `npx jest` — Expected: existing App test PASS.
- [ ] **Step 8:** Commit: `git add -A && git commit -m "chore: add notification, storage, navigation and svg libraries"`

---

### Task 2: Theme tokens, units and day maths

**Files:**
- Create: `src/theme/tokens.ts`, `src/hydration/types.ts`, `src/hydration/units.ts`, `src/hydration/day.ts`
- Test: `__tests__/hydration/units.test.ts`, `__tests__/hydration/day.test.ts`

**Interfaces:**
- Produces:
  - `tokens`: `{ color: { charcoal, charcoalSoft, ink, accent, accentSoft:'#FED7AA', bg, track, card, muted, white }, radius: { card: 24, pill: 999, button: 16 }, space: { xs:4, s:8, m:12, l:16, xl:24 }, font: { title: 28, h2: 20, body: 15, small: 12 } }`
  - `type Unit = 'ml' | 'oz'`
  - `interface HydrationSettings { goalMl: number; unit: Unit; wakeStartMin: number; wakeEndMin: number; intervalMin: 60|90|120|180; remindersEnabled: boolean; setupDone: boolean }`
  - `const DEFAULT_SETTINGS: HydrationSettings` = `{goalMl:2500, unit:'ml', wakeStartMin:480, wakeEndMin:1320, intervalMin:120, remindersEnabled:true, setupDone:false}`
  - `interface DrinkLog { id: string; ml: number; at: number /* epoch ms */ }`
  - `interface DayRecord { goalMl: number; logs: DrinkLog[] }`
  - `ozToMl(oz: number): number` (rounded int), `mlToOz(ml: number): number` (rounded int)
  - `formatAmount(ml: number, unit: Unit): string` — ml: `<1000` → `"400 ml"`, `≥1000` → litres one decimal, trailing `.0` dropped (`"1.2 L"`, `"2 L"`); oz: `"8 oz"`. Thousands in ml use a comma (`"1,300 ml"` only via `formatNumber`).
  - `formatNumber(n: number): string` → `"1,300"`
  - `formatDuration(minutes: number): string` — `≥60` → floor hours `"5 h"`, else `"45 min"`
  - `presetsFor(unit: Unit): number[]` (ml values) — ml `[150,250,500]`; oz `[ozToMl(5), ozToMl(8), ozToMl(16)]`
  - `actionAmountMl(unit: Unit): number` — 250 or `ozToMl(8)`
  - `dayKey(d: Date): string` — local `"YYYY-MM-DD"`
  - `totalForDay(rec: DayRecord | undefined): number`
  - `remainingMl(rec: DayRecord | undefined, goalMl: number): number` — never negative
  - `weekDays(now: Date): { key: string; label: string; isToday: boolean; isFuture: boolean }[]` — Mon–Sun of `now`'s week, labels `"Mon"…"Sun"`
  - `atMinute(d: Date, minuteOfDay: number): Date` — local date at that minute

- [ ] **Step 1: Write failing tests**

```ts
test('formatAmount', () => {
  expect(formatAmount(400, 'ml')).toBe('400 ml');
  expect(formatAmount(1200, 'ml')).toBe('1.2 L');
  expect(formatAmount(2000, 'ml')).toBe('2 L');
  expect(formatAmount(237, 'oz')).toBe('8 oz');
});
test('conversions', () => { expect(ozToMl(8)).toBe(237); expect(mlToOz(2500)).toBe(85); });
test('formatDuration', () => { expect(formatDuration(380)).toBe('6 h'); expect(formatDuration(45)).toBe('45 min'); });
test('presets', () => { expect(presetsFor('ml')).toEqual([150,250,500]); expect(presetsFor('oz')).toEqual([148,237,473]); });
test('totalForDay counts logs before waking hours', () => {
  const at = new Date(2026, 11, 10, 7, 50).getTime();
  expect(totalForDay({goalMl:2500, logs:[{id:'a', ml:300, at}]})).toBe(300);
});
test('remainingMl never negative', () => { expect(remainingMl({goalMl:2500, logs:[{id:'a', ml:3000, at:0}]}, 2500)).toBe(0); });
test('weekDays Mon–Sun', () => {
  const w = weekDays(new Date(2026, 11, 10, 14, 0)); // Thu
  expect(w.map(d => d.label)).toEqual(['Mon','Tue','Wed','Thu','Fri','Sat','Sun']);
  expect(w[0].key).toBe('2026-12-07'); expect(w[3].isToday).toBe(true); expect(w[4].isFuture).toBe(true);
});
test('weekDays on a Sunday', () => { expect(weekDays(new Date(2026, 11, 13))[6].isToday).toBe(true); });
```

- [ ] **Step 2:** `npx jest __tests__/hydration` — Expected: FAIL (modules not found).
- [ ] **Step 3:** Implement the files above with the listed signatures and values.
- [ ] **Step 4:** `npx jest __tests__/hydration` — Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(hydration): theme tokens, units and day helpers"`

---

### Task 3: Reminder planner (pure)

**Files:**
- Create: `src/hydration/planner.ts`
- Test: `__tests__/hydration/planner.test.ts`

**Interfaces:**
- Consumes: Task 2 types and helpers.
- Produces:
  - `interface PlannedReminder { id: string; fireAt: Date; title: string; body: string }`
  - `planReminders(input: { settings: HydrationSettings; today: DayRecord | undefined; now: Date; daysAhead?: number /* default 2 */ }): PlannedReminder[]`
  - `goalReachedCopy(totalMl: number, unit: Unit): { title: string; body: string }` → `{ title: 'Goal reached 🎉', body: 'You drank 2.6 L today. Nice work!' }`

Algorithm (not fixed by the signature):
- Returns `[]` when `settings.remindersEnabled` is false.
- For each day `d` = today … today + daysAhead: `start = atMinute(d, wakeStartMin)`, `end = atMinute(d, wakeEndMin)`.
- Today: `goal = today?.goalMl ?? settings.goalMl`; `remaining = remainingMl(today, goal)`; if `remaining === 0` skip the day. Anchor = latest log time today if it is ≥ `start`, else `start`. Future days: anchor = `start`, remaining = `settings.goalMl`, consumed = 0.
- Slots: `anchor + k*interval` for k ≥ 1, keep those `> now` and `< end`.
- Copy per slot (amounts via `formatAmount`, time left = `formatDuration(minutes from slot to end)`):
  - last slot of the day: title `'Last call 💧'`, body `` `Last call — ${amt} to hit today's goal` ``
  - else if consumed ≥ 50% of goal: title `'Keep it up 💧'`, body `` `Halfway there! ${amt} left · ${left} to go` ``
  - else: title `'Time for water 💧'`, body `` `${amt} to go · ${left} left today` ``
- `id` = `` `hydration-${dayKey(d)}-${HHmm}` ``. Cap total at 60 (earliest first).

- [ ] **Step 1: Write failing tests**

```ts
const s = { ...DEFAULT_SETTINGS, setupDone: true };
const t = (h: number, m = 0) => new Date(2026, 11, 10, h, m);
const today = { goalMl: 2500, logs: [
  {id:'1', ml:300, at:t(7,50).getTime()}, {id:'2', ml:250, at:t(9,30).getTime()},
  {id:'3', ml:250, at:t(11,5).getTime()}, {id:'4', ml:500, at:t(13,40).getTime()} ] }; // 1300

test('today slots anchor on last log', () => {
  const r = planReminders({ settings: s, today, now: t(14,2), daysAhead: 0 });
  expect(r.map(x => x.fireAt)).toEqual([t(15,40), t(17,40), t(19,40), t(21,40)]);
  expect(r[0].body).toBe('Halfway there! 1.2 L left · 6 h to go');
  expect(r[3].body).toBe("Last call — 1.2 L to hit today's goal");
  expect(r[0].id).toBe('hydration-2026-12-10-1540');
});
test('below half uses default copy', () => {
  const r = planReminders({ settings: s, today: undefined, now: t(7), daysAhead: 0 });
  expect(r[0].fireAt).toEqual(t(10)); expect(r[0].body).toBe('2.5 L to go · 12 h left today');
});
test('goal met → nothing today, future days still planned', () => {
  const r = planReminders({ settings: s, today: {goalMl:2500, logs:[{id:'x', ml:2500, at:t(12).getTime()}]}, now: t(12,5) });
  expect(r.every(x => !x.id.includes('2026-12-10'))).toBe(true);
  expect(r.filter(x => x.id.includes('2026-12-11')).map(x => x.fireAt.getHours())).toEqual([10,12,14,16,18,20]);
});
test('after waking hours → nothing today', () => {
  expect(planReminders({ settings: s, today: undefined, now: t(22,30), daysAhead: 0 })).toEqual([]);
});
test('disabled → empty', () => {
  expect(planReminders({ settings: {...s, remindersEnabled:false}, today: undefined, now: t(9) })).toEqual([]);
});
test('oz copy', () => {
  const r = planReminders({ settings: {...s, unit:'oz'}, today: undefined, now: t(7), daysAhead: 0 });
  expect(r[0].body).toBe('85 oz to go · 12 h left today');
});
test('never more than 60', () => {
  expect(planReminders({ settings: {...s, intervalMin:60, wakeStartMin:0, wakeEndMin:1439}, today: undefined, now: t(0), daysAhead: 2 }).length).toBeLessThanOrEqual(60);
});
test('goalReachedCopy', () => { expect(goalReachedCopy(2600,'ml')).toEqual({ title:'Goal reached 🎉', body:'You drank 2.6 L today. Nice work!' }); });
```

- [ ] **Step 2:** `npx jest __tests__/hydration/planner.test.ts` — Expected: FAIL.
- [ ] **Step 3:** Implement `planReminders` and `goalReachedCopy` per the algorithm.
- [ ] **Step 4:** Run again — Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(hydration): reminder planner"`

---

### Task 4: Storage, notifications adapter and re-planning

**Files:**
- Create: `src/hydration/store.ts`, `src/hydration/repository.ts`, `src/hydration/notifications.ts`, `src/hydration/replan.ts`
- Modify: `index.js` (register background handler)
- Test: `__tests__/hydration/repository.test.ts`, `__tests__/hydration/replan.test.ts`

**Interfaces:**
- Consumes: Tasks 2–3.
- Produces:
  - `interface KeyValueStore { getString(k: string): string | undefined; set(k: string, v: string): void; remove(k: string): void }`
  - `createMemoryStore(): KeyValueStore`; `getAppStore(): KeyValueStore` (singleton MMKV id `'gainly'`)
  - Repository (keys `hydration.settings`, `hydration.day.<YYYY-MM-DD>`):
    - `loadSettings(store): HydrationSettings` (defaults when absent)
    - `saveSettings(store, s: HydrationSettings, now: Date): void` — if goal changed and today's record exists, update today's `goalMl`; past records untouched
    - `getDay(store, key: string): DayRecord | undefined`
    - `addLog(store, ml: number, at: Date): DrinkLog` — creates the day record with the current settings goal if missing; id = `` `${at.getTime()}-${random}` ``
    - `deleteLog(store, key: string, id: string): void`
  - Notifications (`notifications.ts`), only module importing Notifee:
    - `ensureSetup(unit: Unit): Promise<void>` — Android channel `'hydration'` (name "Hydration reminders"); iOS category `'hydration-reminder'` with action id `'quick-log'`, title `"+250 ml"` / `"+8 oz"`, no foreground launch
    - `requestPermission(): Promise<'granted' | 'denied'>`; `getPermission(): Promise<'granted' | 'denied' | 'undetermined'>`
    - `applyPlan(plan: PlannedReminder[], unit: Unit): Promise<'scheduled' | 'denied'>` — cancels every pending trigger whose id starts with `hydration-`, then (only if permission granted) creates timestamp triggers (Android: `alarmManager: { allowWhileIdle: true }`, inexact) with `data: { amountMl: String(actionAmountMl(unit)) }`, `ios.categoryId`, `android.actions:[{ title, pressAction: { id: 'quick-log' } }]`, `pressAction` default opens app
    - `showNow(title: string, body: string): Promise<void>`
  - `replan.ts`:
    - `replan(store, now: Date, notifier = notifications): Promise<'scheduled' | 'denied'>`
    - `logDrink(store, ml: number, now: Date, notifier = notifications): Promise<DrinkLog>` — adds, shows `goalReachedCopy` once when the total crosses the goal (`before < goal ≤ after`), then `replan`
    - `removeDrink(store, key: string, id: string, now: Date, notifier = notifications): Promise<void>` — deletes, then `replan`
    - `handleNotificationEvent(event: { type: number; detail: { pressAction?: { id: string }; notification?: { id?: string; data?: Record<string,string> } } }, store, now: Date, notifier = notifications): Promise<void>` — on `EventType.ACTION_PRESS` with `'quick-log'`: `logDrink(store, Number(data.amountMl), now)` and cancel that notification
  - `index.js`: `notifee.onBackgroundEvent(e => handleNotificationEvent(e, getAppStore(), new Date()))`

- [ ] **Step 1: Write failing tests** (memory store; a fake `notifier` object recording calls)

```ts
test('day keeps its goal; goal change only affects today', () => {
  const st = createMemoryStore();
  addLog(st, 500, new Date(2026,11,9,10));                    // yesterday, goal 2500
  addLog(st, 250, new Date(2026,11,10,9));                    // today
  saveSettings(st, {...loadSettings(st), goalMl: 3000}, new Date(2026,11,10,12));
  expect(getDay(st,'2026-12-09')!.goalMl).toBe(2500);
  expect(getDay(st,'2026-12-10')!.goalMl).toBe(3000);
});
test('deleteLog', () => { /* add two, delete one, total equals the other */ });
test('logDrink crossing goal shows goal reached once and plans no more today', async () => {
  // settings goal 2500, existing 2300; log 250 at 15:00
  // expect notifier.showNow called once with 'Goal reached 🎉'; applyPlan plan has no '2026-12-10' ids
  // log another 250 → showNow still called once
});
test('deleting a log after goal reached brings reminders back', async () => {
  // reach goal, then removeDrink → last applyPlan contains a '2026-12-10' id
});
test('quick-log action from background logs amount and re-plans', async () => {
  await handleNotificationEvent({ type: EventType.ACTION_PRESS, detail: { pressAction:{id:'quick-log'}, notification:{ id:'hydration-2026-12-10-1540', data:{amountMl:'250'} } } }, st, t(15,41), fake);
  expect(totalForDay(getDay(st,'2026-12-10'))).toBe(250);
  expect(fake.applyPlan).toHaveBeenCalled();
});
test('permission denied → replan returns denied, nothing scheduled, no throw', async () => {
  // fake.applyPlan resolves 'denied' → replan resolves 'denied'
});
```

Fill the commented tests with concrete assertions as described in each comment.

- [ ] **Step 2:** `npx jest __tests__/hydration` — Expected: new tests FAIL.
- [ ] **Step 3:** Implement `store.ts`, `repository.ts`, `replan.ts`, `notifications.ts` and the `index.js` registration.
- [ ] **Step 4:** `npx jest` — Expected: all PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(hydration): storage, notifications and re-planning"`

---

### Task 5: App shell — floating tab bar and Home placeholder

**Files:**
- Create: `src/navigation/RootTabs.tsx`, `src/navigation/FloatingTabBar.tsx`, `src/home/HomeScreen.tsx`
- Modify: `App.tsx` (`SafeAreaProvider` → `NavigationContainer` → `RootTabs`)
- Test: `__tests__/navigation/RootTabs.test.tsx`

**Interfaces:**
- Produces: `RootTabs` with routes `'Home'` and `'Hydration'` (Hydration screen comes from Task 6; until then a stub component in `RootTabs`). `FloatingTabBar` layout per the reference: left 46×46 white rounded-square profile button (no action), centre grey pill with one icon per route (active = orange pill), right 46×46 orange accent button (no action). `HomeScreen`: greeting title "Good morning" / "Good afternoon" / "Good evening" by hour, and a white card "Hydration" with the line "Track your water today" that navigates to the Hydration tab on press (Task 6 replaces the line with today's total).

- [ ] **Step 1: Write failing test** — render `App`; expect texts `'Hydration'` (card) present; press the tab-bar button with `testID="tab-Hydration"`; expect `testID="hydration-screen"` rendered.
- [ ] **Step 2:** `npx jest __tests__/navigation` — Expected: FAIL.
- [ ] **Step 3:** Implement with `createBottomTabNavigator` + `tabBar={props => <FloatingTabBar {...props} />}`, `headerShown: false`; icons via `react-native-svg` (home, drop, person, sparkle); all colours from `tokens`; bar respects bottom safe-area inset.
- [ ] **Step 4:** `npx jest` — Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: app shell with floating tab bar"`

---

### Task 6: Hydration screen

**Files:**
- Create: `src/hydration/useHydration.ts`, `src/hydration/components/{ProgressRing,WeekStrip,QuickAddRow,TodayList,PermissionBanner}.tsx`, `src/hydration/screens/HydrationScreen.tsx`
- Modify: `src/navigation/RootTabs.tsx` (use the real screen)
- Test: `__tests__/hydration/useHydration.test.tsx`, `__tests__/hydration/HydrationScreen.test.tsx`

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces:
  - `useHydration(opts?: { store?: KeyValueStore; now?: () => Date; notifier? }): { settings; todayKey: string; total: number; goal: number; remaining: number; logs: DrinkLog[] /* newest first */; week: (WeekDay & { pct: number | null; met: boolean })[]; nextReminderAt: Date | null; permission: 'granted'|'denied'|'undetermined'; add(ml: number): Promise<void>; remove(id: string): Promise<void>; undoLast(): Promise<void>; updateSettings(s: HydrationSettings): Promise<void> }`
  - Re-reads and calls `replan` on mount, on `AppState` → `'active'`, and when `dayKey(now())` changes (check every 60 s).
  - Screen layout exactly as the spec's "Hydration screen" section and the approved mockup: header + gear (`testID="open-settings"`), `WeekStrip` (met → charcoal filled with check; past not met → hollow ring; today → orange with drop; future → grey; % under each, "–" for future), dark hero card with `ProgressRing` (size 170, stroke 16, orange arc on `rgba(255,255,255,0.1)` track), centre `formatNumber(total)` + `of ${formatNumber(goal)} ml` (oz: oz values), subline `` `${formatAmount(remaining)} to go · ${formatDuration(minsToWakeEnd)} left today` `` (or "Goal reached 🎉" when remaining 0), pill "Next reminder HH:mm" when `nextReminderAt`; `QuickAddRow` (presets for unit, middle one orange, plus "Custom" `testID="custom-amount"`); `TodayList` (time + amount, long-press → delete confirm); Undo toast for 4 s after add; `PermissionBanner` when `remindersEnabled && permission === 'denied'` with a button calling `Linking.openSettings()`.

- [ ] **Step 1: Write failing tests**

```ts
test('rollover at midnight resets today', async () => {
  let now = new Date(2026,11,10,23,59);
  // render hook with memory store + now: () => now; add(500); expect total 500
  // now = new Date(2026,11,11,0,1); advance timers 60 s; expect total 0 and todayKey '2026-12-11'
});
test('screen shows totals and quick add updates them', async () => {
  // seed 1300 ml today, render HydrationScreen with injected store/now(14:02)/fake notifier
  // expect text '1,300', 'of 2,500 ml', '1.2 L to go · 7 h left today'
  // press '+250' preset (testID 'preset-250') → expect '1,550'
});
test('permission banner when denied', () => { /* fake getPermission 'denied' → testID 'permission-banner' present */ });
```

- [ ] **Step 2:** `npx jest __tests__/hydration` — Expected: FAIL.
- [ ] **Step 3:** Implement hook, components and screen; also change the Home card line to `` `${formatAmount(total)} of ${formatAmount(goal)} today` `` using `useHydration` (dependency injection via an optional `HydrationContext` provider so tests pass a memory store and fake notifier; the app uses defaults).
- [ ] **Step 4:** `npx jest` — Expected: PASS.
- [ ] **Step 5:** Build on simulator (`npx react-native run-ios --udid 9391DFE3-C016-4236-829F-7F6B1D9A5251 --no-packager`), open the Hydration tab via device tools, screenshot, compare with the mockup; tap +250 and confirm the ring and total update.
- [ ] **Step 6:** Commit: `git commit -m "feat(hydration): hydration screen"`

---

### Task 7: Settings sheet, custom amount and first-run setup

**Files:**
- Create: `src/hydration/screens/HydrationSettingsSheet.tsx`, `src/hydration/screens/CustomAmountSheet.tsx`, `src/hydration/screens/SetupScreen.tsx`
- Modify: `HydrationScreen.tsx` (open sheets), `App.tsx` (show `SetupScreen` while `!settings.setupDone`)
- Test: `__tests__/hydration/settings.test.tsx`

**Interfaces:**
- Consumes: `useHydration().updateSettings`, `add`.
- Produces:
  - `validateSettings(s: HydrationSettings): string | null` (exported from `HydrationSettingsSheet.tsx`) — `'Goal must be between 500 and 6,000 ml'`, `'Bedtime must be after wake-up time'`; else `null`.
  - Settings sheet (RN `Modal`, slide, bottom sheet per mockup): goal stepper (±100 ml; oz mode shows oz but stores ml), unit segment (ml/oz → also calls `ensureSetup(unit)`), waking hours (start/end steppers in 30-min steps, end max 23:30), interval chips 1 h / 1.5 h / 2 h / 3 h, reminders switch (turning on calls `requestPermission`), "Save" (disabled with message when invalid).
  - Custom amount sheet: numeric input, accepts 10–2,000 ml (or oz equivalent), "Add" calls `add`.
  - Setup screen (first run): title "Let's set your daily goal", goal stepper, waking hours, reminders switch (default on) and "Start" → `updateSettings({..., setupDone: true})`, then `requestPermission()` if reminders on, then `replan`.

- [ ] **Step 1: Write failing tests**

```ts
test('validateSettings', () => {
  expect(validateSettings({...DEFAULT_SETTINGS, goalMl: 400})).toBe('Goal must be between 500 and 6,000 ml');
  expect(validateSettings({...DEFAULT_SETTINGS, wakeStartMin: 600, wakeEndMin: 600})).toBe('Bedtime must be after wake-up time');
  expect(validateSettings(DEFAULT_SETTINGS)).toBeNull();
});
test('first run shows setup, Start saves and requests permission', async () => {
  // fresh memory store → 'Let\'s set your daily goal' visible; press 'Start'
  // expect loadSettings(store).setupDone true; fake.requestPermission called once; Hydration/Home visible
});
test('custom amount rejects 0 and 2500, accepts 330', () => { /* Add disabled for 0 and 2500; 330 → total +330 */ });
```

- [ ] **Step 2:** `npx jest __tests__/hydration/settings.test.tsx` — Expected: FAIL.
- [ ] **Step 3:** Implement the three screens and wiring. Update `__tests__/navigation/RootTabs.test.tsx` and `__tests__/App.test.tsx` to seed `setupDone: true` in their store so they still reach the tabs.
- [ ] **Step 4:** `npx jest` — Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat(hydration): settings, custom amount and first-run setup"`

---

### Task 8: Android configuration and end-to-end check

**Files:**
- Modify: `android/app/src/main/AndroidManifest.xml` (add `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />`), `android/app/src/main/res/values/strings.xml` (`app_name` → `Gainly` only if the user has approved the rename; otherwise leave)
- Test: manual on iOS simulator; Android not runnable on this machine

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1:** Add the manifest permission. Confirm no `SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM` is needed (triggers are inexact; Android reminders may drift a few minutes — note it in the final report).
- [ ] **Step 2:** `npx jest && npx eslint . && npx tsc --noEmit 2>&1 | grep "error TS" | grep -v "^ios/build"` — Expected: tests PASS, no lint errors, no TS errors outside `ios/build`.
- [ ] **Step 3:** iOS end-to-end on the simulator (device tools): fresh install → setup screen → Start → allow notifications → log 250 ml → check pending reminders text by temporarily setting interval to 1 h and waking start so a reminder fires within a minute (or add a dev-only "Send test reminder" call in a debug build and remove it afterwards) → long-press the notification → "+250 ml" → reopen app, total increased by 250.
- [ ] **Step 4:** Reach the goal → "Goal reached 🎉" notification appears once; delete a log → "Next reminder" pill returns.
- [ ] **Step 5:** Commit: `git commit -m "feat(hydration): android notification permission"`
