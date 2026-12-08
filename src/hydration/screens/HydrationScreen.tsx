import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { SvgFill } from '../../components/SvgFill';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { greeting } from '../../components/greeting';
import { BellIcon, SlidersIcon } from '../../components/icons';
import { ScreenBackground } from '../../components/ScreenBackground';
import { UndoToast } from '../../components/UndoToast';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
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
import { ConfirmAddSheet } from './ConfirmAddSheet';
import { CustomAmountSheet } from './CustomAmountSheet';
import { HydrationSettingsSheet } from './HydrationSettingsSheet';

const { radius, space, font, shadow } = tokens;
const UNDO_MS = 6000;

export type HydrationSheet = 'settings' | 'custom' | null;

interface Props {
  onOpenHistory?(range?: 'week' | 'month'): void;
  onOpenDay?(key: string): void;
}

export function HydrationScreen({ onOpenHistory, onOpenDay }: Props = {}) {
  const styles = useStyles();
  const color = useColors();
  const h = useHydration();
  const { now } = useHydrationDeps();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<HydrationSheet>(null);
  const [toast, setToast] = useState<{
    title: string;
    subtitle?: string;
    progress?: number;
    progressFrom?: number;
    icon?: 'check' | 'trash';
    undo(): Promise<void>;
  } | null>(null);
  const [editing, setEditing] = useState<DrinkLog | null>(null);
  // Quick-add amount awaiting confirmation.
  const [confirmMl, setConfirmMl] = useState<number | null>(null);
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

  // Log, then show the rich confirmation with the new progress.
  const addAndConfirm = async (ml: number, at?: Date) => {
    const before = h.goal ? h.total / h.goal : 0;
    const after = h.goal ? (h.total + ml) / h.goal : 0;
    await (at ? h.addAt(ml, at) : h.add(ml));
    setToast({
      title: `+${formatAmount(ml, unit)} added`,
      subtitle: `${Math.round(after * 100)}% of today's goal`,
      progress: Math.min(1, after),
      progressFrom: Math.min(1, before),
      icon: 'check',
      undo: h.undoLast,
    });
  };

  const remove = async (log: DrinkLog) => {
    await h.remove(log.id);
    setToast({
      title: `Deleted ${formatAmount(log.ml, unit)}`,
      icon: 'trash',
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
          onOpenHistory={() => onOpenHistory?.('week')}
        />

        {h.settings.remindersEnabled && h.permission === 'denied' ? (
          <PermissionBanner />
        ) : null}

        <View style={styles.hero}>
          <SvgFill>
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
          </SvgFill>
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
          onAdd={setConfirmMl}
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
        <UndoToast
          title={toast.title}
          subtitle={toast.subtitle}
          progress={toast.progress}
          progressFrom={toast.progressFrom}
          icon={toast.icon}
          bottom={insets.bottom + 64}
          onUndo={async () => {
            const { undo } = toast;
            setToast(null);
            await undo();
          }}
        />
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
      <ConfirmAddSheet
        ml={confirmMl}
        unit={unit}
        total={h.total}
        goal={h.goal}
        now={now()}
        onConfirm={(ml, at) => addAndConfirm(ml, at)}
        onClose={() => setConfirmMl(null)}
      />
      <CustomAmountSheet
        visible={sheet === 'custom'}
        unit={unit}
        onAdd={ml => addAndConfirm(ml)}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

const useStyles = makeStyles(color => ({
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
    backgroundColor: color.heroBottom,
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
}));
