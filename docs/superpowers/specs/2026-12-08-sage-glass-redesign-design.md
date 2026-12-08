# Sage Glass redesign (light + dark)

## Why
The app looked "ordinary". The user shared fitness-app references (soft rounded
cards, colour blocks, floating pill tab bar, dashboard tiles with rings/bars,
avatar header, bold geometric type) and chose a combination of two mockups:
**1 · Sage Glass** (misty sage gradient, frosted glass, Urbanist) and
**3 · Midnight Dashboard** (rings, gradient feature card, week bar chart,
segmented day/week/month switch). Mockup: `docs/superpowers/specs/assets/2026-12-08-combo.html`.

## Decisions (user)
- The combined design, in **light and dark**, following the phone setting.
- Approved: 4th tab "Stats" (opens History), rounder cards than before.

## Approach
Considered: (a) iOS-only dynamic colours (`PlatformColor`) — no Android;
(b) re-mount the app on scheme change with module-level styles — fragile;
(c) **theme context + `makeStyles` hooks** — chosen: each component builds its
StyleSheet from the active palette (memoised per scheme), works on both
platforms and switches live.

## Design
- **Theme:** `src/theme/theme.ts` — `palettes.light` / `palettes.dark` with the
  same keys; `ThemeProvider` (follows `useColorScheme`), `useColors()`,
  `makeStyles()`. `tokens` keeps spacing, radius, fonts, shadows.
  Contrast tests run for both palettes.
- **Type:** Urbanist (OFL) replaces Plus Jakarta Sans, same weight mapping.
- **Background:** misty sage vertical gradient + glow (light); deep green-black
  gradient + green glow (dark). Glass cards: white 50% / white 6%, radius 24
  (Android keeps opaque pre-blended glass + outline shadows).
- **Tab bar:** floating dark capsule; inactive tabs are icons, the active tab
  is a labelled pill (white in light, mint in dark). Tabs: Home, Water, Stats, Me.
- **Home:** greeting + "Here's your health snapshot for today"; three ring
  tiles (water real; steps/kcal shown as "Soon" — not built); green gradient
  Hydration feature card (to-go, % · hours left, progress bar, 3D drop) opening
  the Water tab; coral "Coming soon · Workouts & steps" card.
- **Water:** title + settings; segmented Yesterday/Today/Week/Month
  (Yesterday → that day, Week/Month → Stats in that mode); glass hero with the
  living bottle, amount, to-go, next-reminder chip and a % ring; quick-add
  glass tiles (250 highlighted with the green gradient); "This week" bar card
  (met = green, today = amber, others muted; bars open the day); Today list.
- **Everything else** (History, Day, sheets, toast, setup, banner) re-themed
  with the same tokens. Splash stays brand-dark in both modes. Status bar
  icons follow the scheme.

## Builder's calls
Exact dark values, icon choices, and motion details follow existing patterns.
No avatar/name yet (no profile data); the header shows the greeting.
