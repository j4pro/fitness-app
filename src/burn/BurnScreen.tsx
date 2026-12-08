import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeInUp } from '../components/Animated';
import { BarChart } from '../components/charts/BarChart';
import { DarkCard } from '../components/DarkCard';
import { GradientFill } from '../components/GradientFill';
import { Glass } from '../components/Glass';
import { ScreenBackground } from '../components/ScreenBackground';
import { Stepper } from '../components/Stepper';
import { Text } from '../components/Text';
import { burn } from '../features/burn';
import { ConnectCard } from '../health/components/ConnectCard';
import { FeatureHeader } from '../health/components/FeatureHeader';
import {
  useActivitySettings,
  useHealthDay,
  useHealthDays,
  useUpdateActivity,
} from '../health/HealthContext';
import { sum } from '../health/types';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { formatNumber } from '../hydration/units';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { radius, space } = tokens;
const FIRST_HOUR = 6;
const shortHour = (h: number) => String(h % 12 === 0 ? 12 : h % 12);

interface Props {
  onBack(): void;
  backLabel?: string;
}

export function BurnScreen({ onBack, backLabel = 'Home' }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { now } = useHydrationDeps();
  const today = dayKey(now());
  const { day, status } = useHealthDay(today);
  const { activeGoal } = useActivitySettings();
  const update = useUpdateActivity();
  const weekKeys = lastNDays(now(), 7);
  const week = useHealthDays(weekKeys);

  const active = Math.round(day ? sum(day.activeKcal) : 0);
  const resting = Math.round(day?.restingKcal ?? 0);
  const total = active + resting;
  const chartW = width - (space.l + 2) * 2 - space.l * 2 - 2;
  const hours = (day?.activeKcal ?? []).slice(FIRST_HOUR);
  const busiest = hours.indexOf(Math.max(...hours, 0));

  return (
    <View testID="burn-screen" style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + space.xl,
          },
        ]}
      >
        <FeatureHeader
          feature={burn}
          back={{ label: backLabel, onPress: onBack }}
        />

        <ConnectCard what="calories burned" color={burn.colors.to} />

        {status === 'connected' ? (
          <>
            <FadeInUp delay={0}>
              <DarkCard
                style={styles.hero}
                glows={[
                  { color: '#FF7A4D', x: 1, y: 0, r: 0.65, opacity: 0.55 },
                  { color: '#F2B66D', x: 0, y: 1, r: 0.5, opacity: 0.2 },
                ]}
              >
                <Text style={styles.kicker}>BURNED TODAY</Text>
                <View style={styles.totalRow}>
                  <Text style={styles.total}>{formatNumber(total)}</Text>
                  <Text style={styles.totalUnit}>calories</Text>
                </View>
                <View style={styles.split}>
                  <View
                    style={[styles.resting, { flex: Math.max(resting, 1) }]}
                  />
                  <View
                    style={[styles.activeBar, { flex: Math.max(active, 1) }]}
                  >
                    <GradientFill
                      id="burn-split"
                      from={burn.colors.from}
                      to={burn.colors.to}
                      radius={7}
                    />
                  </View>
                </View>
                <View style={styles.legend}>
                  <Text style={styles.legendRest}>
                    {resting > 0
                      ? `Just by living ${formatNumber(resting)}`
                      : 'Just by living —'}
                  </Text>
                  <Text style={styles.legendActive}>
                    {`From moving ${formatNumber(active)} of ${formatNumber(
                      activeGoal,
                    )}`}
                  </Text>
                </View>
                {resting === 0 ? (
                  <Text style={styles.note}>
                    Resting calories usually come from a watch. Without one,
                    only calories from moving are shown.
                  </Text>
                ) : null}
              </DarkCard>
            </FadeInUp>

            <FadeInUp delay={80}>
              <Glass style={styles.card}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>From moving, by hour</Text>
                  <Text style={styles.cardSub}>calories</Text>
                </View>
                {active === 0 ? (
                  <Text style={styles.empty}>
                    Nothing from moving yet today. A short walk will start
                    filling this in.
                  </Text>
                ) : (
                  <BarChart
                    values={hours.length ? hours.map(Math.round) : [0]}
                    labels={hours.map((_, i) => shortHour(i + FIRST_HOUR))}
                    from={burn.colors.from}
                    to={burn.colors.to}
                    width={chartW}
                    height={160}
                    activeIndex={Math.max(0, busiest)}
                    format={v => `${formatNumber(v)} cal`}
                  />
                )}
                {active > 0 ? (
                  <Text style={styles.hint}>
                    The bright bar is your most active hour.
                  </Text>
                ) : null}
              </Glass>
            </FadeInUp>

            <FadeInUp delay={160}>
              <Glass style={styles.card}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>Last 7 days</Text>
                  <Text style={styles.cardSub}>from moving</Text>
                </View>
                <BarChart
                  values={week.map(d => Math.round(d ? sum(d.activeKcal) : 0))}
                  labels={weekKeys.map(k =>
                    k === today ? 'Today' : formatDayLabel(k).slice(0, 3),
                  )}
                  from={burn.colors.from}
                  to={burn.colors.to}
                  width={chartW}
                  height={160}
                  goal={activeGoal}
                  activeIndex={6}
                  format={v => `${formatNumber(v)} cal`}
                />
                <Text style={styles.hint}>
                  The line is your daily goal for moving.
                </Text>
              </Glass>
            </FadeInUp>

            <Glass style={styles.card}>
              <Text style={styles.cardTitle}>What counts</Text>
              <Text style={styles.hint}>
                "Just by living" is what your body uses at rest. "From moving"
                is walking and any activity on top. Workouts from Train will add
                here soon.
              </Text>
            </Glass>
          </>
        ) : null}

        <Glass style={styles.card}>
          <Stepper
            testID="active-goal"
            label="Daily goal from moving"
            value={`${formatNumber(activeGoal)} cal`}
            onMinus={() =>
              update({ activeGoal: Math.max(100, activeGoal - 50) })
            }
            onPlus={() =>
              update({ activeGoal: Math.min(3000, activeGoal + 50) })
            }
          />
        </Glass>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  hero: { padding: space.l + 2 },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: '#FFD3C2',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space.s,
    marginTop: space.xs,
  },
  total: {
    fontSize: 50,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1.6,
  },
  totalUnit: { fontSize: 16, fontWeight: '700', color: '#FFD3C2' },
  split: { flexDirection: 'row', height: 14, gap: 3, marginTop: space.l },
  resting: { borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.2)' },
  activeBar: { borderRadius: 7, overflow: 'hidden' },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space.s + 2,
  },
  legendRest: { fontSize: 13, fontWeight: '700', color: '#E6D6CF' },
  legendActive: { fontSize: 13, fontWeight: '800', color: '#FFB49A' },
  note: {
    fontSize: 13,
    fontWeight: '500',
    color: '#C9B8B0',
    marginTop: space.m,
  },
  card: { padding: space.l },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.s,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: color.charcoal },
  cardSub: { fontSize: 13, fontWeight: '600', color: color.muted },
  empty: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    color: color.charcoalSoft,
    paddingVertical: space.l,
  },
  hint: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 19,
    color: color.muted,
    marginTop: space.s,
  },
  chip: { borderRadius: radius.pill },
}));
