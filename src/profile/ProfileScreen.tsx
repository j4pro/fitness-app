import React from 'react';
import { View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from '../components/Glass';
import { UserOutlineIcon } from '../components/icons';
import { ScreenBackground } from '../components/ScreenBackground';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';

const { radius, space, font } = tokens;

export function ProfileScreen() {
  const styles = useStyles();
  const color = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View testID="profile-screen" style={styles.screen}>
      <ScreenBackground />
      <View style={[styles.content, { paddingTop: insets.top + space.l }]}>
        <Text style={styles.title}>Profile</Text>
        <Glass style={styles.card}>
          <View style={styles.avatar}>
            <UserOutlineIcon size={30} color={color.accent} />
          </View>
          <Text style={styles.cardTitle}>Coming soon</Text>
          <Text style={styles.cardText}>
            Your goals, stats and preferences will live here.
          </Text>
        </Glass>
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.l },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
    marginTop: space.s,
  },
  card: { padding: space.xl, alignItems: 'center', gap: space.s },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.card,
    backgroundColor: color.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  cardTitle: {
    fontSize: font.h2 - 2,
    fontWeight: '800',
    color: color.charcoal,
  },
  cardText: {
    fontSize: font.body - 1,
    color: color.muted,
    textAlign: 'center',
  },
}));
