import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { makeStyles, useColors } from '../theme/theme';
import { Text } from './Text';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export const LOGO_SIZE = 112;
const ARC_LEN = 140; // a little over the arc's real length, so it fully hides
const BAR_LEN = 26;
const ARC = 'M67 33 A24 24 0 1 0 74 51';
const BAR = { x1: '48', y1: '51', x2: '74', y2: '51' };
const INTRO_MS = 1550;
const FADE_MS = 350;
const QUICK_MS = 200;

// Feature colours orbit the logo: everything Gainly tracks, coming together.
const FEATURES = [
  { word: 'Hydrate', color: '#5FD39A' },
  { word: 'Move', color: '#FFC27A' },
  { word: 'Burn', color: '#FF9C7A' },
  { word: 'Fuel', color: '#B9D46B' },
  { word: 'Rest', color: '#A7AEF5' },
];
const ORBIT = 280;
const RING_GAP = 13;
const RING_0 = LOGO_SIZE / 2 + 20;

interface Props {
  onDone(): void;
  /** Resolves true when the app was opened by tapping a reminder. */
  openedFromNotification(): Promise<boolean>;
}

/**
 * Animated brand intro. Its first frame matches the native launch screen
 * (logo centred on brandDark), so the hand-off is seamless.
 */
export function SplashIntro({ onDone, openedFromNotification }: Props) {
  const styles = useStyles();
  const color = useColors();
  const t = useRef(new Animated.Value(0)).current; // 0..1 intro progress
  const fade = useRef(new Animated.Value(1)).current;
  const done = useRef(false);
  // After the intro, swap to a static logo so nothing can reset mid-fade.
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const finish = (delay: number) => {
      Animated.timing(fade, {
        toValue: 0,
        duration: FADE_MS,
        delay,
        useNativeDriver: false,
      }).start(() => {
        if (!done.current) {
          done.current = true;
          onDone();
        }
      });
    };
    let cancelled = false;
    openedFromNotification()
      .catch(() => false)
      .then(fromReminder => {
        if (cancelled) {
          return;
        }
        if (fromReminder) {
          setDrawn(true);
          finish(QUICK_MS - FADE_MS < 0 ? 0 : QUICK_MS - FADE_MS);
          return;
        }
        Animated.timing(t, {
          toValue: 1,
          duration: INTRO_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start(() => {
          setDrawn(true);
          finish(250);
        });
      });
    return () => {
      cancelled = true;
    };
  }, [t, fade, onDone, openedFromNotification]);

  const at = (input: number[], output: number[]) =>
    t.interpolate({
      inputRange: input,
      outputRange: output,
      extrapolate: 'clamp',
    });

  const scale = at([0, 0.12, 0.32, 0.45], [1, 0.92, 1.04, 1]);
  const arcOffset = at([0, 0.04, 0.38], [0, ARC_LEN, 0]);
  const barOffset = at([0, 0.04, 0.3, 0.46], [0, BAR_LEN, BAR_LEN, 0]);
  const plateH = at([0, 0.04, 0.42, 0.5, 0.56], [22, 0, 0, 25, 22]);
  const plateY = Animated.subtract(51, Animated.divide(plateH, 2));
  const glow = at([0, 0.2, 0.55], [0, 0, 1]);
  const wordY = at([0.35, 0.6], [12, 0]);
  const wordO = at([0.35, 0.6], [0, 1]);
  const zoom = fade.interpolate({ inputRange: [0, 1], outputRange: [1.18, 1] });
  const ringsO = at([0, 0.05, 0.8, 1], [1, 1, 1, 0.55]);

  return (
    <Animated.View
      testID="splash"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="splashGlow" cx="50%" cy="46%" r="45%">
              <Stop
                offset="0"
                stopColor={color.accentOnDark}
                stopOpacity={0.28}
              />
              <Stop offset="1" stopColor={color.accentOnDark} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#splashGlow)" />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.center,
          { opacity: ringsO, transform: [{ scale: zoom }] },
        ]}
      >
        <Svg width={ORBIT} height={ORBIT}>
          {FEATURES.map((f, i) => {
            const r = RING_0 + i * RING_GAP;
            const c = 2 * Math.PI * r;
            const start = 0.06 + i * 0.07;
            return (
              <React.Fragment key={f.word}>
                <Circle
                  cx={ORBIT / 2}
                  cy={ORBIT / 2}
                  r={r}
                  stroke={f.color}
                  strokeOpacity={0.12}
                  strokeWidth={3}
                  fill="none"
                />
                <AnimatedCircle
                  testID="splash-ring"
                  cx={ORBIT / 2}
                  cy={ORBIT / 2}
                  r={r}
                  stroke={f.color}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${c} ${c}`}
                  strokeDashoffset={at(
                    [start, start + 0.42],
                    [c, c * (0.25 + i * 0.1)],
                  )}
                  transform={`rotate(${-90 + i * 40} ${ORBIT / 2} ${
                    ORBIT / 2
                  })`}
                />
              </React.Fragment>
            );
          })}
        </Svg>
      </Animated.View>

      <Animated.View style={[styles.center, { transform: [{ scale: zoom }] }]}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Svg width={LOGO_SIZE} height={LOGO_SIZE} viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="splashTile" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={color.charcoalSoft} />
                <Stop offset="1" stopColor={color.ink} />
              </LinearGradient>
            </Defs>
            <Rect width="100" height="100" rx="24" fill="url(#splashTile)" />
            {drawn ? (
              <>
                <Path
                  testID="splash-arc"
                  d={ARC}
                  fill="none"
                  stroke={color.onDark}
                  strokeWidth={10}
                  strokeLinecap="round"
                />
                <Line
                  {...BAR}
                  stroke={color.onDark}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
                <Rect
                  testID="splash-plate-left"
                  x="42"
                  y="40"
                  width="9"
                  height={22}
                  rx="3"
                  fill={color.accentOnDark}
                />
                <Rect
                  x="70"
                  y="40"
                  width="9"
                  height={22}
                  rx="3"
                  fill={color.accentOnDark}
                />
              </>
            ) : (
              <>
                <AnimatedPath
                  testID="splash-arc"
                  d={ARC}
                  fill="none"
                  stroke={color.onDark}
                  strokeWidth={10}
                  strokeLinecap="round"
                  strokeDasharray={`${ARC_LEN} ${ARC_LEN}`}
                  strokeDashoffset={arcOffset}
                />
                <AnimatedLine
                  {...BAR}
                  stroke={color.onDark}
                  strokeWidth={6}
                  strokeLinecap="round"
                  strokeDasharray={`${BAR_LEN} ${BAR_LEN}`}
                  strokeDashoffset={barOffset}
                />
                <AnimatedRect
                  x="42"
                  y={plateY}
                  width="9"
                  height={plateH}
                  rx="3"
                  fill={color.accentOnDark}
                />
                <AnimatedRect
                  x="70"
                  y={plateY}
                  width="9"
                  height={plateH}
                  rx="3"
                  fill={color.accentOnDark}
                />
              </>
            )}
          </Svg>
        </Animated.View>
      </Animated.View>

      <Animated.View
        style={[
          styles.words,
          { opacity: wordO, transform: [{ translateY: wordY }] },
        ]}
      >
        <Text style={styles.word}>Gainly</Text>
        <View style={styles.tagRow}>
          {FEATURES.map((f, i) => (
            <Animated.View
              key={f.word}
              style={{
                opacity: at([0.5 + i * 0.06, 0.62 + i * 0.06], [0, 1]),
                transform: [
                  { translateY: at([0.5 + i * 0.06, 0.62 + i * 0.06], [6, 0]) },
                ],
              }}
            >
              <Text style={[styles.tag, { color: f.color }]}>{f.word}</Text>
            </Animated.View>
          ))}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const useStyles = makeStyles(color => ({
  root: { backgroundColor: color.brandDark, zIndex: 100 },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  words: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    marginTop: ORBIT / 2 + 8,
    alignItems: 'center',
  },
  word: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
    color: color.onDark,
  },
  tagRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  tag: { fontSize: 14, fontWeight: '700', letterSpacing: 0.3 },
}));
