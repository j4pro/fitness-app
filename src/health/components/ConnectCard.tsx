import React from 'react';
import { Linking, Platform, View } from 'react-native';
import { SpringPressable } from '../../components/Animated';
import { Glass } from '../../components/Glass';
import { Text } from '../../components/Text';
import { makeStyles } from '../../theme/theme';
import { tokens } from '../../theme/tokens';
import { useHealthAccess } from '../HealthContext';

const { radius, space } = tokens;
const APP = Platform.OS === 'ios' ? 'Apple Health' : 'Health Connect';

/** Explains why we need health data and gets the user connected. */
export function ConnectCard({ what, color }: { what: string; color: string }) {
  const styles = useStyles();
  const { status, connect } = useHealthAccess();
  if (status === 'connected') {
    return null;
  }
  const install = status === 'needs-install';
  const unavailable = status === 'unavailable';
  return (
    <Glass style={styles.card}>
      <Text style={styles.title}>
        {unavailable ? `${APP} isn't available` : `Connect ${APP}`}
      </Text>
      <Text style={styles.body}>
        {unavailable
          ? `This phone can't share ${what} with apps, so this feature can't show anything yet.`
          : install
          ? `Install or update Health Connect, then come back to see your ${what}.`
          : `Gainly reads your ${what} from ${APP} to show your progress. We never change or share your data.`}
      </Text>
      {unavailable ? null : (
        <SpringPressable
          testID="health-connect"
          accessibilityRole="button"
          onPress={() =>
            install
              ? Linking.openURL(
                  'market://details?id=com.google.android.apps.healthdata',
                )
              : connect()
          }
          style={[styles.button, { backgroundColor: color }]}
        >
          <Text style={styles.buttonText}>
            {install ? 'Get Health Connect' : `Connect ${APP}`}
          </Text>
        </SpringPressable>
      )}
      <View />
    </Glass>
  );
}

const useStyles = makeStyles(color => ({
  card: { padding: space.l, gap: space.s },
  title: { fontSize: 17, fontWeight: '800', color: color.charcoal },
  body: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    color: color.charcoalSoft,
  },
  button: {
    marginTop: space.s,
    borderRadius: radius.button,
    paddingVertical: space.m + 1,
    alignItems: 'center',
  },
  buttonText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
}));
