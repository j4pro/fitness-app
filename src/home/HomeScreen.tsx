import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Glass } from '../components/Glass';
import { greeting } from '../components/greeting';
import { DropIcon } from '../components/icons';
import { ScreenBackground } from '../components/ScreenBackground';
import { useHydration } from '../hydration/useHydration';
import { formatAmount } from '../hydration/units';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';

export { greeting };

const { space, font } = tokens;
const RING = 58;
const STROKE = 6;
const R = (RING - STROKE) / 2;
const C = 2 * Math.PI * R;

export function HomeScreen() {
  const styles = useStyles();
  const color = useColors();
  const navigation = useNavigation();
  const h = useHydration();
  const unit = h.settings.unit;
  const insets = useSafeAreaInsets();
  const progress = h.goal ? Math.min(1, h.total / h.goal) : 0;
  const hydrationLine = `${formatAmount(h.total, unit)} of ${formatAmount(
    h.goal,
    unit,
  )} today`;
  return (
    <View style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.l,
            paddingBottom: insets.bottom + 84,
          },
        ]}
      >
        <Text style={styles.hello}>{greeting(new Date())}</Text>
        <Text style={styles.title}>Gainly</Text>
        <Pressable
          testID="home-hydration-card"
          accessibilityRole="button"
          accessibilityLabel={`Hydration, ${hydrationLine}`}
          onPress={() => navigation.navigate('Hydration' as never)}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Glass style={styles.card}>
            <View style={styles.ring}>
              <Svg width={RING} height={RING} style={StyleSheet.absoluteFill}>
                <Circle
                  cx={RING / 2}
                  cy={RING / 2}
                  r={R}
                  stroke={color.accentSoft}
                  strokeWidth={STROKE}
                  fill="none"
                />
                <Circle
                  cx={RING / 2}
                  cy={RING / 2}
                  r={R}
                  stroke={color.accent}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${C * progress} ${C}`}
                  transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
                />
              </Svg>
              <DropIcon size={20} color={color.accent} />
            </View>
            <View style={styles.cardText}>
              <Text style={styles.cardKicker}>WATER</Text>
              <Text style={styles.cardTitle}>Hydration</Text>
              <Text style={styles.cardLine}>{hydrationLine}</Text>
            </View>
          </Glass>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  hello: { fontSize: font.small + 1, fontWeight: '500', color: color.muted },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
    marginTop: -space.m,
  },
  pressed: { opacity: 0.85 },
  card: {
    padding: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.l,
  },
  ring: {
    width: RING,
    height: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardKicker: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: color.muted,
  },
  cardTitle: {
    fontSize: font.h2 - 2,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: 2,
  },
  cardLine: { fontSize: font.body - 1, color: color.muted, marginTop: 2 },
}));
