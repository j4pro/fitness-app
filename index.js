/**
 * @format
 */

import { AppRegistry } from 'react-native';
import notifee from '@notifee/react-native';
import App from './App';
import { name as appName } from './app.json';
import { handleNotificationEvent } from './src/hydration/replan';
import { getAppStore } from './src/hydration/store';

// Runs when a notification action is pressed while the app is in the background or killed.
notifee.onBackgroundEvent(event =>
  handleNotificationEvent(event, getAppStore(), new Date()),
);

AppRegistry.registerComponent(appName, () => App);
