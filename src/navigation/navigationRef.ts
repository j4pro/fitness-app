import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootTabParamList } from './RootTabs';

export const navigationRef = createNavigationContainerRef<RootTabParamList>();

let pendingHydration = false;

/** Opens the Hydration tab now, or as soon as navigation is ready. */
export function openHydrationTab(): void {
  if (navigationRef.isReady()) {
    navigationRef.navigate('Hydration');
  } else {
    pendingHydration = true;
  }
}

/** Call from NavigationContainer's onReady. */
export function flushPendingNavigation(): void {
  if (pendingHydration && navigationRef.isReady()) {
    pendingHydration = false;
    navigationRef.navigate('Hydration');
  }
}
