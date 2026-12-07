import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HydrationProvider } from './src/hydration/HydrationContext';
import { SetupScreen } from './src/hydration/screens/SetupScreen';
import { useHydration } from './src/hydration/useHydration';
import {
  flushPendingNavigation,
  navigationRef,
} from './src/navigation/navigationRef';
import { RootTabs } from './src/navigation/RootTabs';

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

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <HydrationProvider>
        <Root />
      </HydrationProvider>
    </SafeAreaProvider>
  );
}

export default App;
