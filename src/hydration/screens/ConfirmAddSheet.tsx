import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { BottleIcon, CupIcon, GlassIcon } from '../../components/icons';
import { Stepper } from '../../components/Stepper';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import { clockTime } from '../components/clockTime';
import type { Unit } from '../types';
import { containerName, formatAmount, presetsFor } from '../units';
import { PrimaryButton } from './settingsControls';

const { radius, space, font } = tokens;
const ICONS = { Cup: CupIcon, Glass: GlassIcon, Bottle: BottleIcon };
const STEP = 15;

interface Props {
  /** Amount being confirmed; null hides the sheet. */
  ml: number | null;
  unit: Unit;
  total: number;
  goal: number;
  now: Date;
  onConfirm(ml: number, at: Date): void;
  onClose(): void;
}

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes();

/**
 * "Add a glass · 250 ml?" — previews where you'll land against today's goal,
 * lets you nudge the time a little earlier, then adds.
 */
export function ConfirmAddSheet({
  ml,
  unit,
  total,
  goal,
  now,
  onConfirm,
  onClose,
}: Props) {
  const styles = useStyles();
  const color = useColors();
  const nowMin = minutesOf(now);
  // null = "now"; otherwise minutes after midnight today.
  const [minute, setMinute] = useState<number | null>(null);
  const shown = useRef<number | null>(ml);
  if (ml !== null) {
    shown.current = ml;
  }
  const amount = shown.current ?? 0;
  const grow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (ml !== null) {
      setMinute(null);
      grow.setValue(0);
      Animated.timing(grow, {
        toValue: 1,
        duration: 650,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [ml, grow]);

  const name = presetsFor(unit).includes(amount)
    ? containerName(amount, unit)
    : 'drink';
  const Icon = ICONS[name as keyof typeof ICONS] ?? GlassIcon;
  const label = formatAmount(amount, unit);
  const after = total + amount;
  const pctNow = goal ? Math.min(1, total / goal) : 0;
  const pctAfter = goal ? Math.min(1, after / goal) : 0;
  const pctText = goal ? Math.round((after / goal) * 100) : 0;

  const at = new Date(now);
  if (minute !== null) {
    at.setHours(Math.floor(minute / 60), minute % 60, 0, 0);
  }
  const current = minute ?? nowMin;
  // Step back 15 minutes, landing on quarter hours (14:02 → 13:45 → 13:30).
  const earlier = () =>
    setMinute(Math.max(0, Math.floor((current - STEP) / STEP) * STEP));
  const later = () => {
    const next = Math.ceil((current + 1) / STEP) * STEP;
    setMinute(next >= nowMin ? null : next);
  };

  return (
    <BottomSheet visible={ml !== null} onClose={onClose}>
      <View style={styles.body}>
        <View style={styles.badge}>
          <Icon size={38} color={color.accentDeep} />
        </View>
        <Text style={styles.title}>
          {`Add a ${name.toLowerCase()} · ${label}?`}
        </Text>
        <Text style={styles.sub}>
          {`You'll be at ${formatAmount(after, unit)} of ${formatAmount(
            goal,
            unit,
          )} (${pctText}%)`}
        </Text>

        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${pctNow * 100}%` }]} />
          <Animated.View
            style={[
              styles.added,
              {
                left: `${pctNow * 100}%`,
                width: grow.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', `${(pctAfter - pctNow) * 100}%`],
                }),
              },
            ]}
          />
        </View>
        <View style={styles.scale}>
          <Text style={styles.scaleText}>{formatAmount(total, unit)}</Text>
          <Text style={[styles.scaleText, styles.scaleAdd]}>{`+${label}`}</Text>
          <Text style={styles.scaleText}>{formatAmount(goal, unit)}</Text>
        </View>

        <View style={styles.stepper}>
          <Stepper
            testID="confirm-time"
            label="Time"
            value={minute === null ? `${clockTime(now)} · now` : clockTime(at)}
            onMinus={earlier}
            onPlus={later}
          />
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            testID="confirm-add"
            title={`Add ${label}`}
            onPress={() => {
              if (ml !== null) {
                onConfirm(ml, minute === null ? new Date(now) : at);
              }
              onClose();
            }}
          />
          <Pressable
            testID="confirm-cancel"
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  body: { alignItems: 'center', gap: space.s + 2, paddingTop: space.xs },
  badge: {
    width: 76,
    height: 76,
    borderRadius: radius.xl,
    backgroundColor: color.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: font.h2 + 2,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.5,
    marginTop: space.xs,
    textAlign: 'center',
  },
  sub: {
    fontSize: font.small + 1,
    fontWeight: '600',
    color: color.muted,
    textAlign: 'center',
  },
  bar: {
    alignSelf: 'stretch',
    height: 10,
    borderRadius: 5,
    backgroundColor: color.track,
    overflow: 'hidden',
    marginTop: space.s,
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: color.accent,
    borderRadius: 5,
  },
  added: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: color.waterTop,
  },
  scale: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scaleText: { fontSize: 11.5, fontWeight: '600', color: color.muted },
  scaleAdd: { color: color.accentDeep, fontWeight: '800' },
  stepper: { alignSelf: 'stretch', marginTop: space.xs },
  actions: { alignSelf: 'stretch', gap: space.xs },
  cancel: { alignItems: 'center', paddingVertical: space.m },
  cancelText: { fontSize: font.body, fontWeight: '700', color: color.muted },
  pressed: { opacity: 0.6 },
}));
