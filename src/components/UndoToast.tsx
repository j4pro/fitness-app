import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { TrashIcon } from './icons';
import { Text } from './Text';

const { radius, space, font, shadow } = tokens;
const AnimatedPath = Animated.createAnimatedComponent(Path);
const CHECK_LEN = 22;

interface Props {
  title: string;
  bottom: number;
  onUndo(): void;
  subtitle?: string;
  /** 0..1 progress after the change, animated from `progressFrom`. */
  progress?: number;
  progressFrom?: number;
  icon?: 'check' | 'trash';
}

/**
 * Dark confirmation bar that springs up from below. For an added drink it
 * draws a check, shows the new progress filling in, and offers Undo.
 */
export function UndoToast({
  title,
  bottom,
  onUndo,
  subtitle,
  progress,
  progressFrom = 0,
  icon,
}: Props) {
  const styles = useStyles();
  const color = useColors();
  const t = useRef(new Animated.Value(0)).current;
  const check = useRef(new Animated.Value(0)).current;
  const fill = useRef(new Animated.Value(progressFrom)).current;

  useEffect(() => {
    t.setValue(0);
    check.setValue(0);
    fill.setValue(progressFrom);
    Animated.parallel([
      Animated.spring(t, {
        toValue: 1,
        damping: 16,
        stiffness: 240,
        useNativeDriver: false,
      }),
      Animated.timing(check, {
        toValue: 1,
        duration: 380,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.timing(fill, {
        toValue: progress ?? 0,
        duration: 700,
        delay: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [t, check, fill, title, progress, progressFrom]);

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
      {icon ? (
        <View
          style={[styles.iconTile, icon === 'trash' && styles.iconTileMuted]}
        >
          {icon === 'check' ? (
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <AnimatedPath
                d="M5 12.5l4.5 4.5L19 7.5"
                fill="none"
                stroke={color.onAccent}
                strokeWidth={2.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${CHECK_LEN} ${CHECK_LEN}`}
                strokeDashoffset={check.interpolate({
                  inputRange: [0, 1],
                  outputRange: [CHECK_LEN, 0],
                })}
              />
            </Svg>
          ) : (
            <TrashIcon size={18} color={color.onDark} />
          )}
        </View>
      ) : null}
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {progress !== undefined ? (
          <View style={styles.track}>
            <Animated.View
              style={[
                styles.fill,
                {
                  width: fill.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                    extrapolate: 'clamp',
                  }),
                },
              ]}
            />
          </View>
        ) : null}
      </View>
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

const useStyles = makeStyles(color => ({
  toast: {
    position: 'absolute',
    left: space.l + 2,
    right: space.l + 2,
    backgroundColor: color.surfaceDark,
    borderRadius: radius.tile,
    paddingHorizontal: space.m + 2,
    paddingVertical: space.m,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    ...shadow.lifted,
  },
  iconTile: {
    width: 38,
    height: 38,
    borderRadius: radius.button,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileMuted: { backgroundColor: color.onDarkTrack },
  text: { flex: 1 },
  title: { color: color.onDark, fontSize: font.body - 1, fontWeight: '800' },
  subtitle: {
    color: color.waterPale,
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: color.onDarkTrack,
    overflow: 'hidden',
    marginTop: 6,
    maxWidth: 170,
  },
  fill: { height: '100%', borderRadius: 2, backgroundColor: color.waterTop },
  undo: {
    color: color.accentOnDark,
    fontWeight: '800',
    fontSize: font.body - 1,
  },
}));
