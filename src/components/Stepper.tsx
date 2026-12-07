import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { tokens } from '../theme/tokens';

const { color, radius, space, font } = tokens;

interface Props {
  label: string;
  value: string;
  onMinus(): void;
  onPlus(): void;
  testID: string;
}

export function Stepper({ label, value, onMinus, onPlus, testID }: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.controls}>
        <Pressable
          testID={`${testID}-minus`}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={onMinus}
          style={styles.btn}
        >
          <Text style={styles.btnText}>−</Text>
        </Pressable>
        <Text style={styles.value}>{value}</Text>
        <Pressable
          testID={`${testID}-plus`}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={onPlus}
          style={styles.btn}
        >
          <Text style={styles.btnText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export const fieldStyle = StyleSheet.create({
  field: {
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    borderRadius: radius.tile,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
}).field;

const styles = StyleSheet.create({
  field: fieldStyle,
  label: { fontSize: font.body - 1, color: color.charcoal },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 18, fontWeight: '700', color: color.charcoal },
  value: {
    minWidth: 76,
    textAlign: 'center',
    fontSize: font.body,
    fontWeight: '700',
    color: color.charcoal,
  },
});
