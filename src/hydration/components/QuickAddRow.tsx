import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '../../theme/tokens';
import type { Unit } from '../types';
import { mlToOz, presetsFor } from '../units';

const { color, radius, space, font } = tokens;

interface Props {
  unit: Unit;
  onAdd(ml: number): void;
  onCustom(): void;
}

export function QuickAddRow({ unit, onAdd, onCustom }: Props) {
  const presets = presetsFor(unit);
  return (
    <View style={styles.row}>
      {presets.map((ml, i) => {
        const primary = i === 1;
        const label = unit === 'oz' ? `${mlToOz(ml)} oz` : `${ml}`;
        return (
          <Pressable
            key={ml}
            testID={`preset-${ml}`}
            accessibilityRole="button"
            accessibilityLabel={`Add ${label}${unit === 'ml' ? ' ml' : ''}`}
            onPress={() => onAdd(ml)}
            style={({ pressed }) => [
              styles.btn,
              primary && styles.primary,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.text, primary && styles.primaryText]}>
              {primary ? `+${label}` : label}
            </Text>
          </Pressable>
        );
      })}
      <Pressable
        testID="custom-amount"
        accessibilityRole="button"
        onPress={onCustom}
        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
      >
        <Text style={styles.text}>Custom</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s },
  btn: {
    flex: 1,
    backgroundColor: color.card,
    borderRadius: radius.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primary: { backgroundColor: color.accent },
  pressed: { opacity: 0.7 },
  text: { fontSize: font.body - 1, fontWeight: '700', color: color.charcoal },
  primaryText: { color: color.onAccent },
});
