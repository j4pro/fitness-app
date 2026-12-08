# Sage Glass Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle Gainly to the combined Sage Glass + Midnight Dashboard design, in light and dark (following the phone).

**Architecture:** A theme context provides the active palette; components build styles with `makeStyles(c => ({...}))` hooks memoised per scheme. Navigation gains a Stats tab. Home and Water screens get new layouts; everything else is re-themed.

**Tech Stack:** React Native 0.88, TypeScript, react-native-svg, React Navigation 7, Jest + react-test-renderer.

**Spec:** `docs/superpowers/specs/2026-12-08-sage-glass-redesign-design.md`

## Global Constraints
- Both palettes have identical keys; no component reads colours outside the theme.
- No pure `#FFFFFF`/`#000000` in palettes; text contrast ≥ 7 (body) / ≥ 4.5 (muted) on bg and card, ≥ 3 for buttons, in both schemes.
- Android: glass stays opaque and uses `boxShadow` (outline-only) — never `elevation` on light surfaces.
- Reduced motion still honoured. Splash stays brand-dark in both schemes.
- Existing testIDs keep working (`open-settings`, `open-history`, `tab-*`, `confirm-*`, `week-<key>`, `home-hydration-card`).

## Review Focus
- Switching the phone's appearance while the app is open → every screen recolours live (styles memoised per scheme, not per module).
- Dark mode sheets/toasts/Modal backgrounds → no light flashes (BottomSheet uses theme bg).
- Today on the week chart with 0 ml → bar shows a minimum stub, not zero height; future days muted and not pressable.
- Stats tab opened from Week/Month segments → History opens in that mode.
- Large amounts (> goal) → ring/bars clamp at 100%.

---

### Task 1: Theme infrastructure + palettes
**Files:** Create `src/theme/theme.ts`; modify `src/theme/tokens.ts` (drop `color`, radius → `{ sm: 8, md: 12, button: 14, tile: 18, card: 24, xl: 26, pill: 999 }`); rewrite `__tests__/theme/tokens.test.ts` → runs for both palettes; `App.tsx` wraps in `ThemeProvider`, status bar follows scheme.

**Interfaces — Produces:**
- `type Palette` (keys: existing colour keys + `bgTop, bgBottom, nav, navIcon, navOn, navOnText, amber, coral, coralTop, coralBottom, glassSolid`)
- `palettes: { light: Palette; dark: Palette }`
- `ThemeProvider({ children, scheme? })`, `useColors(): Palette`, `useScheme(): 'light'|'dark'`
- `makeStyles<T>(fn: (c: Palette) => T): () => T` (StyleSheet.create, cached per scheme)

- [ ] Tests: palettes share keys; contrast assertions above for both; `makeStyles` returns the dark object under `ThemeProvider scheme="dark"` and the same reference on re-render.
- [ ] Implement, run, commit.

### Task 2: Urbanist font
**Files:** `assets/fonts/Urbanist-{Regular,Medium,SemiBold,Bold,ExtraBold}.ttf` + `OFL-Urbanist.txt`; remove Plus Jakarta files; `npx react-native-asset`; `src/components/Text.tsx` FACES → `Urbanist-*`; update `__tests__/components/Text.test.tsx`.
- [ ] Update test expectations (`fontFamilyFor('800') === 'Urbanist-ExtraBold'`), implement, run, commit.

### Task 3: Re-theme every component
Convert each file using `tokens.color` to `makeStyles` + `useColors()`: components (Glass, ScreenBackground, BottomSheet, UndoToast, BackHeader, Stepper, SplashIntro, SvgFill users), hydration components and screens, Profile. ScreenBackground = vertical `bgTop→bgBottom` gradient + glow. Glass uses `glass`/`glassBorder` (`glassSolid` on Android), radius.card.
- [ ] `npx tsc --noEmit` clean (it catches every leftover static colour), full jest green, commit.

### Task 4: Floating capsule tab bar + Stats tab
**Files:** `src/navigation/FloatingTabBar.tsx`, `RootTabs.tsx` (add `Stats` → `HistoryScreen` without back; param `{ mode?: 'week'|'month' }`), `HistoryScreen` (optional `onBack`, `initialMode`), `__tests__/navigation/RootTabs.test.tsx`.
- [ ] Test: 4 tabs `tab-Home|Hydration|Stats|Profile`; pressing Stats shows history; active tab shows its label, inactive don't. Implement (pill grows with spring), run, commit.

### Task 5: Home dashboard
**Files:** `src/home/HomeScreen.tsx`, `src/components/Ring.tsx` (`Ring({ size, stroke, progress, color, track, children? })`), `src/components/icons.tsx` (+Steps, Flame), test `__tests__/home/HomeScreen.test.tsx`.
- [ ] Tests: water tile shows today's amount; steps/kcal tiles show "Soon"; feature card text `"{to go} to go"` and press navigates to Hydration (`home-hydration-card`). Implement, run, commit.

### Task 6: Water screen
**Files:** `HydrationScreen.tsx`, new `src/hydration/components/WeekBars.tsx` (replaces WeekStrip on this screen; keeps `open-history` + `week-<key>` testIDs), `Segment.tsx` (`Segment({ options, value, onChange })`), QuickAddRow (selected = gradient), WaterBottle (light/dark stroke from palette).
- [ ] Tests: segment Yesterday → `onOpenDay(yesterdayKey)`; Week/Month → `onOpenHistory(mode)`; bars: met→accent, today→amber, future disabled, 0 ml today has min height. Implement, run, commit.

### Task 7: Verify on devices
- [ ] iOS simulator light + dark (`xcrun simctl ui booted appearance dark` is fine for appearance), Android phone light + dark; screenshot Home, Water, Stats, Day, sheets, setup. Fix issues; commit.
