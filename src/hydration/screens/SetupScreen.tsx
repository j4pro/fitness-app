import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DropIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { useHydration } from '../useHydration';
import type { HydrationSettings } from '../types';
import {
  GoalStepper,
  PrimaryButton,
  RemindersSwitch,
  WakingHours,
} from './settingsControls';
import { validateSettings } from './HydrationSettingsSheet';

const { color, radius, space, font } = tokens;

export function SetupScreen() {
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
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + space.xl,
          paddingBottom: insets.bottom + space.xl,
        },
      ]}
    >
      <View style={styles.badge}>
        <DropIcon size={28} color={color.onAccent} />
      </View>
      <Text style={styles.title}>Let's set your daily goal</Text>
      <Text style={styles.sub}>
        Gainly reminds you to drink during your waking hours and tells you how
        much is left.
      </Text>
      <View style={styles.card}>
        <GoalStepper s={draft} onChange={change} />
        <WakingHours s={draft} onChange={change} />
        <RemindersSwitch s={draft} onChange={change} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      <PrimaryButton
        testID="setup-start"
        title="Start"
        disabled={!!error}
        onPress={start}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.xl, gap: space.l },
  badge: {
    width: 64,
    height: 64,
    borderRadius: radius.card,
    backgroundColor: color.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: font.title,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.5,
  },
  sub: { fontSize: font.body, color: color.muted, lineHeight: 21 },
  card: {
    backgroundColor: color.card,
    borderRadius: radius.card,
    padding: space.m,
    gap: space.s,
  },
  error: { color: color.accent, fontSize: font.small + 1 },
});
