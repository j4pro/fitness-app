import React from 'react';
import type { NavigatorScreenParams } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { DayScreen } from '../hydration/screens/DayScreen';
import { HistoryScreen } from '../hydration/screens/HistoryScreen';
import { RootTabs, type RootTabParamList } from './RootTabs';

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList> | undefined;
  History: undefined;
  Day: { key: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function HistoryRoute({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'History'>) {
  return (
    <HistoryScreen
      onBack={() => navigation.goBack()}
      onOpenDay={key => navigation.navigate('Day', { key })}
    />
  );
}

function DayRoute({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'Day'>) {
  return (
    <DayScreen
      dayKey={route.params.key}
      onBack={() => navigation.goBack()}
      onChangeDay={key => navigation.setParams({ key })}
    />
  );
}

/** Tabs at the root, with History and past days pushed on top. */
export function RootStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        // Native push: slide in from the right, swipe from anywhere to go back.
        animation: 'slide_from_right',
        gestureEnabled: true,
        fullScreenGestureEnabled: true,
      }}
    >
      <Stack.Screen name="Tabs" component={RootTabs} />
      <Stack.Screen name="History" component={HistoryRoute} />
      <Stack.Screen name="Day" component={DayRoute} />
    </Stack.Navigator>
  );
}
