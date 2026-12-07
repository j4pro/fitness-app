import React, { useCallback, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { SplashIntro } from './src/components/SplashIntro';
import { HydrationProvider } from './src/hydration/HydrationContext';
import { notifications } from './src/hydration/notifications';
import { SetupScreen } from './src/hydration/screens/SetupScreen';
import { useHydration } from './src/hydration/useHydration';
import {
  flushPendingNavigation,
  navigationRef,
} from './src/navigation/navigationRef';
import { RootTabs } from './src/navigation/RootTabs';
import { tokens } from './src/theme/tokens';

/** Shows first-run setup until it is done, then the tabs. */
export function Root() {
  const { settings } = useHydration();
  if (!settings.setupDone) {
    return <SetupScreen />;
  }
  return (
    <NavigationContainer ref={navigationRef} onReady={flushPendingNavigation}>
      <RootTabs />
    </NavigationContainer>
  );
}

/** Brand-colour strip behind the clock, wifi and battery on every screen. */
function StatusBand() {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.band, { height: insets.top }]} />
  );
}

const openedFromNotification = async () =>
  (await notifications.getInitialNotification?.())?.pressActionId === 'default';

function App() {
  const [splash, setSplash] = useState(true);
  const hideSplash = useCallback(() => setSplash(false), []);
  return (
    // initialWindowMetrics lets the first frame (the splash) draw immediately
    // instead of waiting for a safe-area measurement pass.
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle="light-content" />
      <HydrationProvider>
        <Root />
      </HydrationProvider>
      <StatusBand />
      {splash ? (
        <SplashIntro
          onDone={hideSplash}
          openedFromNotification={openedFromNotification}
        />
      ) : null}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: tokens.color.brandDark,
    zIndex: 50,
  },
});

export default App;
