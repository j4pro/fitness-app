import React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeInUp, SpringPressable } from '../components/Animated';
import { RingStack } from '../components/charts/RingStack';
import { Sparkline } from '../components/charts/Sparkline';
import { DarkCard } from '../components/DarkCard';
import { Glass } from '../components/Glass';
import { greeting } from '../components/greeting';
import { BellIcon, DropIcon, PlusIcon } from '../components/icons';
import { ScreenBackground } from '../components/ScreenBackground';
import { Text } from '../components/Text';
import { featureById, FEATURES } from '../features/registry';
import type {
  FeatureDescriptor,
  FeatureId,
  FeatureToday,
} from '../features/types';
import { overallPercent, useLiveToday } from '../features/useLiveToday';
import { clockTime } from '../hydration/components/clockTime';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { useHydration } from '../hydration/useHydration';
import { formatAmount } from '../hydration/units';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { useProfile } from '../profile/profile';
import { makeStyles, useColors } from '../theme/theme';
import { tokens } from '../theme/tokens';

export { greeting };

const { radius, space, font } = tokens;
const NONE: FeatureToday = { value: '', caption: '', progress: null };
const noToday = () => NONE;
const noSpark = () => [] as number[];

/** Live feature tile: value, plain label and a 7-day sparkline. */
function LiveTile({
  f,
  onOpen,
  wide,
}: {
  f: FeatureDescriptor;
  onOpen(): void;
  wide?: boolean;
}) {
  const styles = useStyles();
  const screenW = useWindowDimensions().width;
  const today = (f.useToday ?? noToday)();
  const spark = (f.useSpark ?? noSpark)();
  const pct = today.progress === null ? null : Math.round(today.progress * 100);
  return (
    <SpringPressable
      testID={`feature-${f.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${f.name}, ${f.subtitle}: ${today.value} ${today.caption}`}
      onPress={onOpen}
      scaleTo={0.96}
      outerStyle={wide ? styles.cellWide : styles.cell}
      style={styles.tile}
    >
      <View style={styles.tileTop}>
        <View style={[styles.icon, { backgroundColor: f.colors.to }]}>
          <f.Icon size={16} color="#FFFFFF" />
        </View>
        {pct !== null ? <Text style={styles.tileMeta}>{`${pct}%`}</Text> : null}
      </View>
      <Text style={styles.tileValue}>{today.value}</Text>
      <Text style={styles.tileLabel}>{`${f.name} · ${f.subtitle}`}</Text>
      {spark.length > 1 ? (
        <View style={styles.spark}>
          <Sparkline
            values={spark}
            color={f.colors.to}
            width={wide ? screenW - (space.l + 2) * 2 - (space.m + 1) * 2 : 130}
            height={wide ? 34 : 26}
          />
        </View>
      ) : null}
    </SpringPressable>
  );
}

/** Compact chip for a feature that isn't built yet. */
function SoonChip({ f }: { f: FeatureDescriptor }) {
  const styles = useStyles();
  return (
    <View
      testID={`feature-${f.id}`}
      accessibilityLabel={`${f.name}, ${f.subtitle}, coming soon`}
      style={styles.soonChip}
    >
      <View style={[styles.soonIcon, { backgroundColor: f.colors.to }]}>
        <f.Icon size={13} color="#FFFFFF" />
      </View>
      <View>
        <Text style={styles.soonName}>{f.name}</Text>
        <Text style={styles.soonSub}>{`${f.subtitle} · Soon`}</Text>
      </View>
    </View>
  );
}

export function HomeScreen() {
  const styles = useStyles();
  const color = useColors();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { now } = useHydrationDeps();
  const h = useHydration();
  const { name } = useProfile();
  const unit = h.settings.unit;
  const open = (f: FeatureDescriptor) =>
    navigation.navigate(...([f.route, { from: 'Home' }] as never));

  const today = useLiveToday();
  const overall = overallPercent(today);
  const line =
    overall >= 100
      ? 'Every goal done today 🎉'
      : `You're ${overall}% through today's goals — keep it up.`;
  const live = FEATURES.filter(f => f.status === 'live');
  const soon = FEATURES.filter(f => f.status === 'soon');
  const hydrateF = featureById('hydrate')!;
  const ringText = (id: FeatureId) => {
    const t = today[id];
    if (!t || t.progress === null) {
      return 'Connect to see';
    }
    return id === 'burn' ? t.caption : `${t.value} ${t.caption}`;
  };
  const rings = (['move', 'burn', 'hydrate'] as FeatureId[]).map(id => ({
    f: featureById(id)!,
    progress: today[id]?.progress ?? 0,
    text: ringText(id),
  }));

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
          <View testID="home-header">
            <View style={styles.header}>
              <View style={styles.who}>
                <RingStack
                  size={54}
                  stroke={4}
                  gap={0}
                  track={color.track}
                  rings={[
                    {
                      progress: overall / 100,
                      from: color.tabFrom,
                      to: color.tabTo,
                    },
                  ]}
                >
                  <View style={styles.avatar}>
                    {name ? (
                      <Text style={styles.initial}>
                        {name.trim()[0]?.toUpperCase()}
                      </Text>
                    ) : (
                      <DropIcon size={16} color={color.onAccent} />
                    )}
                  </View>
                </RingStack>
                <View>
                  <Text style={styles.hello}>{`${greeting(now())} ☀️`}</Text>
                  <Text style={styles.name}>{name || 'Welcome back'}</Text>
                </View>
              </View>
              <Pressable
                testID="home-bell"
                accessibilityRole="button"
                accessibilityLabel="Water reminders"
                onPress={() => open(hydrateF)}
                style={({ pressed }) => [
                  styles.bell,
                  pressed && styles.pressed,
                ]}
              >
                <BellIcon size={18} color={color.charcoal} />
              </Pressable>
            </View>
            <Text style={styles.line}>{line}</Text>
          </View>
        </FadeInUp>

        <FadeInUp delay={80}>
          <DarkCard
            testID="home-rings"
            style={styles.rings}
            glows={[
              { color: '#5FD39A', x: 1, y: 0, r: 0.6 },
              { color: '#F08A5D', x: 0, y: 1, r: 0.5, opacity: 0.3 },
            ]}
          >
            <View style={styles.ringsHead}>
              <Text style={styles.kicker}>TODAY'S RINGS</Text>
              <View style={styles.darkChip}>
                <Text style={styles.darkChipText}>{`${overall}% done`}</Text>
              </View>
            </View>
            <View style={styles.ringsBody}>
              <RingStack
                size={146}
                rings={rings.map(r => ({
                  progress: r.progress,
                  from: r.f.colors.from,
                  to: r.f.colors.to,
                }))}
              />
              <View style={styles.legend}>
                {rings.map(r => (
                  <View key={r.f.id}>
                    <Text
                      style={[styles.legendName, { color: r.f.colors.from }]}
                    >
                      {`● ${r.f.name} · ${r.f.subtitle}`}
                    </Text>
                    <Text
                      style={[
                        styles.legendValue,
                        r.text === 'Connect to see' && styles.legendSoon,
                      ]}
                    >
                      {r.text}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </DarkCard>
        </FadeInUp>

        <FadeInUp delay={160}>
          <Text style={styles.section}>Your features</Text>
          <View style={styles.grid}>
            {live.map((f, i) => (
              <LiveTile
                key={f.id}
                f={f}
                wide={live.length % 2 === 1 && i === live.length - 1}
                onOpen={() => open(f)}
              />
            ))}
          </View>
          <Text style={[styles.section, styles.soonTitle]}>Coming soon</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.soonScroll}
            contentContainerStyle={styles.soonRow}
          >
            {soon.map(f => (
              <SoonChip key={f.id} f={f} />
            ))}
          </ScrollView>
        </FadeInUp>

        <FadeInUp delay={240}>
          <SpringPressable
            testID="home-next"
            accessibilityRole="button"
            onPress={() => open(hydrateF)}
            scaleTo={0.97}
          >
            <Glass style={styles.next}>
              <View
                style={[styles.icon, { backgroundColor: hydrateF.colors.to }]}
              >
                <DropIcon size={16} color="#FFFFFF" />
              </View>
              <View style={styles.nextText}>
                <Text style={styles.nextTitle}>
                  {h.remaining === 0
                    ? 'Water goal reached 🎉'
                    : h.nextReminderAt
                    ? `Next glass at ${clockTime(h.nextReminderAt)}`
                    : 'Time for a glass of water?'}
                </Text>
                <Text style={styles.tileLabel}>
                  {h.remaining === 0
                    ? 'Nice work. Anything more is a bonus.'
                    : `${formatAmount(
                        h.remaining,
                        unit,
                      )} to go · tap to log a drink`}
                </Text>
              </View>
              <View style={styles.plus}>
                <PlusIcon size={16} color={color.bgTop} />
              </View>
            </Glass>
          </SpringPressable>
        </FadeInUp>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { fontSize: 17, fontWeight: '800', color: color.onAccent },
  hello: { fontSize: 13, fontWeight: '600', color: color.muted },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.4,
  },
  bell: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  line: {
    fontSize: 14,
    fontWeight: '600',
    color: color.charcoalSoft,
    marginTop: space.m,
  },
  rings: { padding: space.l + 2 },
  ringsHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: '#A9B8AE',
  },
  darkChip: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.pill,
    paddingHorizontal: space.m - 2,
    paddingVertical: space.xs,
  },
  darkChipText: { fontSize: 12, fontWeight: '700', color: '#EEF2EF' },
  ringsBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
    marginTop: space.m,
  },
  legend: { flex: 1, gap: space.m },
  legendName: { fontSize: 12, fontWeight: '700' },
  legendValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#EEF2EF',
    marginTop: 1,
  },
  legendSoon: { color: '#7F8B83', fontSize: 15 },
  section: {
    fontSize: font.body + 2,
    fontWeight: '800',
    color: color.charcoal,
    marginBottom: space.s + 2,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s + 2 },
  cell: { width: '48.4%' },
  tile: {
    height: 150,
    padding: space.m + 1,
    borderRadius: radius.xl - 4,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    overflow: 'hidden',
  },
  tileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileMeta: { fontSize: 13, fontWeight: '700', color: color.muted },
  tileValue: {
    fontSize: 24,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.6,
    marginTop: space.s + 2,
  },
  tileLabel: { fontSize: 13, fontWeight: '600', color: color.muted },
  spark: {
    position: 'absolute',
    left: space.m + 1,
    right: space.m + 1,
    bottom: space.s,
  },
  cellWide: { width: '100%' },
  soonTitle: { marginTop: space.l, marginBottom: space.s },
  // Bleeds to the screen edges so chips scroll off-screen, not into the padding.
  soonScroll: { marginHorizontal: -(space.l + 2) },
  soonRow: { gap: space.s, paddingHorizontal: space.l + 2 },
  soonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s + 2,
    paddingVertical: space.s + 2,
    paddingLeft: space.s + 2,
    paddingRight: space.l,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: color.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  soonIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  soonName: { fontSize: 14, fontWeight: '800', color: color.charcoal },
  soonSub: { fontSize: 13, fontWeight: '600', color: color.muted },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    padding: space.m + 2,
  },
  nextText: { flex: 1 },
  nextTitle: { fontSize: 15, fontWeight: '800', color: color.charcoal },
  plus: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: color.charcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
