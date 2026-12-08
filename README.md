<div align="center">

<img src="assets/brand/gainly-icon-1024.png" width="96" alt="Gainly app icon" />

# Gainly

**Water, steps, calories, food and sleep — in one calm, friendly app.**

Plain words, honest numbers and one place to see your whole day.<br/>
Built with React Native for iOS and Android, in light and dark mode.

<img src="docs/screenshots/banner.jpg" alt="Gainly screens: Hydrate, Home, Fuel, Rest and Stats" />

</div>

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Adding a new feature](#adding-a-new-feature)
- [Testing](#testing)
- [Privacy](#privacy)
- [Roadmap](#roadmap)

## Features

| | Feature | What it does |
|---|---|---|
| 💧 | **Hydrate** · Water | Log drinks in one tap, see a filling bottle, get smart reminders spread across your waking hours, and browse your history by day, week or month. |
| 👟 | **Move** · Steps | Steps from Apple Health / Health Connect with a goal gauge, distance, active minutes, floors, an hour-by-hour chart and a 7-day view. |
| 🔥 | **Burn** · Calories burned | Splits your day into calories burned *just by living* and *from moving*, with your most active hour highlighted. |
| 🍽️ | **Fuel** · Food & calories | A personal calorie and protein target, food search (Open Food Facts plus an offline list), barcode scanning, meals, favourites and Undo. *Calories left = target − eaten + calories from moving.* |
| 🌙 | **Rest** · Sleep | Last night's sleep from your health data or logged by hand, sleep stages, a "How did you sleep?" rating, a sleep goal and a bedtime reminder. |
| 🏋️ | **Train** · Workouts | *Coming soon.* |

**Across the app**

- **Home**: today's rings for Move, Burn and Hydrate, a "you're X% through today's goals" line, and a live tile with a 7-day sparkline for every feature.
- **Stats**: a weekly score out of 100, a goals-reached grid, "Calories in vs out", and charts for each feature by week or month.
- **Light and dark mode**, following your phone's setting. Rest always uses its own night theme.
- **Animated splash**: the logo draws itself, sparks burst out in each feature's colour, then it zooms into the app.
- **Plain language** throughout, for example "Dream sleep (REM)", "From moving" and "Just by living".

## Screenshots

### Home and Features

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/splash.jpg" width="220" /><br/><sub>Splash</sub></td>
    <td align="center"><img src="docs/screenshots/home-light.jpg" width="220" /><br/><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/home-dark.jpg" width="220" /><br/><sub>Home · dark</sub></td>
    <td align="center"><img src="docs/screenshots/features-light.jpg" width="220" /><br/><sub>Features hub</sub></td>
  </tr>
</table>

### Hydrate, Move and Burn

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/hydrate-light.jpg" width="220" /><br/><sub>Hydrate</sub></td>
    <td align="center"><img src="docs/screenshots/move-light.jpg" width="220" /><br/><sub>Move</sub></td>
    <td align="center"><img src="docs/screenshots/burn-light.jpg" width="220" /><br/><sub>Burn</sub></td>
    <td align="center"><img src="docs/screenshots/burn-dark.jpg" width="220" /><br/><sub>Burn · dark</sub></td>
  </tr>
</table>

### Fuel and Rest

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/fuel-light.jpg" width="220" /><br/><sub>Fuel</sub></td>
    <td align="center"><img src="docs/screenshots/fuel-dark.jpg" width="220" /><br/><sub>Fuel · dark</sub></td>
    <td align="center"><img src="docs/screenshots/rest.jpg" width="220" /><br/><sub>Rest</sub></td>
    <td align="center"><img src="docs/screenshots/stats-rest-light.jpg" width="220" /><br/><sub>Sleep stats</sub></td>
  </tr>
</table>

### Stats

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/stats-light.jpg" width="220" /><br/><sub>Weekly score</sub></td>
    <td align="center"><img src="docs/screenshots/stats-dark.jpg" width="220" /><br/><sub>Weekly score · dark</sub></td>
    <td align="center"><img src="docs/screenshots/stats-move-light.jpg" width="220" /><br/><sub>Steps stats</sub></td>
    <td align="center"><img src="docs/screenshots/stats-fuel-light.jpg" width="220" /><br/><sub>Food stats</sub></td>
  </tr>
</table>

<details>
<summary>More dark mode</summary>
<br/>
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/hydrate-dark.jpg" width="220" /><br/><sub>Hydrate · dark</sub></td>
    <td align="center"><img src="docs/screenshots/move-dark.jpg" width="220" /><br/><sub>Move · dark</sub></td>
    <td align="center"><img src="docs/screenshots/features-dark.jpg" width="220" /><br/><sub>Features · dark</sub></td>
    <td align="center"><img src="docs/screenshots/profile-light.jpg" width="220" /><br/><sub>Profile</sub></td>
  </tr>
</table>
</details>

## How it works

### Health data

Gainly **reads** activity and sleep from the phone's health store and never writes to it.

| | iOS | Android |
|---|---|---|
| Store | Apple Health (HealthKit) | Health Connect |
| Native module | `ios/gainly/GainlyHealth.swift` | `android/.../health/GainlyHealthModule.kt` |
| Data | steps, active and resting energy, distance, floors, exercise minutes, sleep stages | the same |

The `GainlyHealth` module exposes `availability`, `requestAccess`, `getDay(key)` and `getSleep(key)`. Each day comes back as one `HealthDay` (24 hourly buckets of steps and active calories, plus daily totals). Days are cached in MMKV, so screens open instantly and refresh in the background when the app returns to the foreground.

### Fuel targets

- **Daily calories**: Mifflin-St Jeor BMR × activity level, then −500 to lose weight, ±0 to stay the same, or +300 to build muscle. You can type your own target instead.
- **Protein**: 1.8 / 1.4 / 2.0 g per kg for lose / maintain / build. Fat is 25 % of calories; carbs make up the rest.
- **On target**: a day counts when you ate within 10 % of your budget.
- **Food search**: [Open Food Facts](https://world.openfoodfacts.org), queried with a generic User-Agent and no personal data, plus a built-in list of everyday foods that works offline.
- **Barcode scanning**: VisionKit `DataScannerViewController` on iOS and the Google code scanner on Android, which needs no camera permission.

### Sleep

- A night belongs to **the morning it ends on**: the window runs from 6 pm the evening before to 2 pm that day.
- A night you log by hand wins over health data. Ratings are kept per night.
- The bedtime reminder is a daily notification and is **off by default**.

### Hydration reminders

Reminders are planned across your waking hours at the interval you choose. They are re-planned after every drink, skip times that have passed, and stop once you reach your goal. Tapping one opens Hydrate.

## Tech stack

- **React Native 0.88** (new architecture / Fabric) and **TypeScript**
- **React Navigation 7**: a native stack plus a custom floating tab bar
- **react-native-svg** for every chart and ring, using small in-house chart components (area, bar, donut, gauge, ring stack, sparkline)
- **react-native-mmkv** for fast local storage
- **@notifee/react-native** for water and bedtime reminders
- **Figtree** font (SIL Open Font License), bundled in `assets/fonts`
- In-house native modules in **Swift** and **Kotlin** for health data and barcode scanning
- **Jest** + **react-test-renderer** for tests

## Getting started

### Requirements

- **Node** ≥ 22.11
- **Xcode** (iOS 15.1+ target). iOS dependencies come through Swift Package Manager, so there is no `pod install` step.
- **Android Studio** with an SDK, and **JDK 17+**. Health Connect needs Android 8.0 (API 26) or newer.

Before you start, complete React Native's [environment setup](https://reactnative.dev/docs/set-up-your-environment). On macOS with Android, your shell needs something like:

```sh
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export JAVA_HOME="/path/to/your/jdk17+"
```

### Install and run

```sh
npm install          # also applies the patches in /patches
npm start            # Metro dev server

# in a second terminal
npm run ios          # iPhone simulator
npm run android      # emulator or a USB-connected phone
```

**Real Android phone over USB:** enable USB debugging, check that `adb devices` lists the phone, then run `npm run android`. If the app can't reach Metro, run `adb reverse tcp:8081 tcp:8081`.

**Real iPhone:** open `ios/gainly.xcodeproj` in Xcode, choose your team under *Signing & Capabilities* (the HealthKit capability is already set up), and run.

### Release build for Android

```sh
cd android && ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```

> The release build is signed with the debug keystore by default. Set up your own keystore before publishing to the Play Store.

### Seeing your own data

- **iOS Simulator:** open the Health app on the simulator and add steps, energy or sleep samples, then tap **Connect Apple Health** in Gainly.
- **Android:** install Health Connect, which is built into Android 14+, and grant Gainly read access when asked.

## Project structure

```
src/
├── features/      # Feature registry: one descriptor per feature (name, colours, icon, today, sparkline, goal)
├── home/          # Home screen: header, today's rings, feature tiles
├── hydration/     # Hydrate: storage, reminder planner, notifications, screens
├── move/          # Move (steps) screen
├── burn/          # Burn (calories burned) screen
├── fuel/          # Fuel: targets, food log, Open Food Facts, scanner, sheets
├── rest/          # Rest: sleep model, stages, bedtime reminder, screens
├── stats/         # Weekly score, goals grid, per-feature stats
├── health/        # Health provider, cache, hooks, connect card
├── profile/       # Name and body details
├── navigation/    # Root stack, tabs, floating tab bar
├── components/    # Shared UI: text, glass cards, sheets, charts/, icons, splash
└── theme/         # Light and dark palettes, tokens, makeStyles()

ios/gainly/        # GainlyHealth + GainlyScanner (Swift), entitlements
android/app/src/main/java/com/gainly/health/   # Kotlin health + scanner modules
__tests__/         # Jest tests
docs/superpowers/  # Design specs, mockups and implementation plans
```

### Theming

Every colour comes from `src/theme/theme.ts`. Screens use `useColors()` or build their styles with `makeStyles(c => ({ ... }))`, which caches one StyleSheet per colour scheme. The theme follows the phone's light or dark setting. A subtree can be forced into one scheme with `<ThemeProvider scheme="dark">`, which is how Rest stays in its night theme.

## Adding a new feature

Gainly is built so that new features slot in without touching Home or the Features hub:

1. Create `src/features/<name>.ts` that exports a `FeatureDescriptor`: `id`, `name`, `subtitle`, gradient `colors`, `Icon`, `route`, and the hooks `useToday()`, `useSpark()` and `goalMet()`.
2. Add it to `src/features/registry.ts`.
3. Register its screen route in `src/navigation/RootStack.tsx`.

Home tiles, the Features hub, the goals grid and the weekly score all pick it up automatically.

## Testing

```sh
npm test             # Jest: 183 tests
npx tsc --noEmit     # type check
npm run lint         # ESLint
```

Tests render real screens with `test/hydrationHelpers.renderWith()`. It wraps them in the app providers with an in-memory store and a fake health source, so no device or native module is needed.

## Privacy

- All your data stays **on your device** (MMKV). There is no account, no server and no analytics.
- Health data is **read-only**.
- The only network calls are food searches and barcode lookups to Open Food Facts, which carry the search text or barcode only.

## Roadmap

- [ ] **Train**: workouts and exercise logging
- [ ] Saved "My meals" combos in Fuel
- [ ] Pin and reorder features on Home
- [ ] Day and Year ranges in Stats
- [ ] Imperial units (lb / ft) for body details

---

<div align="center">
<sub>Typeface: <a href="https://github.com/erikdkennedy/figtree">Figtree</a> (OFL) · Food data: <a href="https://world.openfoodfacts.org">Open Food Facts</a> (ODbL)</sub>
</div>
