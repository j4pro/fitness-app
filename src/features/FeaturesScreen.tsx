import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { FadeInUp, SpringPressable } from '../components/Animated';
import { RingStack } from '../components/charts/RingStack';
import { GradientFill } from '../components/GradientFill';
import { ScreenBackground } from '../components/ScreenBackground';
import { Text } from '../components/Text';
import { TAB_BAR_SPACE } from '../navigation/FloatingTabBar';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { FEATURES } from './registry';
import type { FeatureDescriptor, FeatureToday } from './types';

const { radius, space } = tokens;
const NONE: FeatureToday = { value: '', caption: '', progress: null };
const noToday = () => NONE;
const TILE_H = 158;

/** Soft white bubble in the corner of a colour tile. */
function Shine() {
  return (
    <Svg
      width={130}
      height={130}
      style={{ position: 'absolute', right: -44, top: -44 }}
    >
      <Circle cx={65} cy={65} r={60} fill="#FFFFFF" fillOpacity={0.18} />
    </Svg>
  );
}

function LiveHubTile({ f, onOpen }: { f: FeatureDescriptor; onOpen(): void }) {
  const styles = useStyles();
  const today = (f.useToday ?? noToday)();
  const pct = today.progress ?? 0;
  return (
    <SpringPressable
      testID={`hub-${f.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Open ${f.name}, ${f.subtitle}`}
      onPress={onOpen}
      scaleTo={0.96}
      outerStyle={styles.cell}
      style={[
        styles.tile,
        { backgroundColor: f.colors.to, shadowColor: f.colors.to },
      ]}
    >
      <GradientFill
        id={`hub-${f.id}`}
        from={f.colors.from}
        to={f.colors.to}
        radius={radius.xl}
      />
      <Shine />
      <View style={styles.iconBox}>
        <f.Icon size={18} color="#FFFFFF" />
      </View>
      <View style={styles.ring}>
        <RingStack
          size={54}
          stroke={6}
          gap={0}
          track="rgba(255,255,255,0.28)"
          rings={[{ progress: pct, from: '#FFFFFF', to: '#FFFFFF' }]}
        >
          <Text style={styles.ringText}>{`${Math.round(pct * 100)}%`}</Text>
        </RingStack>
      </View>
      <View style={styles.bottom}>
        <Text style={styles.name}>{f.name}</Text>
        <Text style={styles.sub}>{`${f.subtitle} · ${today.value}`}</Text>
      </View>
    </SpringPressable>
  );
}

function SoonHubTile({ f }: { f: FeatureDescriptor }) {
  const styles = useStyles();
  return (
    <View
      testID={`hub-${f.id}`}
      accessibilityLabel={`${f.name}, ${f.subtitle}, coming soon`}
      style={[
        styles.cell,
        styles.tile,
        styles.soon,
        { borderColor: f.colors.to },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: f.colors.to }]}>
        <f.Icon size={18} color="#FFFFFF" />
      </View>
      <View style={styles.soonChip}>
        <Text style={[styles.soonChipText, { color: f.colors.to }]}>Soon</Text>
      </View>
      <View style={styles.bottom}>
        <Text style={[styles.name, styles.soonName]}>{f.name}</Text>
        <Text style={styles.soonSub}>{f.subtitle}</Text>
      </View>
    </View>
  );
}

/** Every feature in one place, so the tab bar never has to grow. */
export function FeaturesScreen() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const open = (f: FeatureDescriptor) =>
    navigation.navigate(...([f.route, { from: 'Features' }] as never));
  return (
    <View testID="features-screen" style={styles.screen}>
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
          <Text style={styles.title}>Features</Text>
          <Text style={styles.lead}>
            Everything Gainly can track. More are on the way.
          </Text>
        </FadeInUp>
        <FadeInUp delay={80}>
          <View style={styles.grid}>
            {FEATURES.map(f =>
              f.status === 'live' ? (
                <LiveHubTile key={f.id} f={f} onOpen={() => open(f)} />
              ) : (
                <SoonHubTile key={f.id} f={f} />
              ),
            )}
          </View>
        </FadeInUp>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
  },
  lead: { fontSize: 14, fontWeight: '600', color: color.muted, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s + 2 },
  cell: { width: '48.4%' },
  tile: {
    height: TILE_H,
    borderRadius: radius.xl,
    padding: space.m + 2,
    overflow: 'hidden',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { position: 'absolute', right: space.m, top: space.m },
  ringText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  bottom: {
    position: 'absolute',
    left: space.m + 2,
    bottom: space.m + 2,
    right: space.m,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  sub: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.88)' },
  soon: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    backgroundColor: color.glass,
    shadowOpacity: 0,
  },
  soonChip: {
    position: 'absolute',
    right: space.m,
    top: space.m,
    paddingHorizontal: space.s + 2,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: color.card,
  },
  soonChipText: { fontSize: 12, fontWeight: '800' },
  soonName: { color: color.charcoal },
  soonSub: { fontSize: 13, fontWeight: '600', color: color.muted },
}));
