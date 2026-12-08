import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { makeStyles, useColors } from '../theme/theme';
import { useReducedMotion } from './motion';
import { Text } from './Text';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedRect = Animated.createAnimatedComponent(Rect);

export const LOGO_SIZE = 112;
const ARC_LEN = 140; // a little over the arc's real length, so it fully hides
const BAR_LEN = 26;
const ARC = 'M67 33 A24 24 0 1 0 74 51';
const BAR = { x1: '48', y1: '51', x2: '74', y2: '51' };
const INTRO_MS = 1700;
const FADE_MS = 420;
const QUICK_MS = 200;
const QUICK_FADE_MS = 180;
const WORD = 'Gainly';

// Everything Gainly tracks, in its own colour.
const FEATURES = [
  { word: 'Hydrate', color: '#5FD39A' },
  { word: 'Move', color: '#FFC27A' },
  { word: 'Burn', color: '#FF9C7A' },
  { word: 'Fuel', color: '#B9D46B' },
  { word: 'Rest', color: '#A7AEF5' },
];
// Three sparks per feature, evenly around the logo.
const SPARKS = Array.from({ length: 15 }, (_, i) => ({
  color: FEATURES[i % 5].color,
  angle: (i / 15) * Math.PI * 2 - Math.PI / 2,
  dist: 118 + (i % 3) * 26,
  size: 5 + (i % 3) * 2,
}));
const AURORA = [
  { color: '#2FB57A', size: 420, x: -70, y: -120, dx: 40, dy: 30 },
  { color: '#F08A3E', size: 340, x: 90, y: 80, dx: -36, dy: -24 },
  { color: '#5A61C4', size: 380, x: -60, y: 140, dx: 30, dy: -40 },
];

interface Props {
  onDone(): void;
  /** Resolves true when the app was opened by tapping a reminder. */
  openedFromNotification(): Promise<boolean>;
}

/** One soft, drifting colour glow of the aurora behind the logo. */
function Glow({
  g,
  drift,
}: {
  g: (typeof AURORA)[number];
  drift: Animated.Value;
}) {
  const id = `aur${g.color.slice(1)}`;
  return (
    <Animated.View
      style={[
        styles.glow,
        {
          width: g.size,
          height: g.size,
          marginLeft: -g.size / 2 + g.x,
          marginTop: -g.size / 2 + g.y,
          transform: [
            {
              translateX: drift.interpolate({
                inputRange: [0, 1],
                outputRange: [0, g.dx],
              }),
            },
            {
              translateY: drift.interpolate({
                inputRange: [0, 1],
                outputRange: [0, g.dy],
              }),
            },
            {
              scale: drift.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.12],
              }),
            },
          ],
        },
      ]}
    >
      <Svg width={g.size} height={g.size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={g.color} stopOpacity={0.55} />
            <Stop offset="1" stopColor={g.color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Animated brand intro. Its first frame matches the native launch screen
 * (logo centred on brandDark), so the hand-off is seamless. The G draws
 * itself, bursts with sparks in every feature colour over a drifting aurora,
 * the wordmark springs up letter by letter, then the logo zooms into the app.
 */
export function SplashIntro({ onDone, openedFromNotification }: Props) {
  const s = useStyles();
  const color = useColors();
  const reduced = useReducedMotion();
  const t = useRef(new Animated.Value(0)).current; // 0..1 intro progress
  const fade = useRef(new Animated.Value(1)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const done = useRef(false);
  // After the intro, swap to a static logo so nothing can reset mid-fade.
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    if (reduced) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [drift, reduced]);

  useEffect(() => {
    const finish = (delay: number, duration = FADE_MS) => {
      Animated.timing(fade, {
        toValue: 0,
        duration,
        delay,
        easing: Easing.in(Easing.cubic),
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
        if (fromReminder || reduced) {
          setDrawn(true);
          t.setValue(1);
          finish(fromReminder ? 0 : QUICK_MS, QUICK_FADE_MS);
          return;
        }
        Animated.timing(t, {
          toValue: 1,
          duration: INTRO_MS,
          easing: Easing.linear,
          useNativeDriver: false,
        }).start(() => {
          setDrawn(true);
          finish(180);
        });
      });
    return () => {
      cancelled = true;
    };
  }, [t, fade, onDone, openedFromNotification, reduced]);

  const at = (input: number[], output: number[]) =>
    t.interpolate({
      inputRange: input,
      outputRange: output,
      extrapolate: 'clamp',
    });

  // Logo drawing (0–0.45)
  const pop = at([0, 0.1, 0.4, 0.47, 0.55], [1, 0.9, 0.95, 1.1, 1]);
  const arcOffset = at([0, 0.04, 0.34], [0, ARC_LEN, 0]);
  const barOffset = at([0, 0.04, 0.26, 0.4], [0, BAR_LEN, BAR_LEN, 0]);
  const plateH = at([0, 0.04, 0.38, 0.46, 0.52], [22, 0, 0, 26, 22]);
  const plateY = Animated.subtract(51, Animated.divide(plateH, 2));
  // Burst (0.42–0.85)
  const wave1 = at([0.42, 0.78], [0.7, 3.4]);
  const wave1O = at([0.42, 0.46, 0.78], [0, 0.85, 0]);
  const wave2 = at([0.5, 0.9], [0.7, 4.2]);
  const wave2O = at([0.5, 0.54, 0.9], [0, 0.5, 0]);
  const sparkT = at([0.43, 0.78], [0, 1]);
  const sparkO = at([0.43, 0.48, 0.7, 0.82], [0, 1, 0.9, 0]);
  const shine = at([0.5, 0.7], [-LOGO_SIZE * 1.4, LOGO_SIZE * 1.4]);
  const auroraO = at([0, 0.35, 0.6], [0, 0.35, 1]);
  // Exit: the logo zooms through as everything fades.
  const zoom = fade.interpolate({ inputRange: [0, 1], outputRange: [2.6, 1] });
  const textOut = fade.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0, 0, 1],
  });

  return (
    <Animated.View
      testID="splash"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, s.root, { opacity: fade }]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: auroraO }]}>
        {AURORA.map(g => (
          <Glow key={g.color} g={g} drift={drift} />
        ))}
      </Animated.View>

      <View style={s.center}>
        <Animated.View
          style={[s.wave, { opacity: wave1O, transform: [{ scale: wave1 }] }]}
        />
        <Animated.View
          style={[
            s.wave,
            s.wave2,
            { opacity: wave2O, transform: [{ scale: wave2 }] },
          ]}
        />
        {SPARKS.map((p, i) => (
          <Animated.View
            key={i}
            testID="splash-spark"
            style={[
              s.spark,
              {
                width: p.size,
                height: p.size,
                borderRadius: p.size / 2,
                marginLeft: -p.size / 2,
                marginTop: -p.size / 2,
                backgroundColor: p.color,
                shadowColor: p.color,
                opacity: sparkO,
                transform: [
                  {
                    translateX: Animated.multiply(
                      sparkT,
                      Math.cos(p.angle) * p.dist,
                    ),
                  },
                  {
                    translateY: Animated.multiply(
                      sparkT,
                      Math.sin(p.angle) * p.dist,
                    ),
                  },
                ],
              },
            ]}
          />
        ))}

        <Animated.View
          style={{ transform: [{ scale: Animated.multiply(pop, zoom) }] }}
        >
          <View style={s.logo}>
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
            {/* a glint of light sweeps across the tile */}
            <Animated.View
              style={[
                s.shine,
                { transform: [{ translateX: shine }, { rotate: '20deg' }] },
              ]}
            >
              <Svg width={46} height={LOGO_SIZE * 1.8}>
                <Defs>
                  <LinearGradient id="splashShine" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
                    <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.35} />
                    <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#splashShine)" />
              </Svg>
            </Animated.View>
          </View>
        </Animated.View>
      </View>

      <Animated.View style={[s.words, { opacity: textOut }]}>
        <Animated.View
          style={{
            opacity: at([0.5, 0.68], [0, 1]),
            transform: [
              { translateY: at([0.5, 0.72], [16, 0]) },
              { scale: at([0.5, 0.72], [0.94, 1]) },
            ],
          }}
        >
          <Text style={s.word}>{WORD}</Text>
        </Animated.View>
        <Animated.View
          style={[
            s.tagRow,
            {
              opacity: at([0.68, 0.86], [0, 1]),
              transform: [{ translateY: at([0.68, 0.88], [6, 0]) }],
            },
          ]}
        >
          {FEATURES.map((f, i) => (
            <View key={f.word} style={s.tagItem}>
              {i > 0 ? <View style={s.sep} /> : null}
              <View style={[s.dot, { backgroundColor: f.color }]} />
              <Text style={s.tag}>{f.word}</Text>
            </View>
          ))}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  glow: { position: 'absolute', left: '50%', top: '46%' },
});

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
  wave: {
    position: 'absolute',
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    borderWidth: 3,
    borderColor: '#8EF0BA',
  },
  wave2: { borderColor: '#A7AEF5', borderWidth: 2 },
  spark: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: 27,
    overflow: 'hidden',
  },
  shine: {
    position: 'absolute',
    top: -LOGO_SIZE * 0.4,
    left: LOGO_SIZE / 2 - 23,
  },
  words: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    marginTop: LOGO_SIZE / 2 + 34,
    alignItems: 'center',
  },
  word: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
    color: '#F2F6F3',
  },
  tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  tagItem: { flexDirection: 'row', alignItems: 'center' },
  sep: { width: 10 },
  dot: { width: 5, height: 5, borderRadius: 2.5, marginRight: 5 },
  tag: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: 'rgba(233,238,233,0.72)',
  },
}));
