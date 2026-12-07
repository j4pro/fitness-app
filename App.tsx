import React, { useCallback, useState } from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import { AppReady } from './src/components/Animated';
import { SplashIntro } from './src/components/SplashIntro';
import { HydrationProvider } from './src/hydration/HydrationContext';
import { notifications } from './src/hydration/notifications';
import { SetupScreen } from './src/hydration/screens/SetupScreen';
import { useHydration } from './src/hydration/useHydration';
import {
  flushPendingNavigation,
  navigationRef,
} from './src/navigation/navigationRef';
import { RootStack } from './src/navigation/RootStack';

/** Shows first-run setup until it is done, then the tabs. */
export function Root() {
  const { settings } = useHydration();
  if (!settings.setupDone) {
    return <SetupScreen />;
  }
  return (
    <NavigationContainer ref={navigationRef} onReady={flushPendingNavigation}>
      <RootStack />
    </NavigationContainer>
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
      {/* Light icons on the dark splash; dark icons on the light app screens. */}
      <StatusBar
        barStyle={splash ? 'light-content' : 'dark-content'}
        animated
      />
      <AppReady.Provider value={!splash}>
        <HydrationProvider>
          <Root />
        </HydrationProvider>
      </AppReady.Provider>
      {splash ? (
        <SplashIntro
          onDone={hideSplash}
          openedFromNotification={openedFromNotification}
        />
      ) : null}
    </SafeAreaProvider>
  );
}

export default App;
