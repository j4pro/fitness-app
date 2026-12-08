import React from 'react';
import { Pressable, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { ChevronIcon } from './icons';
import { Text } from './Text';

const { radius, space, font, shadow } = tokens;
const SIZE = 40;

export function BackHeader({
  title,
  onBack,
}: {
  title: string;
  onBack(): void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <RoundButton
        testID="back"
        direction="left"
        accessibilityLabel="Back"
        onPress={onBack}
      />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

/** Glass square holding a drawn chevron, used for back and prev/next. */
export function RoundButton({
  direction,
  onPress,
  disabled,
  testID,
  accessibilityLabel,
}: {
  direction: 'left' | 'right';
  onPress(): void;
  disabled?: boolean;
  testID: string;
  accessibilityLabel: string;
}) {
  const styles = useStyles();
  const color = useColors();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <ChevronIcon direction={direction} color={color.charcoal} />
    </Pressable>
  );
}

const useStyles = makeStyles(color => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    marginTop: space.s,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.button,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  title: {
    flex: 1,
    fontSize: font.title - 4,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.6,
  },
  pressed: { opacity: 0.6, transform: [{ scale: 0.95 }] },
  disabled: { opacity: 0.35 },
}));
