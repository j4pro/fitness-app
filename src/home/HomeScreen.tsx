import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DropIcon } from '../components/icons';
import { useHydration } from '../hydration/useHydration';
import { formatAmount } from '../hydration/units';
import { tokens } from '../theme/tokens';

const { color, radius, space, font } = tokens;

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 12) {
    return 'Good morning';
  }
  return h < 18 ? 'Good afternoon' : 'Good evening';
}

export function HomeScreen() {
  const navigation = useNavigation();
  const h = useHydration();
  const unit = h.settings.unit;
  const hydrationLine = `${formatAmount(h.total, unit)} of ${formatAmount(
    h.goal,
    unit,
  )} today`;
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + space.l },
      ]}
    >
      <Text style={styles.greeting}>{greeting(new Date())}</Text>
      <Text style={styles.title}>Gainly</Text>
      <Pressable
        testID="home-hydration-card"
        accessibilityRole="button"
        onPress={() => navigation.navigate('Hydration' as never)}
        style={styles.card}
      >
        <View style={styles.iconBubble}>
          <DropIcon color={color.onAccent} />
        </View>
        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Hydration</Text>
          <Text style={styles.cardLine}>{hydrationLine}</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xl,
    gap: space.l,
  },
  greeting: { fontSize: font.body, color: color.muted },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: -space.m,
  },
  card: {
    backgroundColor: color.card,
    borderRadius: radius.card,
    padding: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardText: { flex: 1 },
  cardTitle: {
    fontSize: font.h2 - 3,
    fontWeight: '700',
    color: color.charcoal,
  },
  cardLine: { fontSize: font.body - 1, color: color.muted, marginTop: 2 },
});
