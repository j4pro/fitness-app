import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { greeting } from '../../components/greeting';
import { BellIcon, SlidersIcon } from '../../components/icons';
import { ScreenBackground } from '../../components/ScreenBackground';
import { tokens } from '../../theme/tokens';
import { PermissionBanner } from '../components/PermissionBanner';
import { WaterBottle } from '../components/WaterBottle';
import { QuickAddRow } from '../components/QuickAddRow';
import { clockTime, TodayList } from '../components/TodayList';
import { WeekStrip } from '../components/WeekStrip';
import { atMinute } from '../day';
import { useHydrationDeps } from '../HydrationContext';
import type { DrinkLog } from '../types';
import { useHydration } from '../useHydration';
import { formatAmount, formatDuration } from '../units';
import { CustomAmountSheet } from './CustomAmountSheet';
import { HydrationSettingsSheet } from './HydrationSettingsSheet';

const { color, radius, space, font, shadow } = tokens;
const UNDO_MS = 6000;

export type HydrationSheet = 'settings' | 'custom' | null;

interface Props {
  onOpenHistory?(): void;
  onOpenDay?(key: string): void;
}

export function HydrationScreen({ onOpenHistory, onOpenDay }: Props = {}) {
  const h = useHydration();
  const { now } = useHydrationDeps();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<HydrationSheet>(null);
  const [toast, setToast] = useState<{
    message: string;
    undo(): Promise<void>;
  } | null>(null);
  const [editing, setEditing] = useState<DrinkLog | null>(null);
  const unit = h.settings.unit;
  // A soft backing fades in behind the clock only once content scrolls under it.
  const scrollY = useRef(new Animated.Value(0)).current;
  const maskOpacity = scrollY.interpolate({
    inputRange: [0, 24],
    outputRange: [0, 0.94],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const add = async (ml: number) => {
    await h.add(ml);
    setToast({ message: `Added ${formatAmount(ml, unit)}`, undo: h.undoLast });
  };

  const remove = async (log: DrinkLog) => {
    await h.remove(log.id);
    setToast({
      message: `Deleted ${formatAmount(log.ml, unit)}`,
      undo: () => h.restore(log),
    });
  };

  const minsLeft = Math.round(
    (atMinute(now(), h.settings.wakeEndMin).getTime() - now().getTime()) /
      60_000,
  );
  const pct = h.goal ? Math.round((h.total / h.goal) * 100) : 0;
  const remainingText = formatAmount(h.remaining, unit);
  const subline =
    h.remaining === 0
      ? 'Goal reached 🎉'
      : minsLeft > 0
      ? `${pct}% · ${remainingText} to go · ${formatDuration(minsLeft)} left`
      : `${pct}% · ${remainingText} to go`;

  return (
    <View testID="hydration-screen" style={styles.screen}>
      <ScreenBackground />
      <Animated.ScrollView
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true },
        )}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + 84,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.hello}>{greeting(now())}</Text>
            <Text style={styles.title}>Hydration</Text>
          </View>
          <Pressable
            testID="open-settings"
            accessibilityRole="button"
            accessibilityLabel="Hydration settings"
            onPress={() => setSheet('settings')}
            style={({ pressed }) => [styles.round, pressed && styles.pressed]}
          >
            <SlidersIcon color={color.charcoal} />
          </Pressable>
        </View>

        <WeekStrip
          days={h.week}
          onOpenDay={onOpenDay}
          onOpenHistory={onOpenHistory}
        />

        {h.settings.remindersEnabled && h.permission === 'denied' ? (
          <PermissionBanner />
        ) : null}

        <View style={styles.hero}>
          <Svg style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={color.heroTop} />
                <Stop offset="1" stopColor={color.heroBottom} />
              </LinearGradient>
              <RadialGradient id="glow" cx="100%" cy="0%" r="60%">
                <Stop
                  offset="0"
                  stopColor={color.accentOnDark}
                  stopOpacity={0.35}
                />
                <Stop
                  offset="1"
                  stopColor={color.accentOnDark}
                  stopOpacity={0}
                />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#hero)" />
            <Rect width="100%" height="100%" fill="url(#glow)" />
          </Svg>
          <WaterBottle progress={h.goal ? h.total / h.goal : 0} />
          <View style={styles.heroText}>
            <Text style={styles.kicker}>TODAY</Text>
            <Text style={styles.big}>{formatAmount(h.total, unit)}</Text>
            <Text style={styles.of}>{`of ${formatAmount(h.goal, unit)}`}</Text>
            <Text style={[styles.sub, h.remaining === 0 && styles.subDone]}>
              {subline}
            </Text>
            {h.nextReminderAt ? (
              <View style={styles.chip}>
                <BellIcon color={color.onDarkSub} />
                <Text style={styles.chipText}>{`Next at ${clockTime(
                  h.nextReminderAt,
                )}`}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <QuickAddRow
          unit={unit}
          onAdd={add}
          onCustom={() => setSheet('custom')}
        />

        <TodayList
          logs={h.logs}
          unit={unit}
          onDelete={remove}
          onEdit={setEditing}
        />
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.statusMask,
          { height: insets.top, opacity: maskOpacity },
        ]}
      />

      {toast ? (
        <View style={[styles.toast, { bottom: insets.bottom + 64 }]}>
          <Text style={styles.toastText}>{toast.message}</Text>
          <Pressable
            testID="undo"
            accessibilityRole="button"
            onPress={async () => {
              const { undo } = toast;
              setToast(null);
              await undo();
            }}
          >
            <Text style={styles.undo}>Undo</Text>
          </Pressable>
        </View>
      ) : null}

      <HydrationSettingsSheet
        visible={sheet === 'settings'}
        settings={h.settings}
        onSave={next => h.updateSettings(next)}
        onClose={() => setSheet(null)}
      />
      <CustomAmountSheet
        visible={editing !== null}
        unit={unit}
        initialMl={editing?.ml}
        title="Edit amount"
        actionLabel="Save"
        onAdd={ml => editing && h.edit(editing.id, ml)}
        onClose={() => setEditing(null)}
      />
      <CustomAmountSheet
        visible={sheet === 'custom'}
        unit={unit}
        onAdd={add}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: {
    paddingHorizontal: space.l + 2,
    paddingBottom: space.xl,
    gap: space.l - 2,
  },
  statusMask: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: color.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.s,
  },
  hello: { fontSize: font.small + 1, fontWeight: '500', color: color.muted },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
    marginTop: 2,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: radius.button,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  pressed: { opacity: 0.7 },
  hero: {
    borderRadius: radius.xl,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l + 2,
    paddingHorizontal: space.l + 4,
    paddingVertical: space.l + 2,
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
    fontSize: 36,
    fontWeight: '800',
    color: color.onDark,
    letterSpacing: -1.2,
    marginTop: 6,
  },
  of: { fontSize: font.body - 1, fontWeight: '600', color: color.onDarkSub },
  sub: {
    fontSize: font.small + 1,
    fontWeight: '600',
    color: color.waterTop,
    marginTop: space.s,
  },
  subDone: { color: color.onDark },
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: color.onDarkTrack,
    borderRadius: radius.pill,
    paddingHorizontal: space.m - 1,
    paddingVertical: space.xs + 3,
    marginTop: space.m,
  },
  chipText: { fontSize: font.small, fontWeight: '600', color: color.onDark },
  toast: {
    position: 'absolute',
    left: space.l + 2,
    right: space.l + 2,
    bottom: space.l,
    backgroundColor: color.surfaceDark,
    borderRadius: radius.button,
    paddingHorizontal: space.l + 4,
    paddingVertical: space.m + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadow.lifted,
  },
  toastText: {
    color: color.onDark,
    fontSize: font.body - 1,
    fontWeight: '600',
  },
  undo: {
    color: color.accentOnDark,
    fontWeight: '800',
    fontSize: font.body - 1,
  },
});
