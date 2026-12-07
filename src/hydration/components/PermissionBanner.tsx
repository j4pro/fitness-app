import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { BellIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';

const { color, radius, space, font } = tokens;

export function PermissionBanner() {
  return (
    <View testID="permission-banner" style={styles.banner}>
      <BellIcon size={18} color={color.accent} />
      <Text style={styles.text}>
        Notifications are off, so reminders can't reach you.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => Linking.openSettings()}
        style={styles.btn}
      >
        <Text style={styles.btnText}>Turn on</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    backgroundColor: color.card,
    borderRadius: radius.button + 4,
    padding: space.m,
    borderWidth: 1,
    borderColor: color.accentSoft,
  },
  text: { flex: 1, fontSize: font.small + 1, color: color.charcoal },
  btn: {
    backgroundColor: color.charcoal,
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
  btnText: {
    color: color.onAccent,
    fontWeight: '700',
    fontSize: font.small + 1,
  },
});
