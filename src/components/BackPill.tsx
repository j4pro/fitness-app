import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { makeStyles, useColors } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { SpringPressable } from './Animated';
import { ChevronIcon } from './icons';
import { useReducedMotion } from './motion';
import { Text } from './Text';

const { space, font, shadow } = tokens;

/**
 * Glass pill that names where back goes ("‹ Water"). Slides in from the
 * left, and the chevron nudges left on each appearance as a hint.
 */
export function BackPill({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress(): void;
  testID: string;
}) {
  const styles = useStyles();
  const color = useColors();
  const reduced = useReducedMotion();
  const enter = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const nudge = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      enter.setValue(1);
      return;
    }
    enter.setValue(0);
    nudge.setValue(0);
    Animated.sequence([
      Animated.spring(enter, {
        toValue: 1,
        damping: 15,
        stiffness: 200,
        useNativeDriver: true,
      }),
      Animated.timing(nudge, {
        toValue: 1,
        duration: 520,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    ]).start();
  }, [label, reduced, enter, nudge]);

  return (
    <Animated.View
      style={[
        styles.wrap,
        {
          opacity: enter,
          transform: [
            {
              translateX: enter.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <SpringPressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`Back to ${label}`}
        hitSlop={8}
        scaleTo={0.94}
        onPress={onPress}
        style={styles.pill}
      >
        <View style={styles.circle}>
          <Animated.View
            style={{
              transform: [
                {
                  translateX: nudge.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, -3, 0],
                  }),
                },
              ],
            }}
          >
            <ChevronIcon direction="left" size={16} color={color.bgTop} />
          </Animated.View>
        </View>
        <Text style={styles.label}>{label}</Text>
      </SpringPressable>
    </Animated.View>
  );
}

const useStyles = makeStyles(color => ({
  wrap: { alignSelf: 'flex-start' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingLeft: 5,
    paddingRight: space.l,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    ...shadow.card,
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: color.charcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: font.body - 0.5,
    fontWeight: '700',
    color: color.charcoal,
  },
}));
