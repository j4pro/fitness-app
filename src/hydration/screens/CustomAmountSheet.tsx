import React, { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { fontFamilyFor, Text } from '../../components/Text';
import { BottomSheet } from '../../components/BottomSheet';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import type { Unit } from '../types';
import { mlToOz, ozToMl } from '../units';
import { PrimaryButton } from './settingsControls';

const { radius, space, font } = tokens;
export const CUSTOM_MIN_ML = 10;
export const CUSTOM_MAX_ML = 2000;

interface Props {
  visible: boolean;
  unit: Unit;
  onAdd(ml: number): void;
  onClose(): void;
  /** Editing an existing drink: prefill and relabel. */
  initialMl?: number;
  title?: string;
  actionLabel?: string;
}

export function parseCustomAmount(text: string, unit: Unit): number | null {
  if (!/^\d+(\.\d+)?$/.test(text.trim())) {
    return null;
  }
  const n = Number(text);
  const ml = unit === 'oz' ? ozToMl(n) : Math.round(n);
  return ml >= CUSTOM_MIN_ML && ml <= CUSTOM_MAX_ML ? ml : null;
}

export function CustomAmountSheet({
  visible,
  unit,
  onAdd,
  onClose,
  initialMl,
  title = 'Custom amount',
  actionLabel = 'Add',
}: Props) {
  const styles = useStyles();
  const color = useColors();
  const [text, setText] = useState('');
  useEffect(() => {
    if (visible) {
      setText(
        initialMl === undefined
          ? ''
          : String(unit === 'oz' ? mlToOz(initialMl) : initialMl),
      );
    }
  }, [visible, initialMl, unit]);
  const ml = parseCustomAmount(text, unit);
  const range =
    unit === 'oz'
      ? `${mlToOz(CUSTOM_MIN_ML) || 1}–${mlToOz(CUSTOM_MAX_ML)} oz`
      : `${CUSTOM_MIN_ML}–${CUSTOM_MAX_ML} ml`;

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      <View style={styles.field}>
        <TextInput
          testID="custom-input"
          value={text}
          onChangeText={setText}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={color.muted}
          autoFocus
          style={styles.input}
          accessibilityLabel={`Amount in ${unit}`}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <Text style={styles.hint}>{`Between ${range}`}</Text>
      <PrimaryButton
        testID="custom-add"
        title={actionLabel}
        disabled={ml === null}
        onPress={() => {
          if (ml !== null) {
            onAdd(ml);
            onClose();
          }
        }}
      />
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  field: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    borderRadius: radius.button,
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    gap: space.s,
  },
  input: {
    flex: 1,
    fontSize: 34,
    fontFamily: fontFamilyFor('800'),
    color: color.charcoal,
  },
  unit: { fontSize: font.h2, fontWeight: '700', color: color.muted },
  hint: { fontSize: font.small + 1, color: color.muted },
}));
