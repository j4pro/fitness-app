import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { BackHeader, RoundButton } from '../../components/BackHeader';
import { PlusIcon } from '../../components/icons';
import { ScreenBackground } from '../../components/ScreenBackground';
import { UndoToast } from '../../components/UndoToast';
import { SvgFill } from '../../components/SvgFill';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import { TodayList } from '../components/TodayList';
import { addDays, dayKey as toKey } from '../day';
import { formatDayLabel, keyToDate } from '../history';
import { useHydrationDeps } from '../HydrationContext';
import type { DrinkLog } from '../types';
import { formatAmount } from '../units';
import { useHydrationDay } from '../useHydrationDay';
import { AddPastDrinkSheet } from './AddPastDrinkSheet';
import { CustomAmountSheet } from './CustomAmountSheet';

const { radius, space, font, shadow } = tokens;
const RING = 68;
const STROKE = 7;
const R = (RING - STROKE) / 2;
const C = 2 * Math.PI * R;
const UNDO_MS = 6000;

/** Slides the day's content in from the side you are moving towards. */
function DaySlide({
  dayKey,
  children,
}: {
  dayKey: string;
  children: React.ReactNode;
}) {
  const styles = useStyles();
  const prev = useRef(dayKey);
  const t = useRef(new Animated.Value(1)).current;
  const dir = useRef(0);
  useEffect(() => {
    if (prev.current === dayKey) {
      return;
    }
    dir.current = dayKey > prev.current ? 1 : -1;
    prev.current = dayKey;
    t.setValue(0);
    Animated.timing(t, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [dayKey, t]);
  return (
    <Animated.View
      style={[
        styles.slide,
        {
          opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }),
          transform: [
            {
              translateX: t.interpolate({
                inputRange: [0, 1],
                outputRange: [36 * dir.current, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

interface Props {
  dayKey: string;
  onBack(): void;
  onChangeDay(key: string): void;
}

/** Any single day: its total, its drinks, and adding one you forgot. */
export function DayScreen({ dayKey, onBack, onChangeDay }: Props) {
  const styles = useStyles();
  const color = useColors();
  const { now } = useHydrationDeps();
  const d = useHydrationDay(dayKey);
  const insets = useSafeAreaInsets();
  const unit = d.settings.unit;
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<DrinkLog | null>(null);
  const [toast, setToast] = useState<{
    title: string;
    subtitle?: string;
    progress?: number;
    progressFrom?: number;
    icon?: 'check' | 'trash';
    undo(): Promise<void>;
  } | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const date = keyToDate(dayKey);
  const prevKey = toKey(addDays(date, -1));
  const nextKey = toKey(addDays(date, 1));
  const canNext = nextKey <= toKey(now());
  const progress = Math.min(1, d.day.goal ? d.day.total / d.day.goal : 0);

  return (
    <View testID="day-screen" style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + 40,
          },
        ]}
      >
        <BackHeader title={formatDayLabel(dayKey)} onBack={onBack} />

        <View style={styles.nav}>
          <RoundButton
            testID="day-prev"
            direction="left"
            accessibilityLabel="Previous day"
            onPress={() => onChangeDay(prevKey)}
          />
          <Text style={styles.navText}>
            {`${formatDayLabel(prevKey)}  ·  ${formatDayLabel(nextKey)}`}
          </Text>
          <RoundButton
            testID="day-next"
            direction="right"
            accessibilityLabel="Next day"
            disabled={!canNext}
            onPress={() => onChangeDay(nextKey)}
          />
        </View>

        <DaySlide dayKey={dayKey}>
          <View style={styles.hero}>
            <SvgFill>
              <Defs>
                <LinearGradient id="dayHero" x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={color.heroTop} />
                  <Stop offset="1" stopColor={color.heroBottom} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#dayHero)" />
            </SvgFill>
            <Svg width={RING} height={RING}>
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={R}
                fill="none"
                stroke={color.onDarkTrack}
                strokeWidth={STROKE}
              />
              {progress > 0 ? (
                <Circle
                  cx={RING / 2}
                  cy={RING / 2}
                  r={R}
                  fill="none"
                  stroke={color.waterTop}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  strokeDasharray={`${C * progress} ${C}`}
                  transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
                />
              ) : null}
              {d.day.met ? (
                <Path
                  d={`M${RING / 2 - 9} ${RING / 2 + 1}l6 6 13-14`}
                  fill="none"
                  stroke={color.onDark}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}
            </Svg>
            <View style={styles.heroText}>
              <Text style={styles.kicker}>TOTAL</Text>
              <Text style={styles.big}>{formatAmount(d.day.total, unit)}</Text>
              <Text style={styles.pct}>
                {`${d.day.pct}% of ${formatAmount(d.day.goal, unit)}`}
              </Text>
              {d.day.met ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Goal met 🎉</Text>
                </View>
              ) : null}
            </View>
          </View>

          <Pressable
            testID="add-past-drink"
            accessibilityRole="button"
            onPress={() => setAdding(true)}
            style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
          >
            <PlusIcon size={20} color={color.accentDeep} />
            <Text style={styles.addText}>Add a drink you forgot</Text>
          </Pressable>

          <TodayList
            title="Drinks"
            logs={d.logs}
            unit={unit}
            onEdit={setEditing}
            onDelete={async log => {
              await d.remove(log.id);
              setToast({
                title: `Deleted ${formatAmount(log.ml, unit)}`,
                icon: 'trash',
                undo: () => d.restore(log),
              });
            }}
          />
        </DaySlide>
      </ScrollView>

      {toast ? (
        <UndoToast
          title={toast.title}
          subtitle={toast.subtitle}
          progress={toast.progress}
          progressFrom={toast.progressFrom}
          icon={toast.icon}
          bottom={insets.bottom + space.l}
          onUndo={async () => {
            const { undo } = toast;
            setToast(null);
            await undo();
          }}
        />
      ) : null}

      <AddPastDrinkSheet
        visible={adding}
        dayKey={dayKey}
        unit={unit}
        onAdd={(ml, at) => d.add(ml, at)}
        onClose={() => setAdding(false)}
      />
      <CustomAmountSheet
        visible={editing !== null}
        unit={unit}
        initialMl={editing?.ml}
        title="Edit amount"
        actionLabel="Save"
        onAdd={ml => editing && d.edit(editing.id, ml)}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l - 2 },
  slide: { gap: space.l - 2 },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navText: { fontSize: font.small + 1, fontWeight: '700', color: color.muted },
  hero: {
    backgroundColor: color.heroBottom,
    borderRadius: radius.xl,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    padding: space.l + 2,
    ...shadow.lifted,
  },
  heroText: { flex: 1 },
  kicker: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: color.onDarkSub,
  },
  big: {
    fontSize: 32,
    fontWeight: '800',
    color: color.onDark,
    letterSpacing: -1,
    marginTop: 4,
  },
  pct: { fontSize: font.small + 1, fontWeight: '600', color: color.waterTop },
  badge: {
    alignSelf: 'flex-start',
    marginTop: space.s,
    backgroundColor: color.onDarkTrack,
    borderRadius: radius.sm,
    paddingHorizontal: space.s,
    paddingVertical: 4,
  },
  badgeText: { fontSize: font.small, fontWeight: '700', color: color.onDark },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
    paddingVertical: space.m + 2,
    borderRadius: radius.tile,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    ...shadow.card,
  },
  addText: {
    fontSize: font.body - 1,
    fontWeight: '700',
    color: color.accentDeep,
  },
  pressed: { opacity: 0.7 },
}));
