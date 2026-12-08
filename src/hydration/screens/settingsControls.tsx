import React from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Text } from '../../components/Text';
import { useFieldStyle, Stepper } from '../../components/Stepper';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import type { HydrationSettings, ReminderInterval } from '../types';
import { formatNumber, mlToOz } from '../units';

const { radius, space, font } = tokens;

export const GOAL_MIN = 500;
export const GOAL_MAX = 6000;
export const GOAL_STEP = 100;
export const TIME_STEP = 30;
export const LATEST_END = 1410; // 23:30
const INTERVALS: { v: ReminderInterval; label: string }[] = [
  { v: 60, label: '1 h' },
  { v: 90, label: '1.5 h' },
  { v: 120, label: '2 h' },
  { v: 180, label: '3 h' },
];

const pad = (n: number) => String(n).padStart(2, '0');
export const minuteLabel = (m: number) =>
  `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

type Change = (patch: Partial<HydrationSettings>) => void;

export function GoalStepper({
  s,
  onChange,
}: {
  s: HydrationSettings;
  onChange: Change;
}) {
  const value =
    s.unit === 'oz'
      ? `${formatNumber(mlToOz(s.goalMl))} oz`
      : `${formatNumber(s.goalMl)} ml`;
  const step = (d: number) =>
    onChange({ goalMl: clamp(s.goalMl + d, GOAL_MIN, GOAL_MAX) });
  return (
    <Stepper
      testID="goal"
      label="Daily goal"
      value={value}
      onMinus={() => step(-GOAL_STEP)}
      onPlus={() => step(GOAL_STEP)}
    />
  );
}

export function WakingHours({
  s,
  onChange,
}: {
  s: HydrationSettings;
  onChange: Change;
}) {
  return (
    <>
      <Stepper
        testID="start"
        label="Wake up"
        value={minuteLabel(s.wakeStartMin)}
        onMinus={() =>
          onChange({
            wakeStartMin: clamp(s.wakeStartMin - TIME_STEP, 0, LATEST_END),
          })
        }
        onPlus={() =>
          onChange({
            wakeStartMin: clamp(s.wakeStartMin + TIME_STEP, 0, LATEST_END),
          })
        }
      />
      <Stepper
        testID="end"
        label="Bedtime"
        value={minuteLabel(s.wakeEndMin)}
        onMinus={() =>
          onChange({
            wakeEndMin: clamp(s.wakeEndMin - TIME_STEP, TIME_STEP, LATEST_END),
          })
        }
        onPlus={() =>
          onChange({
            wakeEndMin: clamp(s.wakeEndMin + TIME_STEP, TIME_STEP, LATEST_END),
          })
        }
      />
    </>
  );
}

export function UnitToggle({
  s,
  onChange,
}: {
  s: HydrationSettings;
  onChange: Change;
}) {
  const fieldStyle = useFieldStyle().field;
  const styles = useStyles();
  return (
    <View style={fieldStyle}>
      <Text style={styles.label}>Unit</Text>
      <View style={styles.seg}>
        {(['ml', 'oz'] as const).map(u => (
          <Pressable
            key={u}
            testID={`unit-${u}`}
            accessibilityRole="button"
            accessibilityState={{ selected: s.unit === u }}
            onPress={() => onChange({ unit: u })}
            style={[styles.segItem, s.unit === u && styles.segOn]}
          >
            <Text style={[styles.segText, s.unit === u && styles.segTextOn]}>
              {u}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function IntervalChips({
  s,
  onChange,
}: {
  s: HydrationSettings;
  onChange: Change;
}) {
  const fieldStyle = useFieldStyle().field;
  const styles = useStyles();
  return (
    <View style={[fieldStyle, styles.column]}>
      <Text style={styles.label}>Remind me every</Text>
      <View style={styles.chips}>
        {INTERVALS.map(({ v, label }) => (
          <Pressable
            key={v}
            testID={`interval-${v}`}
            accessibilityRole="button"
            accessibilityState={{ selected: s.intervalMin === v }}
            onPress={() => onChange({ intervalMin: v })}
            style={[styles.chip, s.intervalMin === v && styles.chipOn]}
          >
            <Text
              style={[
                styles.chipText,
                s.intervalMin === v && styles.chipTextOn,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function RemindersSwitch({
  s,
  onChange,
}: {
  s: HydrationSettings;
  onChange: Change;
}) {
  const fieldStyle = useFieldStyle().field;
  const styles = useStyles();
  const color = useColors();
  return (
    <View style={fieldStyle}>
      <Text style={styles.label}>Reminders</Text>
      <Switch
        testID="reminders-switch"
        value={s.remindersEnabled}
        onValueChange={v => onChange({ remindersEnabled: v })}
        trackColor={{ true: color.accent, false: color.track }}
        thumbColor={color.onAccent}
      />
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  testID,
}: {
  title: string;
  onPress(): void;
  disabled?: boolean;
  testID: string;
}) {
  const styles = useStyles();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.primary, disabled && styles.primaryDisabled]}
    >
      <Text style={styles.primaryText}>{title}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles(color => ({
  label: { fontSize: font.body - 1, color: color.charcoal },
  column: { flexDirection: 'column', alignItems: 'flex-start', gap: space.s },
  seg: {
    flexDirection: 'row',
    backgroundColor: color.track,
    borderRadius: radius.md,
    padding: 3,
  },
  segItem: {
    paddingHorizontal: space.m + 2,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  segOn: { backgroundColor: color.accent },
  segText: {
    fontSize: font.small + 1,
    fontWeight: '600',
    color: color.charcoal,
  },
  segTextOn: { color: color.onAccent },
  chips: { flexDirection: 'row', gap: space.s },
  chip: {
    backgroundColor: color.card,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: 7,
  },
  chipOn: { backgroundColor: color.accent },
  chipText: {
    fontSize: font.small + 1,
    fontWeight: '600',
    color: color.charcoal,
  },
  chipTextOn: { color: color.onAccent },
  // Brand-green primary action, matching the highlighted quick-add tile.
  primary: {
    backgroundColor: color.accent,
    borderRadius: radius.tile,
    paddingVertical: space.l,
    alignItems: 'center',
    marginTop: space.xs,
    shadowColor: color.accent,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  primaryDisabled: { opacity: 0.45, shadowOpacity: 0, elevation: 0 },
  primaryText: {
    color: color.onAccent,
    fontWeight: '800',
    fontSize: font.body,
  },
}));
