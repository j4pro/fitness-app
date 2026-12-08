import React, { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { Stepper } from '../../components/Stepper';
import { fontFamilyFor, Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import { keyToDate } from '../history';
import type { Unit } from '../types';
import { mlToOz, presetsFor } from '../units';
import { parseCustomAmount } from './CustomAmountSheet';
import { minuteLabel, PrimaryButton } from './settingsControls';

const { radius, space, font } = tokens;
const STEP = 15;
const DEFAULT_MIN = 12 * 60;

interface Props {
  visible: boolean;
  dayKey: string;
  unit: Unit;
  onAdd(ml: number, at: Date): void;
  onClose(): void;
}

/** Log a drink you forgot, on a chosen day at a chosen time. */
export function AddPastDrinkSheet({
  visible,
  dayKey,
  unit,
  onAdd,
  onClose,
}: Props) {
  const styles = useStyles();
  const color = useColors();
  const [preset, setPreset] = useState<number | null>(null);
  const [custom, setCustom] = useState('');
  const [minute, setMinute] = useState(DEFAULT_MIN);
  useEffect(() => {
    if (visible) {
      setPreset(null);
      setCustom('');
      setMinute(DEFAULT_MIN);
    }
  }, [visible]);

  const ml = custom ? parseCustomAmount(custom, unit) : preset;
  const step = (d: number) =>
    setMinute(m => Math.min(24 * 60 - STEP, Math.max(0, m + d)));

  return (
    <BottomSheet visible={visible} title="Add a drink" onClose={onClose}>
      <View style={styles.row}>
        {presetsFor(unit).map(p => {
          const on = preset === p && !custom;
          return (
            <Pressable
              key={p}
              testID={`past-preset-${p}`}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setPreset(p);
                setCustom('');
              }}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>
                {unit === 'oz' ? `${mlToOz(p)} oz` : `${p} ml`}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        testID="past-custom"
        value={custom}
        onChangeText={setCustom}
        keyboardType="decimal-pad"
        placeholder={`Other amount (${unit})`}
        placeholderTextColor={color.muted}
        style={styles.input}
      />
      <Stepper
        testID="past-time"
        label="Time"
        value={minuteLabel(minute)}
        onMinus={() => step(-STEP)}
        onPlus={() => step(STEP)}
      />
      <PrimaryButton
        testID="past-save"
        title="Add drink"
        disabled={ml === null}
        onPress={() => {
          if (ml !== null) {
            const at = keyToDate(dayKey);
            at.setHours(Math.floor(minute / 60), minute % 60);
            onAdd(ml, at);
            onClose();
          }
        }}
      />
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  row: { flexDirection: 'row', gap: space.s },
  chip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.m,
    borderRadius: radius.button,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  chipOn: { backgroundColor: color.accent },
  chipText: {
    fontSize: font.body - 1,
    fontWeight: '700',
    color: color.charcoal,
  },
  chipTextOn: { color: color.onAccent },
  input: {
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    borderRadius: radius.button,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    fontSize: font.body,
    fontFamily: fontFamilyFor('600'),
    color: color.charcoal,
  },
}));
