/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee, { EventType } from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import { handleNotificationEvent } from './src/hydration/replan';
import { getAppStore } from './src/hydration/store';
import { openHydrationTab } from './src/navigation/navigationRef';

// Runs for notification events while the app is in the background or killed.
notifee.onBackgroundEvent(async event => {
  if (event.type === EventType.PRESS) {
    // Opened by tapping the reminder: show the Hydration tab once navigation is ready.
    openHydrationTab();
    return;
  }
  await handleNotificationEvent(event, getAppStore(), new Date());
});

AppRegistry.registerComponent(appName, () => App);
