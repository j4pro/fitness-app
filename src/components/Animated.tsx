import React, { createContext, useContext, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from './motion';

/** False while the splash still covers the app; entrances wait for it. */
export const AppReady = createContext(true);

/** Fades in while rising a few points; `delay` staggers a sequence. */
export function FadeInUp({
  delay = 0,
  distance = 14,
  style,
  testID,
  children,
}: {
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const ready = useContext(AppReady);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ready) {
      return;
    }
    Animated.timing(t, {
      toValue: 1,
      duration: reduced ? 0 : 520,
      delay: reduced ? 0 : delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [t, delay, reduced, ready]);
  return (
    <Animated.View
      testID={testID}
      style={[
        style,
        {
          opacity: t,
          transform: [
            {
              translateY: t.interpolate({
                inputRange: [0, 1],
                outputRange: [distance, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Pressable that squashes slightly on touch and springs back. */
export function SpringPressable({
  style,
  outerStyle,
  children,
  scaleTo = 0.94,
  ...rest
}: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Layout for the touch area itself (e.g. flex: 1 in a row). */
  outerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children: React.ReactNode;
}) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    Animated.spring(s, {
      toValue: v,
      damping: 14,
      stiffness: 320,
      mass: 0.6,
      useNativeDriver: true,
    }).start();
  return (
    <Pressable
      {...rest}
      style={outerStyle}
      onPressIn={e => {
        to(scaleTo);
        rest.onPressIn?.(e);
      }}
      onPressOut={e => {
        to(1);
        rest.onPressOut?.(e);
      }}
    >
      <Animated.View style={[style, { transform: [{ scale: s }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
