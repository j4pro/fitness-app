import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeInUp } from '../components/Animated';
import { BackPill } from '../components/BackPill';
import { RingStack } from '../components/charts/RingStack';
import { Glass } from '../components/Glass';
import { ScreenBackground } from '../components/ScreenBackground';
import { Text } from '../components/Text';
import { featureById, liveFeatures, weeklyScore } from '../features/registry';
import { ActivityStats, burnStats, moveStats } from './ActivityStats';
import { FuelStats } from './FuelStats';
import { RestStats } from './RestStats';
import { InOutCard } from './InOutCard';
import type { FeatureDescriptor, FeatureId } from '../features/types';
import { addDays, weekDays } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { HistoryScreen, type Range } from '../hydration/screens/HistoryScreen';
import { useHydration } from '../hydration/useHydration';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { makeStyles, useColors } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { radius, space } = tokens;

type Selected = 'all' | FeatureId;

interface Props {
  feature?: Selected;
  initialRange?: Range;
  /** Changes on every request so the same choice re-applies. */
  rangeRequestAt?: number;
  tabBack?: { label: string; onPress(): void };
  onOpenDay(key: string): void;
}

export function verdict(score: number): string {
  if (score >= 80) {
    return 'Strong week 💪';
  }
  return score >= 50 ? 'Good progress' : "Let's build momentum";
}

/** Score ring, verdict, trend and the feature switcher. */
function StatsHeader({
  selected,
  onSelect,
  tabBack,
}: {
  selected: Selected;
  onSelect(s: Selected): void;
  tabBack?: Props['tabBack'];
}) {
  const styles = useStyles();
  const color = useColors();
  const { store, now } = useHydrationDeps();
  useHydration(); // refresh when drinks change
  const live = liveFeatures();
  const week = weeklyScore(live, store, now());
  const monday = addDays(now(), -((now().getDay() + 6) % 7));
  const last = weeklyScore(live, store, addDays(monday, -1));
  const diff = week.score - last.score;
  const chips: { id: Selected; label: string; dot?: string }[] = [
    { id: 'all', label: 'All' },
    ...live.map(f => ({ id: f.id, label: f.name, dot: f.colors.to })),
  ];

  return (
    <View style={styles.header}>
      {tabBack ? (
        <BackPill
          testID="stats-back"
          label={tabBack.label}
          onPress={tabBack.onPress}
        />
      ) : null}
      <FadeInUp delay={0}>
        <View style={styles.scoreRow}>
          <RingStack
            size={86}
            stroke={9}
            gap={0}
            track={color.track}
            rings={[
              {
                progress: week.score / 100,
                from: color.tabFrom,
                to: color.tabTo,
              },
            ]}
          >
            <Text style={styles.score}>{String(week.score)}</Text>
            <Text style={styles.scoreOf}>out of 100</Text>
          </RingStack>
          <View style={styles.scoreText}>
            <Text style={styles.kicker}>Stats · this week</Text>
            <Text style={styles.verdict}>{verdict(week.score)}</Text>
            <Text style={styles.hitLine}>
              {`You hit ${week.hit} of ${week.possible} goals this week`}
            </Text>
            {last.possible > 0 && diff !== 0 ? (
              <Text style={[styles.trend, diff < 0 && styles.trendDown]}>
                {`${diff > 0 ? '▲' : '▼'} ${Math.abs(
                  diff,
                )} points vs last week`}
              </Text>
            ) : null}
          </View>
        </View>
      </FadeInUp>
      <View style={styles.chips}>
        {chips.map(c => {
          const on = c.id === selected;
          return (
            <Pressable
              key={c.id}
              testID={`stats-feature-${c.id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(c.id)}
              style={[styles.chip, on && styles.chipOn]}
            >
              {c.dot ? (
                <View style={[styles.dot, { backgroundColor: c.dot }]} />
              ) : null}
              <Text style={[styles.chipText, on && styles.chipTextOn]}>
                {c.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Feature × day grid: filled = goal reached. */
function GoalsGrid({ features }: { features: FeatureDescriptor[] }) {
  const styles = useStyles();
  const color = useColors();
  const { store, now } = useHydrationDeps();
  const days = weekDays(now());
  return (
    <Glass style={styles.card}>
      <Text style={styles.cardTitle}>Goals reached this week</Text>
      <Text style={styles.hint}>
        A filled square means you reached that goal.
      </Text>
      <View style={styles.gridHead}>
        <View style={styles.gridName} />
        {days.map(d => (
          <Text
            key={d.key}
            style={[styles.gridDay, d.isToday && styles.gridToday]}
          >
            {d.label.slice(0, 1)}
          </Text>
        ))}
      </View>
      {features.map(f => (
        <View key={f.id} style={styles.gridRow}>
          <Text style={[styles.gridName, { color: f.colors.to }]}>
            {f.name}
          </Text>
          {days.map(d => {
            const met = d.isFuture ? null : f.goalMet?.(store, d.key) ?? null;
            const label =
              met === null ? 'not yet' : met ? 'goal reached' : 'goal missed';
            return (
              <View
                key={d.key}
                testID={`grid-${f.id}-${d.key}`}
                accessibilityLabel={`${f.name} ${d.label}: ${label}`}
                style={[
                  styles.cell,
                  met === true && { backgroundColor: f.colors.to },
                  met === false && { backgroundColor: color.track },
                  met === null && styles.cellFuture,
                ]}
              />
            );
          })}
        </View>
      ))}
    </Glass>
  );
}

export function StatsScreen({
  feature,
  initialRange,
  rangeRequestAt,
  tabBack,
  onOpenDay,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<Selected>(feature ?? 'all');
  useEffect(() => {
    if (feature) {
      setSelected(feature);
    }
  }, [feature, rangeRequestAt]);

  const header = (
    <StatsHeader selected={selected} onSelect={setSelected} tabBack={tabBack} />
  );

  if (selected === 'move' || selected === 'burn') {
    const f = featureById(selected)!;
    return (
      <ActivityStats
        key={selected}
        config={selected === 'move' ? moveStats(f) : burnStats(f)}
        header={header}
        initialRange={initialRange}
        rangeRequestAt={rangeRequestAt}
      />
    );
  }

  if (selected === 'rest') {
    return (
      <RestStats
        header={header}
        initialRange={initialRange}
        rangeRequestAt={rangeRequestAt}
      />
    );
  }

  if (selected === 'fuel') {
    return (
      <FuelStats
        header={header}
        initialRange={initialRange}
        rangeRequestAt={rangeRequestAt}
      />
    );
  }

  if (selected === 'hydrate') {
    return (
      <HistoryScreen
        header={header}
        initialRange={initialRange}
        rangeRequestAt={rangeRequestAt}
        onOpenDay={onOpenDay}
      />
    );
  }

  return (
    <View testID="stats-screen" style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + TAB_BAR_SPACE + space.m,
          },
        ]}
      >
        {header}
        <FadeInUp delay={80}>
          <GoalsGrid features={liveFeatures()} />
        </FadeInUp>
        <FadeInUp delay={120}>
          <InOutCard />
        </FadeInUp>
        <FadeInUp delay={160}>
          <Glass style={styles.card}>
            <Text style={styles.cardTitle}>More on the way</Text>
            <Text style={styles.hint}>
              Workouts (Train) will appear here when they arrive, with their own
              charts.
            </Text>
          </Glass>
        </FadeInUp>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  header: { gap: space.l },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  score: {
    fontSize: 26,
    fontWeight: '800',
    color: color.charcoal,
    lineHeight: 28,
  },
  scoreOf: { fontSize: 9.5, fontWeight: '700', color: color.muted },
  scoreText: { flex: 1 },
  kicker: { fontSize: 13, fontWeight: '600', color: color.muted },
  verdict: {
    fontSize: 25,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.5,
  },
  hitLine: {
    fontSize: 13,
    fontWeight: '600',
    color: color.charcoalSoft,
    marginTop: 2,
  },
  trend: {
    fontSize: 13,
    fontWeight: '700',
    color: color.accentDeep,
    marginTop: 2,
  },
  trendDown: { color: color.danger },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.m + 2,
    paddingVertical: space.s,
    borderRadius: radius.pill,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  chipOn: { backgroundColor: color.charcoal, borderColor: color.charcoal },
  dot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontSize: 13, fontWeight: '700', color: color.charcoal },
  chipTextOn: { color: color.bgTop },
  card: { padding: space.l },
  cardTitle: { fontSize: 16, fontWeight: '800', color: color.charcoal },
  hint: { fontSize: 13, fontWeight: '500', color: color.muted, marginTop: 2 },
  gridHead: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: space.m,
    gap: 6,
  },
  gridRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 },
  gridName: { width: 64, fontSize: 13, fontWeight: '800' },
  gridDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: color.muted,
  },
  gridToday: { color: color.charcoal },
  cell: { flex: 1, height: 22, borderRadius: 7 },
  cellFuture: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: color.track,
  },
}));
