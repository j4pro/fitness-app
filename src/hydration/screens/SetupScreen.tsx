import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { FadeInUp } from '../../components/Animated';
import { Glass } from '../../components/Glass';
import { DropIcon } from '../../components/icons';
import { useReducedMotion } from '../../components/motion';
import { ScreenBackground } from '../../components/ScreenBackground';
import { SvgFill } from '../../components/SvgFill';
import { Text } from '../../components/Text';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import { useHydration } from '../useHydration';
import type { HydrationSettings } from '../types';
import {
  GoalStepper,
  PrimaryButton,
  RemindersSwitch,
  WakingHours,
} from './settingsControls';
import { validateSettings } from './HydrationSettingsSheet';

const { radius, space, font, shadow } = tokens;
const STAGGER = 90;

/** Dark brand tile with a gently bobbing drop and a slow ripple. */
function BobbingDrop() {
  const styles = useStyles();
  const color = useColors();
  const reduced = useReducedMotion();
  const bob = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      return;
    }
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(bob, {
            toValue: 1,
            duration: 1400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(bob, {
            toValue: 0,
            duration: 1400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
      Animated.loop(
        Animated.timing(ripple, {
          toValue: 1,
          duration: 2400,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    ];
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, [reduced, bob, ripple]);

  return (
    <View style={styles.badgeWrap}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ripple,
          {
            opacity: ripple.interpolate({
              inputRange: [0, 1],
              outputRange: [0.45, 0],
            }),
            transform: [
              {
                scale: ripple.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.6],
                }),
              },
            ],
          },
        ]}
      />
      <View style={styles.badge}>
        <SvgFill>
          <Defs>
            <LinearGradient id="setupTile" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={color.heroTop} />
              <Stop offset="1" stopColor={color.heroBottom} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#setupTile)" />
        </SvgFill>
        <Animated.View
          style={{
            transform: [
              {
                translateY: bob.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-3, 3],
                }),
              },
            ],
          }}
        >
          <DropIcon size={30} color={color.waterTop} />
        </Animated.View>
      </View>
    </View>
  );
}

export function SetupScreen() {
  const styles = useStyles();
  const h = useHydration();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<HydrationSettings>(h.settings);
  const change = (patch: Partial<HydrationSettings>) =>
    setDraft(d => ({ ...d, ...patch }));
  const error = validateSettings(draft);

  const start = async () => {
    await h.updateSettings({ ...draft, setupDone: true });
    if (draft.remindersEnabled) {
      await h.requestPermission();
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.xl,
            paddingBottom: insets.bottom + space.xl,
          },
        ]}
      >
        <FadeInUp delay={0}>
          <BobbingDrop />
        </FadeInUp>
        <FadeInUp delay={STAGGER}>
          <Text style={styles.kicker}>WELCOME TO GAINLY</Text>
          <Text style={styles.title}>Let's set your daily goal</Text>
        </FadeInUp>
        <FadeInUp delay={STAGGER * 2}>
          <Text style={styles.sub}>
            Gainly reminds you to drink during your waking hours and tells you
            how much is left.
          </Text>
        </FadeInUp>
        <FadeInUp delay={STAGGER * 3}>
          <Glass style={styles.card}>
            <GoalStepper s={draft} onChange={change} />
            <WakingHours s={draft} onChange={change} />
            <RemindersSwitch s={draft} onChange={change} />
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </Glass>
        </FadeInUp>
        <FadeInUp delay={STAGGER * 4}>
          <PrimaryButton
            testID="setup-start"
            title="Start"
            disabled={!!error}
            onPress={start}
          />
        </FadeInUp>
      </ScrollView>
    </View>
  );
}

const BADGE = 68;

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 4, gap: space.l },
  badgeWrap: { width: BADGE, height: BADGE },
  ripple: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: BADGE,
    height: BADGE,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: color.accentOnDark,
  },
  badge: {
    width: BADGE,
    height: BADGE,
    borderRadius: radius.xl,
    backgroundColor: color.heroBottom,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lifted,
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: color.accentDeep,
    marginBottom: space.xs + 2,
  },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
  },
  sub: { fontSize: font.body, color: color.muted, lineHeight: 22 },
  card: { padding: space.m, gap: space.s },
  error: { color: color.danger, fontSize: font.small + 1 },
}));
