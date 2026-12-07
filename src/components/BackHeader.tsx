import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { Text } from './Text';

const { color, radius, space, font, shadow } = tokens;

export function BackHeader({
  title,
  onBack,
}: {
  title: string;
  onBack(): void;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        testID="back"
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={onBack}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Text style={styles.chev}>‹</Text>
      </Pressable>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

export function RoundButton({
  label,
  onPress,
  disabled,
  testID,
  accessibilityLabel,
}: {
  label: string;
  onPress(): void;
  disabled?: boolean;
  testID: string;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.back,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.chev}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    marginTop: space.s,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.button,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  chev: {
    fontSize: 22,
    fontWeight: '700',
    color: color.charcoal,
    marginTop: -2,
  },
  title: {
    fontSize: font.title - 2,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
});
