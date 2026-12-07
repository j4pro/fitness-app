import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './RootStack';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

let pendingHydration = false;

/** Opens the Hydration tab now, or as soon as navigation is ready. */
export function openHydrationTab(): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate('Tabs', { screen: 'Hydration' });
  } else {
    pendingHydration = true;
  }
}

/** Call from NavigationContainer's onReady. */
export function flushPendingNavigation(): void {
  if (pendingHydration && navigationRef.isReady()) {
    pendingHydration = false;
    navigationRef.navigate('Tabs', { screen: 'Hydration' });
  }
}
