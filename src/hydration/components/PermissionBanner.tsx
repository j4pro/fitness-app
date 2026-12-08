import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { Text } from '../../components/Text';
import { BellIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';

const { radius, space, font } = tokens;

export function PermissionBanner() {
  const styles = useStyles();
  const color = useColors();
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

const useStyles = makeStyles(color => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    backgroundColor: color.card,
    borderRadius: radius.card,
    padding: space.m,
    borderWidth: 1,
    borderColor: color.accentSoft,
  },
  text: { flex: 1, fontSize: font.small + 1, color: color.charcoal },
  btn: {
    backgroundColor: color.accent,
    borderRadius: radius.md,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
  },
  btnText: {
    color: color.onAccent,
    fontWeight: '700',
    fontSize: font.small + 1,
  },
}));
