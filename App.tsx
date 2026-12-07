import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HydrationProvider } from './src/hydration/HydrationContext';
import { RootTabs } from './src/navigation/RootTabs';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <HydrationProvider>
        <NavigationContainer>
          <RootTabs />
        </NavigationContainer>
      </HydrationProvider>
    </SafeAreaProvider>
  );
}

export default App;
