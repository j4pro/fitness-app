import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellIcon, DropIcon, SlidersIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { PermissionBanner } from '../components/PermissionBanner';
import { ProgressRing } from '../components/ProgressRing';
import { QuickAddRow } from '../components/QuickAddRow';
import { clockTime, TodayList } from '../components/TodayList';
import { WeekStrip } from '../components/WeekStrip';
import { atMinute } from '../day';
import { useHydrationDeps } from '../HydrationContext';
import type { DrinkLog } from '../types';
import { useHydration } from '../useHydration';
import { formatAmount, formatDuration, formatNumber, mlToOz } from '../units';
import { CustomAmountSheet } from './CustomAmountSheet';
import { HydrationSettingsSheet } from './HydrationSettingsSheet';

const { color, radius, space, font } = tokens;
const UNDO_MS = 6000;

export type HydrationSheet = 'settings' | 'custom' | null;

export function HydrationScreen() {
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
  const subline =
    h.remaining === 0
      ? 'Goal reached 🎉'
      : minsLeft > 0
      ? `${formatAmount(h.remaining, unit)} to go · ${formatDuration(
          minsLeft,
        )} left today`
      : `${formatAmount(h.remaining, unit)} to go today`;
  const shown = (ml: number) => formatNumber(unit === 'oz' ? mlToOz(ml) : ml);

  return (
    <View testID="hydration-screen" style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.m },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Hydration</Text>
          <Pressable
            testID="open-settings"
            accessibilityRole="button"
            accessibilityLabel="Hydration settings"
            onPress={() => setSheet('settings')}
            style={styles.round}
          >
            <SlidersIcon color={color.charcoal} />
          </Pressable>
        </View>

        <WeekStrip days={h.week} />

        {h.settings.remindersEnabled && h.permission === 'denied' ? (
          <PermissionBanner />
        ) : null}

        <View style={styles.hero}>
          <ProgressRing progress={h.goal ? h.total / h.goal : 0}>
            <DropIcon size={20} color={color.accentOnDark} />
            <Text style={styles.big}>{shown(h.total)}</Text>
            <Text style={styles.of}>{`of ${shown(h.goal)} ${unit}`}</Text>
          </ProgressRing>
          <Text style={[styles.sub, h.remaining > 0 && styles.subAccent]}>
            {subline}
          </Text>
          {h.nextReminderAt ? (
            <View style={styles.pill}>
              <BellIcon color={color.onDarkMuted} />
              <Text style={styles.pillText}>{`Next reminder ${clockTime(
                h.nextReminderAt,
              )}`}</Text>
            </View>
          ) : null}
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
      </ScrollView>

      {toast ? (
        <View style={styles.toast}>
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
    paddingHorizontal: space.l + 4,
    paddingBottom: space.xl,
    gap: space.l,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.5,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: color.surfaceDark,
    borderRadius: radius.card + 2,
    padding: space.l + 4,
    alignItems: 'center',
    gap: space.m,
  },
  big: {
    fontSize: 34,
    fontWeight: '800',
    color: color.onDark,
    letterSpacing: -0.5,
  },
  of: { fontSize: font.small + 1, color: color.onDarkMuted },
  sub: { fontSize: font.body - 1, fontWeight: '600', color: color.onDark },
  subAccent: { color: color.accentOnDark },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    backgroundColor: color.onDarkTrack,
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: space.xs + 3,
  },
  pillText: { fontSize: font.small, color: color.track },
  toast: {
    position: 'absolute',
    left: space.l + 4,
    right: space.l + 4,
    bottom: space.l,
    backgroundColor: color.surfaceDark,
    borderRadius: radius.pill,
    paddingHorizontal: space.l + 4,
    paddingVertical: space.m + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toastText: { color: color.onDark, fontSize: font.body - 1 },
  undo: {
    color: color.accentOnDark,
    fontWeight: '700',
    fontSize: font.body - 1,
  },
});
