import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet } from 'react-native';
import { tokens } from '../theme/tokens';
import { Text } from './Text';

const { color, radius, space, font, shadow } = tokens;

interface Props {
  message: string;
  bottom: number;
  onUndo(): void;
}

/** Dark "Added 250 ml · Undo" bar that springs up from below. */
export function UndoToast({ message, bottom, onUndo }: Props) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    t.setValue(0);
    Animated.spring(t, {
      toValue: 1,
      damping: 16,
      stiffness: 240,
      useNativeDriver: true,
    }).start();
  }, [t, message]);
  return (
    <Animated.View
      style={[
        styles.toast,
        {
          bottom,
          opacity: t,
          transform: [
            {
              translateY: t.interpolate({
                inputRange: [0, 1],
                outputRange: [24, 0],
              }),
            },
            {
              scale: t.interpolate({
                inputRange: [0, 1],
                outputRange: [0.96, 1],
              }),
            },
          ],
        },
      ]}
    >
      <Text style={styles.text}>{message}</Text>
      <Pressable
        testID="undo"
        accessibilityRole="button"
        hitSlop={10}
        onPress={onUndo}
      >
        <Text style={styles.undo}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: space.l + 2,
    right: space.l + 2,
    backgroundColor: color.surfaceDark,
    borderRadius: radius.button,
    paddingHorizontal: space.l + 4,
    paddingVertical: space.m + 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadow.lifted,
  },
  text: { color: color.onDark, fontSize: font.body - 1, fontWeight: '600' },
  undo: {
    color: color.accentOnDark,
    fontWeight: '800',
    fontSize: font.body - 1,
  },
});
