import React from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeInUp } from '../components/Animated';
import { AreaChart } from '../components/charts/AreaChart';
import { BarChart } from '../components/charts/BarChart';
import { Gauge } from '../components/charts/Gauge';
import { Glass } from '../components/Glass';
import { ScreenBackground } from '../components/ScreenBackground';
import { Stepper } from '../components/Stepper';
import { Text } from '../components/Text';
import { move } from '../features/move';
import { ConnectCard } from '../health/components/ConnectCard';
import { FeatureHeader } from '../health/components/FeatureHeader';
import {
  useActivitySettings,
  useHealthDay,
  useHealthDays,
  useUpdateActivity,
} from '../health/HealthContext';
import { daysInARow } from '../health/streak';
import { sum } from '../health/types';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { formatNumber } from '../hydration/units';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { radius, space } = tokens;
const FIRST_HOUR = 5;
const hourLabel = (h: number) =>
  h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`;

interface Props {
  onBack(): void;
  backLabel?: string;
}

export function MoveScreen({ onBack, backLabel = 'Home' }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { store, now } = useHydrationDeps();
  const today = dayKey(now());
  const { day, status } = useHealthDay(today);
  const { stepsGoal } = useActivitySettings();
  const update = useUpdateActivity();
  const weekKeys = lastNDays(now(), 7);
  const week = useHealthDays(weekKeys);

  const steps = day ? sum(day.steps) : 0;
  const left = Math.max(0, stepsGoal - steps);
  const inARow = daysInARow(store, now(), move.goalMet!);
  const chartW = width - (space.l + 2) * 2 - space.l * 2 - 2;
  const hours = (day?.steps ?? []).slice(FIRST_HOUR);

  return (
    <View testID="move-screen" style={styles.screen}>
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
          feature={move}
          back={{ label: backLabel, onPress: onBack }}
          right={
            inARow > 0 ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>{`🔥 ${inARow} ${
                  inARow === 1 ? 'day' : 'days'
                } in a row`}</Text>
              </View>
            ) : null
          }
        />

        <ConnectCard what="steps" color={move.colors.to} />

        {status === 'connected' ? (
          <>
            <FadeInUp delay={0}>
              <View style={styles.gauge}>
                <Gauge
                  size={Math.min(320, width - 40)}
                  progress={steps / stepsGoal}
                  from={move.colors.from}
                  to={move.colors.to}
                >
                  <View style={styles.center}>
                    <Text style={styles.big}>{formatNumber(steps)}</Text>
                    <Text style={styles.of}>{`of ${formatNumber(
                      stepsGoal,
                    )} steps`}</Text>
                    <View style={styles.toGo}>
                      <Text style={styles.toGoText}>
                        {left === 0
                          ? 'Goal reached 🎉'
                          : `${formatNumber(left)} to go`}
                      </Text>
                    </View>
                  </View>
                </Gauge>
              </View>
            </FadeInUp>

            <FadeInUp delay={80}>
              <View style={styles.tiles}>
                <Tile
                  label="Distance"
                  value={((day?.distanceM ?? 0) / 1000).toFixed(1)}
                  unit="km"
                />
                <Tile
                  label="Active"
                  value={String(Math.round(day?.activeMin ?? 0))}
                  unit="min"
                />
                <Tile
                  label="Floors"
                  value={String(Math.round(day?.floors ?? 0))}
                />
              </View>
            </FadeInUp>

            <FadeInUp delay={160}>
              <Glass style={styles.card}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>Today</Text>
                  <Text style={styles.cardSub}>steps each hour</Text>
                </View>
                {steps === 0 ? (
                  <Text style={styles.empty}>
                    No steps yet today. Carry your phone or wear your watch and
                    they'll show up here.
                  </Text>
                ) : (
                  <AreaChart
                    values={hours.length ? hours : [0, 0]}
                    labels={hours.map((_, i) => hourLabel(i + FIRST_HOUR))}
                    color={move.colors.to}
                    width={chartW}
                    height={150}
                    labelEvery={4}
                    format={v => `${formatNumber(v)} steps`}
                  />
                )}
                {steps > 0 ? (
                  <Text style={styles.hint}>
                    Higher line = more walking that hour.
                  </Text>
                ) : null}
              </Glass>
            </FadeInUp>

            <FadeInUp delay={240}>
              <Glass style={styles.card}>
                <View style={styles.cardHead}>
                  <Text style={styles.cardTitle}>Last 7 days</Text>
                  <Text style={styles.cardSub}>steps per day</Text>
                </View>
                <BarChart
                  values={week.map(d => (d ? sum(d.steps) : 0))}
                  labels={weekKeys.map(k =>
                    k === today ? 'Today' : formatDayLabel(k).slice(0, 3),
                  )}
                  from={move.colors.from}
                  to={move.colors.to}
                  width={chartW}
                  height={160}
                  goal={stepsGoal}
                  activeIndex={6}
                  format={v => formatNumber(v)}
                />
                <Text style={styles.hint}>
                  Tap a bar to see that day. The line is your goal.
                </Text>
              </Glass>
            </FadeInUp>
          </>
        ) : null}

        <Glass style={styles.card}>
          <Stepper
            testID="steps-goal"
            label="Daily goal"
            value={`${formatNumber(stepsGoal)} steps`}
            onMinus={() =>
              update({ stepsGoal: Math.max(1000, stepsGoal - 500) })
            }
            onPlus={() =>
              update({ stepsGoal: Math.min(40000, stepsGoal + 500) })
            }
          />
        </Glass>
      </ScrollView>
    </View>
  );
}

function Tile({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  const styles = useStyles();
  return (
    <Glass style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <View style={styles.tileRow}>
        <Text style={styles.tileValue}>
          {unit ? `${value} ${unit}` : value}
        </Text>
      </View>
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  chip: {
    backgroundColor: '#FDEBD6',
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: space.xs + 1,
  },
  chipText: { fontSize: 13, fontWeight: '800', color: '#A85A16' },
  gauge: { alignItems: 'center' },
  center: { alignItems: 'center', marginTop: 18 },
  big: {
    fontSize: 46,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -1.5,
  },
  of: { fontSize: 14, fontWeight: '600', color: color.muted },
  toGo: {
    marginTop: space.s,
    backgroundColor: '#FDEBD6',
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: space.xs,
  },
  toGoText: { fontSize: 13, fontWeight: '800', color: '#A85A16' },
  tiles: { flexDirection: 'row', gap: space.s },
  tile: { flex: 1, padding: space.m, borderRadius: radius.tile + 2 },
  tileLabel: { fontSize: 13, fontWeight: '600', color: color.muted },
  tileValue: {
    fontSize: 21,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: 2,
  },
  tileRow: { flexDirection: 'row', alignItems: 'baseline' },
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
    color: color.muted,
    marginTop: space.s,
  },
}));
