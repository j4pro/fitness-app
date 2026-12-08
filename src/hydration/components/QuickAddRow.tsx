import React from 'react';
import { View } from 'react-native';
import { SpringPressable } from '../../components/Animated';
import { Text } from '../../components/Text';
import {
  BottleIcon,
  CupIcon,
  GlassIcon,
  PlusIcon,
} from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors, useScheme } from '../../theme/theme';
import { GradientFill } from '../../components/GradientFill';
import type { Unit } from '../types';
import { mlToOz, presetsFor } from '../units';

const { radius, space, font, shadow } = tokens;
const ICONS = [CupIcon, GlassIcon, BottleIcon];

interface Props {
  unit: Unit;
  onAdd(ml: number): void;
  onCustom(): void;
}

export function QuickAddRow({ unit, onAdd, onCustom }: Props) {
  const styles = useStyles();
  const color = useColors();
  const scheme = useScheme();
  return (
    <View style={styles.row}>
      {presetsFor(unit).map((ml, i) => {
        const primary = i === 1;
        const Icon = ICONS[i];
        const value = unit === 'oz' ? `${mlToOz(ml)}` : `${ml}`;
        return (
          <SpringPressable
            key={ml}
            testID={`preset-${ml}`}
            accessibilityRole="button"
            accessibilityLabel={`Add ${value} ${unit}`}
            onPress={() => onAdd(ml)}
            outerStyle={styles.cell}
            style={[styles.tile, primary ? styles.primary : styles.glass]}
          >
            {primary ? (
              <GradientFill
                id={`qa-${scheme}`}
                from={color.heroTop}
                to={color.heroBottom}
                radius={radius.tile}
              />
            ) : null}
            <Icon color={primary ? color.onAccent : color.accent} />
            <Text style={[styles.value, primary && styles.primaryText]}>
              {value}
            </Text>
            <Text style={[styles.unit, primary && styles.primaryUnit]}>
              {unit}
            </Text>
          </SpringPressable>
        );
      })}
      <SpringPressable
        testID="custom-amount"
        accessibilityRole="button"
        onPress={onCustom}
        outerStyle={styles.cell}
        style={[styles.tile, styles.glass]}
      >
        <PlusIcon color={color.charcoal} />
        <Text style={styles.value}>Custom</Text>
        <Text style={styles.unit}> </Text>
      </SpringPressable>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  row: { flexDirection: 'row', gap: space.s },
  cell: { flex: 1 },
  tile: {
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
    backgroundColor: color.heroBottom,
    shadowColor: color.heroBottom,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  value: {
    fontSize: font.body - 1,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: 3,
  },
  primaryText: { color: color.onAccent },
  unit: { fontSize: 10.5, fontWeight: '600', color: color.muted },
  primaryUnit: { color: color.onAccentSub },
}));
