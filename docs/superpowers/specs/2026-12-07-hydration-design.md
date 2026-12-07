# Hydration — Design

Date: 2026-12-07 · Status: approved 2026-12-07

## Intent

Gainly is an all-round fitness app (water, steps, exercise, …). Hydration is the first real feature.
Users set a daily water goal, log what they drink, and get reminders through the day that tell them
how much water is left and how much of their day is left — so they hit the goal without thinking about it.

Because it is the first feature, it also lays the app's foundations: navigation shell, theme, local
storage and notifications. Later features (steps, workouts) plug into the same shell.

## Goals

- User sets a daily goal (ml or oz) and their waking hours.
- One-tap logging of common amounts, plus a custom amount; mistakes can be undone/deleted.
- Clear progress: amount drunk vs goal, % ring, remaining amount, today's log, last 7 days.
- Smart local reminders whose text is accurate at the time it fires, e.g.
  "1.2 L to go · 5 h left today", with a **+250 ml** action that logs without opening the app.
- Works fully offline, no account.

## Non-goals (for this feature)

- Accounts, cloud sync, backend, server push.
- Apple Health / Google Fit integration.
- AI coach, community, workouts — the reference screens show these, but they are separate features.
- Dark-mode polish (theme tokens must make it possible later; light mode ships first).
- Drink types other than water (coffee, tea hydration factors).

## Anti-goals (would make this a failure even if it works)

- Reminders that feel like spam: firing at night, after the goal is met, or right after the user just drank.
- Reminder text that is wrong ("2 L to go" when they've nearly finished).
- Losing logged data on app restart or update.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | On-device scheduled notifications with a "+250 ml" action button; the app re-plans the remaining schedule after every log. Notifee + MMKV + React Navigation. | Most useful; three native libraries to integrate into an SPM-linked iOS project. |
| B | Same scheduling, but tapping a reminder only opens the app. | Simpler; adds friction at the exact moment the user is asked to act. |
| C | Server push (Firebase). | Needs backend and accounts for no gain on a single device. Dropped. |

The user picked A.

## Decisions

### Reminder behaviour (defaults chosen during design at the user's request; approved together with approach A)

- Reminders only inside waking hours (default 08:00–22:00, user-editable).
- Default interval: every 2 hours (user-selectable: 1, 1.5, 2, 3 h).
- Remaining water is shown against remaining waking time. Copy examples:
  - "1.2 L to go · 5 h left today"
  - "Halfway there! 1 L left · 6 h to go"
  - Final reminder of the day if behind: "Last call — 400 ml to hit today's goal"
- When the user logs water (in-app or via the notification action), all pending reminders for today are
  cancelled and re-scheduled: the next one is pushed to `now + interval`, and every remaining one's
  text is recomputed with the new remaining amount.
- Goal reached → cancel the rest of today's reminders and show one "Goal reached 🎉" notification.
- Notification action **+250 ml** logs 250 ml in the background (no app launch) and re-plans.
  Tapping the notification body opens the Hydration tab.
- Days ahead: the app keeps reminders scheduled for today plus the next 2 days (next days assume 0 ml
  drunk), re-planned whenever the app opens or a log happens, so reminders still arrive if the user
  doesn't open the app for a while. Stays well under iOS's 64 pending-notification limit.
- Reminders toggle on/off in settings. Permission is requested the first time the user turns them on
  (onboarding turns them on by default and asks then). If denied, the screen shows a small banner
  linking to system settings.

### Defaults

- Daily goal default 2,500 ml; range 500–6,000 ml; step 100 ml (oz shown converted, 1 oz = 29.5735 ml;
  stored internally always in ml).
- Quick-add buttons: 150, 250, 500 ml, plus "Custom".
- A "day" runs midnight to midnight, device local time. Waking hours may not cross midnight
  (end must be later than start, latest 23:59) (design default) — keeps day totals and reminders
  consistent; late-sleeper support can come later.
- Each day stores the goal that applied that day (a snapshot); changing the goal only affects today
  onward, so past days' ✓ and % never change. (design default).
- In oz mode the quick-add presets become round oz amounts (5 / 8 / 16 oz) and the notification action
  becomes "+8 oz"; the notification category is re-registered when the unit changes. (design default).

### Screens & navigation

- App shell: custom floating bottom tab bar modelled on the reference (left round profile button,
  centre pill with tab icons, right accent action button). For now the tabs are **Home** and
  **Hydration**; Home is a simple placeholder card that links to Hydration. Profile and the accent
  button are visual placeholders (non-functional) to be filled by later features.
- **Hydration screen** (top to bottom):
  1. Header: "Hydration" title, settings (gear) round button on the right.
  2. Week strip like the reference — the current calendar week, Mon–Sun (future days shown as empty
     grey circles, as in the reference): 7 day circles, filled check for days the goal was met,
     accent ring + drop icon for today, label with % under each.
  3. Hero card (dark charcoal card, the reference's "AI coach" card style): large progress ring
     (orange arc on charcoal track), centre "1,300 / 2,500 ml", subline "1.2 L to go · 5 h left today",
     next reminder time pill ("Next reminder 14:00").
  4. Quick-add row: pill buttons 150 / 250 / 500 / Custom. Short haptic + ring animation on add.
  5. "Today" list card: each entry time + amount; swipe or long-press to delete; "Undo" toast after add.
- **First-run setup** (shown once): goal, waking hours, reminders on/off → requests permission.
- **Settings sheet** (from gear): goal, unit (ml/oz), waking hours, reminder interval, reminders toggle.

### Look

- Reference image (supplied by the user): `assets/2026-12-07-ui-reference.png` (next to this doc).
  Match its *style* (layout language, shapes, spacing), not its content — it shows Home, Community and
  Workouts screens, not hydration. Follow the reference: light grey app background, white rounded cards (radius ~24),
  big bold headings, pill chips and buttons, round icon buttons, floating bottom bar, generous spacing.
- Colours come from the Midnight Volt logo: charcoal `#18181B`/`#27272A` for dark cards and text,
  orange `#F97316` as the single accent (active tab, ring arc, primary buttons), neutral greys
  (`#F4F4F5` background, `#E4E4E7` borders/tracks), white cards.
- All colours, radii, spacing and type sizes live in one theme module so later features reuse them.

### Tech

- React Native 0.88 / TypeScript (existing project).
- `@notifee/react-native` for local notifications, actions and background events.
  Risk: last published Dec 2024; must be verified to build and run under RN 0.88 (new architecture)
  and the project's SPM-based iOS linking. **Fallback if it can't be made to work:** `expo-notifications`
  (via `install-expo-modules`), keeping the same scheduling logic behind our own interface.
- `react-native-mmkv` (with `react-native-nitro-modules`) for persistence.
- `@react-navigation/native` + `@react-navigation/bottom-tabs` + `react-native-screens`, custom tab bar.
- `react-native-svg` for the progress ring and icons.
- Scheduling logic (what reminders to schedule, with what text) is a pure function of
  (settings, today's logs, now) so it can be unit-tested without notifications.

## Constraints

- iOS native linking stays on the project's existing SPM setup (`ios/ReactNativeSPM`). The plan must
  start by proving every native library (Notifee, MMKV + Nitro, react-native-screens, react-native-svg)
  builds and runs on the simulator before feature work. If one won't link, first swap to an alternative
  library; switching the project to CocoaPods is a last resort to raise with the user. (design default).
- iOS is verified on the iPhone 17 simulator. Android has no SDK on this machine: Android code is
  written and configured (channel, permissions incl. `POST_NOTIFICATIONS`, exact-alarm handling)
  but not run here.
- Notification text is fixed when scheduled — hence the re-plan-on-every-log design.
- No hard-coded colours outside the theme module.

## Left to the builder

- Folder structure, state management approach (plain hooks + MMKV is fine), component breakdown.
- Exact animations and haptics.
- Icon set (simple SVG icons are fine).
- How the custom-amount input looks (sheet with numeric input is fine).
- Test strategy beyond: the scheduling function and daily-total/remaining calculations must have unit tests.
