# Features Foundation (Stage 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Gainly into a multi-feature app: feature registry, Figtree + plain wording, new tab bar (Home · Features · Stats · Profile), new Home, Features hub, Stats shell, with Hydrate as the first live feature and Move/Burn/Fuel/Rest/Train as "soon".

**Architecture:** `src/features/` holds a registry of `FeatureDescriptor`s. Home, Features and Stats render from the registry; a feature supplies its today summary, 7-day sparkline, per-day goal check and screens. Shared chart components live in `src/components/charts/`.

**Tech Stack:** React Native 0.88, react-native-svg, React Navigation 7, MMKV, Jest.

**Spec:** `docs/superpowers/specs/2026-12-08-features-platform-design.md` (stage 1 only)

## Global Constraints
- Wording rules from the spec (calories not kcal; "N days in a row"; score "82 / 100 · You hit X of Y goals this week"; feature name + plain subtitle: Hydrate · Water, Move · Steps, Burn · Calories burned, Fuel · Food & calories, Rest · Sleep, Train · Workouts).
- Figtree, min font size 13 for body/secondary text (chart axis labels may be 11).
- Feature colours: Hydrate `#2FB57A→#1F7A52`, Move `#FFC27A→#D9682A`, Burn `#FF9C7A→#C23E27`, Fuel `#B9D46B→#557D1C`, Rest `#A7AEF5→#454CA0`, Train `#7FD3E0→#2B8597`.
- Charts animate in and honour Reduce Motion; work in light and dark.
- Existing testIDs for hydration flows keep working.

## Review Focus
- No name set → header greets without a name and the avatar shows a drop, not an empty initial.
- Week with no data at all → score shows "0 / 100" and "You hit 0 of N goals", no NaN.
- Only Hydrate live → Stats feature switcher shows All + Hydrate only; soon features not tappable anywhere.
- Opening Hydrate from Home then back → returns to Home (stack back), and Week/Month from Hydrate open Stats on Hydrate with that range.
- Dark mode: dark hero cards, chart bubbles and tab pill readable.

---

### Task 1: Figtree + wording
**Files:** `assets/fonts/Figtree-*.ttf` (400–800) + OFL, remove Urbanist, `npx react-native-asset`; `src/components/Text.tsx` FACES; `__tests__/components/Text.test.tsx`; copy changes in Hydrate UI ("cal" never shown; fine as ml/L).
- [ ] Test expects `Figtree-ExtraBold` etc.; swap; run; commit.

### Task 2: Feature registry + profile name
**Files:** Create `src/features/types.ts`, `src/features/registry.ts`, `src/features/hydrate.tsx`, `src/features/soon.ts`, `src/profile/profile.ts`; tests `__tests__/features/registry.test.ts`.
**Produces:**
- `type FeatureId = 'hydrate'|'move'|'burn'|'fuel'|'rest'|'train'`
- `interface FeatureToday { value: string; unit?: string; caption: string; progress: number | null }`
- `interface FeatureDescriptor { id; name; subtitle; colors: { from: string; to: string }; Icon; status: 'live'|'soon'; route?: string; useToday?(): FeatureToday; useSpark?(): number[]; goalMet?(store, settings, key): boolean | null }`
- `FEATURES: FeatureDescriptor[]` (order: hydrate, move, burn, fuel, rest, train), `liveFeatures()`.
- `weeklyScore(features, store, now): { score: number; hit: number; possible: number }` (days elapsed this week × live features with goalMet ≠ null).
- `loadProfile(store) / saveProfile(store, p)`: `{ name: string }` key `profile.v1`.
- [ ] Tests: names/subtitles exact; only hydrate live; weeklyScore 0/0 → score 0; 3 of 4 met → 75. Implement; commit.

### Task 3: Chart kit
**Files:** `src/components/charts/{smooth.ts,AreaChart.tsx,BarChart.tsx,RingStack.tsx,Sparkline.tsx}`; tests `__tests__/components/charts.test.tsx`.
**Produces:** `smoothPath(points: [number, number][]): string`; `AreaChart({ values, labels, color, height, width, format })` with tap-to-select bubble; `BarChart({ values, labels, from, to, height, width, activeIndex, format, onSelect? })`; `RingStack({ size, rings: { progress, from, to }[] })`; `Sparkline({ values, color, width, height })`.
- [ ] Tests: smoothPath starts `M` and has n-1 `C` segments; BarChart marks the active bar (testID `bar-i`) and shows its bubble text; RingStack clamps >1. Implement; commit.

### Task 4: Tab bar A + navigation
Tabs Home · Features · Stats · Profile; Hydrate is a stack screen `Hydrate` (HydrationScreen with back pill "Home"/"Features"); Stats params `{ feature?: FeatureId; range?; at? }`. FloatingTabBar active = mint gradient pill with icon bubble.
- [ ] Update `__tests__/navigation/RootTabs.test.tsx` (labels Home/Features/Stats/Profile; home card opens hydration-screen; Hydrate Week → Stats on Hydrate week). Implement; commit.

### Task 5: Home
Header A (avatar ring = today's average progress of live features; name or drop; bell; "You're X% through today's goals"), Today's rings card (RingStack of Move/Burn/Hydrate; soon ones show "Soon"), "Your features" pinned tiles with Sparkline, Hydrate next-glass card.
- [ ] Update `__tests__/home/HomeScreen.test.tsx`: greets by name when set; soon tiles say "Soon" and aren't pressable; hydrate tile opens Hydrate. Implement; commit.

### Task 6: Features hub + Profile name
Features tab: colour tiles with ring/percent for live, dashed "Coming soon" for others; Profile screen gets a name field (saved to profile).
- [ ] Tests: hub lists 6 features, live tile opens Hydrate, soon tiles disabled; profile name saves. Implement; commit.

### Task 7: Stats shell
Header B (score ring, verdict: ≥80 "Strong week 💪", ≥50 "Good progress", else "Let's build momentum"; "You hit X of Y goals this week"); chips All + live features; All = goals grid (feature × Mon–Sun) + headline numbers; Hydrate = existing history content restyled with BarChart/AreaChart.
- [ ] Tests: score text, chips only live, grid cells for each day, Hydrate chip shows history. Implement; commit.

### Task 8: Verify on devices
iOS sim light/dark + Android phone; fix; commit.
