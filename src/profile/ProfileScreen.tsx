import React, { useState } from 'react';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { loadProfile, saveProfile } from './profile';
import { TextInput, View } from 'react-native';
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
  const { store } = useHydrationDeps();
  const [name, setName] = useState(() => loadProfile(store).name);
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
          <Text style={styles.label}>Your name</Text>
          <TextInput
            testID="profile-name"
            value={name}
            onChangeText={v => {
              setName(v);
              saveProfile(store, { ...loadProfile(store), name: v.trim() });
            }}
            placeholder="What should we call you?"
            placeholderTextColor={color.muted}
            autoCapitalize="words"
            returnKeyType="done"
            maxLength={30}
            style={styles.input}
          />
          <Text style={styles.cardText}>
            Used to greet you on Home. Goals and body details come with Fuel.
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
  card: { padding: space.l + 2, alignItems: 'center', gap: space.s + 2 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: radius.card,
    backgroundColor: color.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
  label: {
    alignSelf: 'flex-start',
    fontSize: 13,
    fontWeight: '700',
    color: color.muted,
  },
  input: {
    alignSelf: 'stretch',
    fontFamily: 'Figtree-SemiBold',
    fontSize: 17,
    color: color.charcoal,
    backgroundColor: color.card,
    borderRadius: radius.tile,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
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
