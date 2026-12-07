import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import {
  BottleIcon,
  CupIcon,
  GlassIcon,
  PlusIcon,
} from '../../components/icons';
import { tokens } from '../../theme/tokens';
import type { Unit } from '../types';
import { mlToOz, presetsFor } from '../units';

const { color, radius, space, font, shadow } = tokens;
const ICONS = [CupIcon, GlassIcon, BottleIcon];

interface Props {
  unit: Unit;
  onAdd(ml: number): void;
  onCustom(): void;
}

export function QuickAddRow({ unit, onAdd, onCustom }: Props) {
  return (
    <View style={styles.row}>
      {presetsFor(unit).map((ml, i) => {
        const primary = i === 1;
        const Icon = ICONS[i];
        const value = unit === 'oz' ? `${mlToOz(ml)}` : `${ml}`;
        return (
          <Pressable
            key={ml}
            testID={`preset-${ml}`}
            accessibilityRole="button"
            accessibilityLabel={`Add ${value} ${unit}`}
            onPress={() => onAdd(ml)}
            style={({ pressed }) => [
              styles.tile,
              primary ? styles.primary : styles.glass,
              pressed && styles.pressed,
            ]}
          >
            <Icon color={primary ? color.onAccent : color.accent} />
            <Text style={[styles.value, primary && styles.primaryText]}>
              {value}
            </Text>
            <Text style={[styles.unit, primary && styles.primaryUnit]}>
              {unit}
            </Text>
          </Pressable>
        );
      })}
      <Pressable
        testID="custom-amount"
        accessibilityRole="button"
        onPress={onCustom}
        style={({ pressed }) => [
          styles.tile,
          styles.glass,
          pressed && styles.pressed,
        ]}
      >
        <PlusIcon color={color.charcoal} />
        <Text style={styles.value}>Custom</Text>
        <Text style={styles.unit}> </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.s },
  tile: {
    flex: 1,
    borderRadius: radius.tile,
    paddingVertical: space.m,
    alignItems: 'center',
    gap: 3,
  },
  glass: {
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    ...shadow.card,
  },
  primary: {
    backgroundColor: color.accent,
    shadowColor: color.accent,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  pressed: { transform: [{ scale: 0.96 }], opacity: 0.9 },
  value: {
    fontSize: font.body - 1,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: 3,
  },
  primaryText: { color: color.onAccent },
  unit: { fontSize: 10.5, fontWeight: '600', color: color.muted },
  primaryUnit: { color: color.accentSoft },
});
