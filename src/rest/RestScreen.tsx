import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { FadeInUp } from '../components/Animated';
import { BarChart } from '../components/charts/BarChart';
import { Glass } from '../components/Glass';
import { Stepper } from '../components/Stepper';
import { SvgFill } from '../components/SvgFill';
import { Text } from '../components/Text';
import { featureById } from '../features/registry';
import { useHealthAccess } from '../health/HealthContext';
import { FeatureHeader } from '../health/components/FeatureHeader';
import { ConnectCard } from '../health/components/ConnectCard';
import { clockTime } from '../hydration/components/clockTime';
import { dayKey } from '../hydration/day';
import { formatDayLabel, lastNDays } from '../hydration/history';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { makeStyles, ThemeProvider } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { scheduleBedtime } from './reminder';
import { RestLogSheet } from './RestLogSheet';
import {
  formatSleep,
  RATINGS,
  saveRestSettings,
  setRating,
  type Night,
  type Stage,
} from './sleep';
import { useNights, useRestSettings } from './useRest';

const { radius, space } = tokens;
export const NIGHT = {
  top: '#23284F',
  bottom: '#0E1022',
  text: '#EDEEFA',
  sub: '#A9ADD6',
  from: '#7B83F0',
  to: '#D4C2FF',
};
const STAGE_ROWS: { stage: Stage; label: string; color: string }[] = [
  { stage: 'awake', label: 'Awake', color: '#EDEEFA' },
  { stage: 'rem', label: 'Dream sleep (REM)', color: '#D4C2FF' },
  { stage: 'light', label: 'Light sleep', color: '#8B92E8' },
  { stage: 'deep', label: 'Deep sleep', color: '#5A61C4' },
];

function NightBackground() {
  return (
    <SvgFill>
      <Defs>
        <LinearGradient id="night-bg" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor={NIGHT.top} />
          <Stop offset="1" stopColor={NIGHT.bottom} />
        </LinearGradient>
        <RadialGradient id="night-glow" cx="85%" cy="0%" r="70%">
          <Stop offset="0" stopColor="#5A61C4" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#5A61C4" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#night-bg)" />
      <Rect width="100%" height="100%" fill="url(#night-glow)" />
      {[
        [40, 120, 1.2],
        [300, 80, 1],
        [220, 200, 0.8],
        [90, 300, 1],
        [340, 260, 1.3],
      ].map(([x, y, r], i) => (
        <Circle key={i} cx={x} cy={y} r={r} fill="#FFFFFF" fillOpacity={0.5} />
      ))}
    </SvgFill>
  );
}

/** Half-circle from bedtime (moon) towards the goal; the sun marks waking. */
function SleepArc({
  night,
  goal,
  width,
}: {
  night: Night | null;
  goal: number;
  width: number;
}) {
  const styles = useStyles();
  const w = Math.min(320, width);
  const h = w * 0.6;
  const r = w / 2 - 22;
  const cx = w / 2;
  const cy = h - 14;
  const p = night ? Math.min(1, night.minutes / goal) : 0;
  const a = Math.PI * (1 - p);
  const ex = cx + r * Math.cos(a);
  const ey = cy - r * Math.sin(a);
  const track = `M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}`;
  const fill = `M${cx - r},${cy} A${r},${r} 0 0 1 ${ex},${ey}`;
  return (
    <View style={{ width: w, height: h, alignSelf: 'center' }}>
      <Svg width={w} height={h}>
        <Defs>
          <LinearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={NIGHT.from} />
            <Stop offset="1" stopColor={NIGHT.to} />
          </LinearGradient>
        </Defs>
        <Path
          d={track}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={16}
          strokeLinecap="round"
        />
        {p > 0 ? (
          <>
            <Path
              d={fill}
              fill="none"
              stroke={NIGHT.from}
              strokeOpacity={0.3}
              strokeWidth={26}
              strokeLinecap="round"
            />
            <Path
              d={fill}
              fill="none"
              stroke="url(#arc)"
              strokeWidth={16}
              strokeLinecap="round"
            />
            <Circle cx={ex} cy={ey} r={12} fill="#FFF6D6" />
          </>
        ) : null}
        <Circle cx={cx - r} cy={cy} r={12} fill={NIGHT.text} />
      </Svg>
      <Text style={[styles.arcIcon, { left: cx - r - 9, top: cy - 11 }]}>
        🌙
      </Text>
      {p > 0 ? (
        <Text style={[styles.arcIcon, { left: ex - 9, top: ey - 11 }]}>☀️</Text>
      ) : null}
      <View style={styles.arcCenter}>
        <Text style={styles.big}>
          {night ? formatSleep(night.minutes) : '—'}
        </Text>
        <Text style={styles.sub}>
          {night
            ? `${clockTime(new Date(night.bed))} → ${clockTime(
                new Date(night.wake),
              )} · goal ${formatSleep(goal)}`
            : `No sleep recorded · goal ${formatSleep(goal)}`}
        </Text>
      </View>
    </View>
  );
}

function Stages({ night, width }: { night: Night; width: number }) {
  const styles = useStyles();
  const span = night.wake - night.bed || 1;
  const rowH = 16;
  const shown = night.stages.filter(s => s.stage !== 'inBed');
  return (
    <Glass style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>Sleep stages</Text>
        <Text style={styles.cardSub}>from your health data</Text>
      </View>
      <Svg width={width} height={STAGE_ROWS.length * (rowH + 6)}>
        {shown.map((s, i) => {
          const row = STAGE_ROWS.findIndex(
            r => r.stage === (s.stage === 'asleep' ? 'light' : s.stage),
          );
          if (row < 0) {
            return null;
          }
          const x = ((s.start - night.bed) / span) * width;
          const w = Math.max(3, ((s.end - s.start) / span) * width - 2);
          return (
            <Rect
              key={i}
              x={x}
              y={row * (rowH + 6)}
              width={w}
              height={rowH}
              rx={6}
              fill={STAGE_ROWS[row].color}
            />
          );
        })}
      </Svg>
      <View style={styles.legend}>
        {STAGE_ROWS.slice()
          .reverse()
          .map(r => (
            <View key={r.stage} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: r.color }]} />
              <Text style={styles.legendText}>
                {`${r.label} ${formatSleep(night.byStage[r.stage] ?? 0)}`}
              </Text>
            </View>
          ))}
      </View>
      <Text style={styles.hint}>
        Deep sleep restores your body; dream sleep helps memory.
      </Text>
    </Glass>
  );
}

interface Props {
  onBack(): void;
  backLabel?: string;
}

function RestBody({ onBack, backLabel = 'Home' }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const { store, now } = useHydrationDeps();
  const rest = featureById('rest')!;
  const { status, connect } = useHealthAccess();
  const settings = useRestSettings();
  const keys = lastNDays(now(), 7);
  const nights = useNights(keys);
  const today = dayKey(now());
  const night = nights[nights.length - 1];
  const [logging, setLogging] = useState(false);
  const chartW = width - (space.l + 2) * 2 - space.l * 2 - 2;
  const hasStages =
    !!night &&
    night.stages.some(s => ['deep', 'light', 'rem'].includes(s.stage));

  const setReminder = (min: number | null) => {
    saveRestSettings(store, { ...settings, reminderMin: min });
    scheduleBedtime(min).catch(() => {});
  };

  return (
    <View testID="rest-screen" style={styles.screen}>
      {focused ? <StatusBar barStyle="light-content" /> : null}
      <NightBackground />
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
          feature={rest}
          back={{ label: backLabel, onPress: onBack }}
          right={
            settings.reminderMin !== null ? (
              <View style={styles.chip}>
                <Text style={styles.chipText}>
                  {`🌙 Bedtime ${clockTime(
                    new Date(
                      2000,
                      0,
                      1,
                      Math.floor(settings.reminderMin / 60),
                      settings.reminderMin % 60,
                    ),
                  )}`}
                </Text>
              </View>
            ) : null
          }
        />

        <FadeInUp delay={0}>
          <Glass style={styles.card}>
            <Text style={styles.kicker}>LAST NIGHT</Text>
            <SleepArc night={night} goal={settings.goalMin} width={chartW} />
            <Text style={styles.ask}>How did you sleep?</Text>
            <View style={styles.ratings}>
              {RATINGS.map(r => {
                const on = night?.rating === r.value;
                return (
                  <Pressable
                    key={r.value}
                    testID={`rate-${r.value}`}
                    accessibilityRole="button"
                    accessibilityLabel={r.label}
                    accessibilityState={{ selected: on }}
                    onPress={() => setRating(store, today, r.value)}
                    style={[styles.rate, on && styles.rateOn]}
                  >
                    <Text style={styles.rateEmoji}>{r.emoji}</Text>
                    {on ? <Text style={styles.rateText}>{r.label}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.row}>
              <Pressable
                testID="rest-log"
                onPress={() => setLogging(true)}
                style={styles.ghost}
              >
                <Text style={styles.ghostText}>
                  {night?.source === 'you'
                    ? 'Edit your times'
                    : 'Log last night yourself'}
                </Text>
              </Pressable>
              {status === 'connected' && !night ? (
                <Pressable
                  testID="rest-allow"
                  onPress={connect}
                  style={styles.ghost}
                >
                  <Text style={styles.ghostText}>Allow sleep access</Text>
                </Pressable>
              ) : null}
            </View>
          </Glass>
        </FadeInUp>

        <ConnectCard what="sleep" color="#5A61C4" />

        {hasStages ? (
          <FadeInUp delay={80}>
            <Stages night={night!} width={chartW} />
          </FadeInUp>
        ) : null}

        <FadeInUp delay={160}>
          <Glass style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardTitle}>Last 7 nights</Text>
              <Text style={styles.cardSub}>hours asleep</Text>
            </View>
            <BarChart
              values={nights.map(n =>
                n ? Math.round((n.minutes / 60) * 10) / 10 : 0,
              )}
              labels={keys.map(k =>
                k === today ? 'Today' : formatDayLabel(k).slice(0, 3),
              )}
              from={NIGHT.to}
              to={NIGHT.from}
              width={chartW}
              height={160}
              goal={settings.goalMin / 60}
              activeIndex={6}
              format={v => formatSleep(Math.round(v * 60))}
            />
            <Text style={styles.hint}>
              Each bar is the night before that day. The line is your goal.
            </Text>
          </Glass>
        </FadeInUp>

        <Glass style={styles.card}>
          <Stepper
            testID="sleep-goal"
            label="Sleep goal"
            value={formatSleep(settings.goalMin)}
            onMinus={() =>
              saveRestSettings(store, {
                ...settings,
                goalMin: Math.max(300, settings.goalMin - 15),
              })
            }
            onPlus={() =>
              saveRestSettings(store, {
                ...settings,
                goalMin: Math.min(660, settings.goalMin + 15),
              })
            }
          />
          <View style={styles.reminderRow}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Bedtime reminder</Text>
              <Text style={styles.hint}>
                A gentle nudge to start winding down.
              </Text>
            </View>
            <Pressable
              testID="reminder-toggle"
              accessibilityRole="switch"
              accessibilityState={{ checked: settings.reminderMin !== null }}
              onPress={() =>
                setReminder(settings.reminderMin === null ? 22 * 60 + 30 : null)
              }
              style={[
                styles.toggle,
                settings.reminderMin !== null && styles.toggleOn,
              ]}
            >
              <View
                style={[
                  styles.knob,
                  settings.reminderMin !== null && styles.knobOn,
                ]}
              />
            </Pressable>
          </View>
          {settings.reminderMin !== null ? (
            <Stepper
              testID="reminder-time"
              label="Remind me at"
              value={clockTime(
                new Date(
                  2000,
                  0,
                  1,
                  Math.floor(settings.reminderMin / 60),
                  settings.reminderMin % 60,
                ),
              )}
              onMinus={() =>
                setReminder((settings.reminderMin! - 15 + 1440) % 1440)
              }
              onPlus={() => setReminder((settings.reminderMin! + 15) % 1440)}
            />
          ) : null}
        </Glass>
      </ScrollView>
      <RestLogSheet
        visible={logging}
        dayKey={today}
        onClose={() => setLogging(false)}
      />
    </View>
  );
}

/** Rest always uses the night palette, in light and dark mode. */
export function RestScreen(props: Props) {
  return (
    <ThemeProvider scheme="dark">
      <RestBody {...props} />
    </ThemeProvider>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: NIGHT.bottom },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: space.xs + 1,
  },
  chipText: { fontSize: 13, fontWeight: '700', color: NIGHT.text },
  card: { padding: space.l, gap: space.s },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: NIGHT.sub,
  },
  arcIcon: { position: 'absolute', fontSize: 15 },
  arcCenter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 4,
    alignItems: 'center',
  },
  big: {
    fontSize: 44,
    fontWeight: '800',
    color: NIGHT.text,
    letterSpacing: -1.4,
  },
  sub: { fontSize: 13, fontWeight: '600', color: NIGHT.sub },
  ask: {
    fontSize: 15,
    fontWeight: '800',
    color: NIGHT.text,
    marginTop: space.m,
    textAlign: 'center',
  },
  ratings: { flexDirection: 'row', justifyContent: 'center', gap: space.s },
  rate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  rateOn: { backgroundColor: NIGHT.to },
  rateEmoji: { fontSize: 20 },
  rateText: { fontSize: 14, fontWeight: '800', color: '#1C2040' },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: space.s,
    marginTop: space.s,
  },
  ghost: {
    paddingHorizontal: space.l,
    paddingVertical: space.s + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  ghostText: { fontSize: 14, fontWeight: '700', color: NIGHT.text },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: color.charcoal },
  cardSub: { fontSize: 13, fontWeight: '600', color: color.muted },
  hint: { fontSize: 13, fontWeight: '500', lineHeight: 18, color: color.muted },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.m,
    marginTop: space.s,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 13, fontWeight: '700', color: NIGHT.text },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    marginTop: space.s,
  },
  flex: { flex: 1 },
  toggle: {
    width: 52,
    height: 30,
    borderRadius: 15,
    padding: 3,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  toggleOn: { backgroundColor: '#7B83F0' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' },
  knobOn: { transform: [{ translateX: 22 }] },
}));
