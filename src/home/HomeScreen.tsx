import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { FadeInUp, SpringPressable } from '../components/Animated';
import { Glass } from '../components/Glass';
import { greeting } from '../components/greeting';
import { DropIcon, FlameIcon, StepsIcon } from '../components/icons';
import { Ring } from '../components/Ring';
import { ScreenBackground } from '../components/ScreenBackground';
import { SvgFill } from '../components/SvgFill';
import { Text } from '../components/Text';
import { atMinute } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { useHydration } from '../hydration/useHydration';
import { formatAmount, formatDuration } from '../hydration/units';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { makeStyles, useColors, useScheme } from '../theme/theme';
import { tokens } from '../theme/tokens';

export { greeting };

const { radius, space, font, shadow } = tokens;

function StatTile({
  testID,
  value,
  label,
  progress,
  tint,
  icon,
}: {
  testID: string;
  value: string;
  label: string;
  progress: number;
  tint: string;
  icon: React.ReactNode;
}) {
  const styles = useStyles();
  const color = useColors();
  return (
    <Glass testID={testID} style={styles.tile}>
      <Ring
        size={38}
        stroke={4}
        progress={progress}
        color={tint}
        track={color.track}
      >
        {icon}
      </Ring>
      <View>
        <Text style={styles.tileValue}>{value}</Text>
        <Text style={styles.tileLabel}>{label}</Text>
      </View>
    </Glass>
  );
}

/** Glossy 3D-looking water drop for the feature card. */
function GlossyDrop() {
  const id = `drop-${useScheme()}`;
  return (
    <Svg width={112} height={124} viewBox="0 0 140 150">
      <Defs>
        <RadialGradient id={id} cx="35%" cy="38%" r="75%">
          <Stop offset="0" stopColor="#ECFFF4" />
          <Stop offset="0.45" stopColor="#8FD6AE" />
          <Stop offset="1" stopColor="#2F8A5E" />
        </RadialGradient>
      </Defs>
      <Path
        d="M78 12s40 42 40 70a40 40 0 0 1-80 0c0-28 40-70 40-70z"
        fill={`url(#${id})`}
        opacity={0.95}
      />
      <Ellipse
        cx={62}
        cy={74}
        rx={7}
        ry={13}
        fill="rgba(255,255,255,0.55)"
        transform="rotate(20 62 74)"
      />
    </Svg>
  );
}

function GradientFill({
  id,
  from,
  to,
}: {
  id: string;
  from: string;
  to: string;
}) {
  return (
    <SvgFill>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </SvgFill>
  );
}

export function HomeScreen() {
  const styles = useStyles();
  const color = useColors();
  const scheme = useScheme();
  const navigation = useNavigation();
  const h = useHydration();
  const { now } = useHydrationDeps();
  const insets = useSafeAreaInsets();
  const unit = h.settings.unit;
  const progress = h.goal ? Math.min(1, h.total / h.goal) : 0;
  const pct = Math.round(progress * 100);
  const minsLeft = Math.round(
    (atMinute(now(), h.settings.wakeEndMin).getTime() - now().getTime()) /
      60_000,
  );
  const done = h.remaining === 0;
  const headline = done
    ? 'Goal reached 🎉'
    : `${formatAmount(h.remaining, unit)} to go`;
  const tag =
    minsLeft > 0 && !done
      ? `${pct}% · ${formatDuration(minsLeft)} left`
      : `${pct}% of ${formatAmount(h.goal, unit)}`;

  return (
    <View style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + TAB_BAR_SPACE + space.m,
          },
        ]}
      >
        <FadeInUp delay={0}>
          <View style={styles.header}>
            <View style={styles.avatar}>
              <DropIcon size={18} color={color.onAccent} />
            </View>
            <View>
              <Text style={styles.hello}>{greeting(now())}</Text>
              <Text style={styles.brand}>Gainly</Text>
            </View>
          </View>
          <Text style={styles.title}>
            {"Here's your "}
            <Text style={styles.titleBold}>health snapshot</Text>
            {' for today'}
          </Text>
        </FadeInUp>

        <FadeInUp delay={80}>
          <Text style={styles.section}>Today</Text>
          <View style={styles.tiles}>
            <StatTile
              testID="tile-water"
              value={formatAmount(h.total, unit)}
              label="water"
              progress={progress}
              tint={scheme === 'dark' ? color.accentOnDark : color.accent}
              icon={<DropIcon size={14} color={color.accent} />}
            />
            <StatTile
              testID="tile-steps"
              value="Soon"
              label="steps"
              progress={0}
              tint={color.amber}
              icon={<StepsIcon size={14} color={color.amber} />}
            />
            <StatTile
              testID="tile-kcal"
              value="Soon"
              label="kcal"
              progress={0}
              tint={color.coral}
              icon={<FlameIcon size={14} color={color.coral} />}
            />
          </View>
        </FadeInUp>

        <FadeInUp delay={160}>
          <Text style={styles.section}>Hydration</Text>
          <SpringPressable
            testID="home-hydration-card"
            accessibilityRole="button"
            accessibilityLabel={`Hydration, ${headline}, ${tag}`}
            onPress={() => navigation.navigate('Hydration' as never)}
            scaleTo={0.97}
            style={styles.feature}
          >
            <GradientFill
              id={`feat-${scheme}`}
              from={color.heroTop}
              to={color.heroBottom}
            />
            <View style={styles.featureText}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
              <Text style={styles.featureTitle}>{headline}</Text>
              <View style={styles.bar}>
                <View
                  style={[styles.barFill, { width: `${progress * 100}%` }]}
                />
              </View>
            </View>
            <View style={styles.drop} pointerEvents="none">
              <GlossyDrop />
            </View>
          </SpringPressable>
        </FadeInUp>

        <FadeInUp delay={240}>
          <View style={[styles.feature, styles.soon]}>
            <GradientFill
              id={`soon-${scheme}`}
              from={color.coralTop}
              to={color.coralBottom}
            />
            <View style={styles.tag}>
              <Text style={styles.tagText}>Coming soon</Text>
            </View>
            <Text style={styles.soonTitle}>Workouts & steps</Text>
          </View>
        </FadeInUp>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m - 2 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hello: { fontSize: font.small + 1, fontWeight: '600', color: color.muted },
  brand: { fontSize: font.body + 1, fontWeight: '800', color: color.charcoal },
  title: {
    fontSize: 26,
    lineHeight: 31,
    fontWeight: '500',
    color: color.charcoal,
    letterSpacing: -0.5,
    marginTop: space.l,
  },
  titleBold: { fontWeight: '800' },
  section: {
    fontSize: font.body + 2,
    fontWeight: '800',
    color: color.charcoal,
    marginBottom: space.s + 2,
  },
  tiles: { flexDirection: 'row', gap: space.s },
  tile: {
    flex: 1,
    height: 118,
    padding: space.m,
    justifyContent: 'space-between',
    borderRadius: radius.xl - 4,
  },
  tileValue: {
    fontSize: font.h2 - 2,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.4,
  },
  tileLabel: { fontSize: font.small, fontWeight: '600', color: color.muted },
  feature: {
    height: 156,
    borderRadius: radius.xl,
    overflow: 'hidden',
    padding: space.l + 2,
    backgroundColor: color.heroBottom,
    ...shadow.lifted,
  },
  featureText: { flex: 1, width: '62%' },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: radius.pill,
    paddingHorizontal: space.m - 2,
    paddingVertical: space.xs,
  },
  tagText: {
    fontSize: font.small - 0.5,
    fontWeight: '700',
    color: color.onAccent,
  },
  featureTitle: {
    fontSize: 23,
    lineHeight: 27,
    fontWeight: '800',
    color: color.onAccent,
    marginTop: space.s + 2,
    letterSpacing: -0.4,
  },
  bar: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 160,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: '#BDF0D1' },
  drop: { position: 'absolute', right: -6, bottom: -12 },
  soon: {
    height: 84,
    backgroundColor: color.coralBottom,
    justifyContent: 'center',
    gap: space.xs + 2,
  },
  soonTitle: {
    fontSize: font.body + 2,
    fontWeight: '800',
    color: color.onAccent,
  },
}));
