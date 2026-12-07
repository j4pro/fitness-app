import { MMKV } from 'react-native-mmkv';
import notifee from '@notifee/react-native';
import Svg from 'react-native-svg';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

test('native libraries load under Jest', async () => {
  const s = new MMKV({ id: 'test' });
  s.set('k', 'v');
  expect(s.getString('k')).toBe('v');
  await expect(notifee.getTriggerNotificationIds()).resolves.toBeDefined();
  expect(Svg).toBeDefined();
  expect(NavigationContainer).toBeDefined();
  expect(createBottomTabNavigator).toBeDefined();
});
