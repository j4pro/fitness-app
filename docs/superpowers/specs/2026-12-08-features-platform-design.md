# Gainly features platform: Move, Burn, Fuel, Rest

Mockups: `docs/superpowers/specs/assets/2026-12-08-features-hifi.html` (all screens)
and `.../2026-12-08-detail-picks.html` (tab bar A, home header A, stats header B).

## Why
Gainly is a fitness app; today it only tracks water. The user wants steps,
calories burned, calories eaten (a diet feature) and sleep, a Home and Stats
that show them all, and an app structure where more features (workouts next)
drop in without redesigning. It must look modern and premium (beautiful charts,
depth, motion) and be understandable by a layperson.

## Goals
- Four new features: **Move** (steps), **Burn** (calories burned), **Fuel**
  (food & calories eaten), **Rest** (sleep). Existing water becomes **Hydrate**.
  **Train** (workouts) is shown as "coming soon".
- A feature framework so a new feature is one module: its tile, its screen,
  its Stats section, its daily goal.
- New Home, a Features hub tab, and a Stats screen that covers every feature.
- Plain language throughout; Figtree font.

## Non-goals
- Workouts/exercises (Train) themselves.
- Accounts, cloud sync, social features.
- Writing data back to Apple Health / Health Connect (read only).
- Micronutrients (vitamins etc.) — only calories, protein, carbs, fat.

## Anti-goals (would make it a failure even if it works)
- Jargon a layperson can't follow (kcal, macros, surplus, REM without explanation).
- Plain, "basic" UI — flat bars and static rings without depth or motion.
- Calories counted twice (resting calories added on top of a target that already includes them).
- Logging food taking longer than a few taps for repeat meals.

## Constraints
- React Native 0.88, iOS native deps linked through **SPM** (no CocoaPods);
  Android Health Connect requires Android 9+ with the Health Connect app.
- Health data permission can be denied; every feature must degrade gracefully.
- Food search needs the internet; everything else works offline.
- Existing theme system (light/dark palettes, `makeStyles`) and tests stay.

## Approaches considered
1. **Feature registry + modules (chosen).** Each feature exports a descriptor
   (id, names, colours, icon, `useToday()` summary, Home tile, detail screen,
   Stats section, goal check). Home, Features hub and Stats render whatever is
   registered. New features = new folder + one registry line.
2. Hard-code each feature into Home/Stats. Fastest now, but every new feature
   touches every screen — fails the "room for more" goal.
3. Generic config-driven screens (JSON describing charts). Most flexible, but
   the features differ too much (meals, sleep stages); bespoke screens look better.

## Design decisions

### Naming and wording (user decided)
Feature names with a plain subtitle everywhere they appear:
Hydrate · Water, Move · Steps, Burn · Calories burned, Fuel · Food & calories,
Rest · Sleep, Train · Workouts. Wording rules: "calories" (not kcal; "cal" only
inside charts), Protein/Carbs/Fat, "Calories in vs out", "Just by living" /
"From moving", Deep / Light / Dream sleep (REM), "Bedtime reminder",
"N days in a row", "82 / 100 · You hit 23 of 28 goals this week",
"Goal: build muscle", "Just add calories". Each chart has a one-line hint.

### Look (user decided)
Sage Glass base; dark hero cards with soft colour glows; feature colours —
Hydrate green, Move amber, Burn coral, Fuel olive, Rest indigo (night theme on
its screen), Train teal. Smooth curved area charts with gradient fill, glow and
a tap-to-inspect value bubble; gradient bars with the active one highlighted;
glowing concentric rings; tick gauge (Move); arc (Rest). Everything animates in;
respects Reduce Motion. **Figtree** replaces Urbanist; minimum 13 px text.
Tab bar **A** (glowing mint pill with icon bubble), Home header **A**
(avatar wearing today's progress ring, bell, one motivating line), Stats header
**B** (weekly score ring + verdict + trend).

### Navigation
Tabs: **Home · Features · Stats · Profile** (Water tab removed — Hydrate opens
from Home or Features). Feature screens push on the root stack with the back
pill naming where you came from.

### Home
Header A → "Today's rings" dark card (Move, Burn, Hydrate rings + values) →
"Your features" grid of pinned feature tiles (value, plain label, sparkline of
the last 7 days) → contextual "next" card (e.g. next glass, log dinner).
Pin/unpin and order are set in Features (long-press to reorder).

### Features hub
Every registered feature as a live colour tile (progress ring, value, pin).
Coming-soon features are dashed placeholders.

### Stats
Header B (weekly score) → feature switcher (All + each feature) →
Day / Week / Month / Year. "All": calories in vs out curves, goals-hit grid
(feature × day), headline numbers with trend vs last period. Each feature
supplies its own Stats section (existing water history becomes Hydrate's).
**Weekly score** = goals hit ÷ goals possible across enabled features × 100.

### Profile & setup
One profile (name, sex, birth year, height, weight, activity level, goal:
lose / maintain / build muscle), asked once when first opening Fuel or from
Profile; name also feeds the Home header. Units follow the existing ml/oz
setting (kg/lb, cm/ft added).

### Move (steps)
Read steps, distance, floors, active minutes from Apple Health (HealthKit) /
Health Connect. Daily goal (default 8,000). Screen: tick gauge, distance /
active / floors tiles, hourly area chart, week bars, "N days in a row".

### Burn (calories burned)
Read active and resting energy. Daily goal for **active** calories
(default 500). Screen: dark hero with total + "Just by living" vs
"From moving" split bar, hourly active bars, sources list (walking, other,
Train later).

### Fuel (food & calories)
- **Target**: Mifflin-St Jeor BMR × activity factor (1.2 / 1.375 / 1.55 /
  1.725), then goal adjustment: lose −500, maintain 0, build muscle +300.
  Protein g/kg: lose 1.8, maintain 1.4, build muscle 2.0; fat 25 % of calories;
  carbs the rest. User can override any number.
- **Calories left = target − eaten + active burned** (resting is already in
  the target; never added again).
- Meals: Breakfast, Lunch, Dinner, Snacks. Logging: search
  (**Open Food Facts**, generic app User-Agent, no personal data sent),
  barcode scan, Recent, Favourites, My meals (saved combinations), "Just add
  calories". Portion picker per food (grams or serving).
- Screen: dark hero with calories-left donut split by protein/carbs/fat +
  three progress bars; illustrated meal cards; Add food sheet as mocked.

### Rest (sleep)
Read sleep sessions and stages when available; otherwise log bedtime and wake
time by hand. Sleep goal (default 8 h), bedtime reminder (notification), and a
4-face "How did you sleep?" rating. Screen in night theme: arc from bedtime to
wake, stages timeline, week bars.

### Health data
A `HealthSource` interface (steps, energy, sleep queries + permission state),
with iOS and Android implementations and an in-memory fake for tests. Data is
read on screen focus and app foreground and cached per day in MMKV so Stats
and sparklines work offline. Denied/unavailable → friendly card explaining how
to enable, Move/Burn show "—", Rest falls back to manual logging.

## Build order (each stage ships working on its own)
1. **Foundation**: feature registry, profile, Figtree + wording, new tab bar,
   Home, Features hub, Stats shell (Hydrate moved into the framework).
2. **Move + Burn**: HealthSource (iOS + Android), both feature screens, Stats sections.
3. **Fuel**: profile setup, targets, food log, Open Food Facts search, barcode.
4. **Rest**: sleep read + manual logging, rating, bedtime reminder.

## Left to the builder
Exact chart component API, animation timings, icon artwork, caching keys,
whether HealthKit/Health Connect are reached via small in-house native modules
or SPM-scaffolded community packages (prefer whichever builds cleanly under SPM),
barcode scanner library choice, and default copy for hints within the wording rules.
