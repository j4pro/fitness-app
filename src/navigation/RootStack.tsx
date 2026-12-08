import React from 'react';
import type { NavigatorScreenParams } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { dayKey } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { BurnScreen } from '../burn/BurnScreen';
import { DayScreen } from '../hydration/screens/DayScreen';
import { FuelScreen } from '../fuel/FuelScreen';
import { MoveScreen } from '../move/MoveScreen';
import { RestScreen } from '../rest/RestScreen';
import { HydrationScreen } from '../hydration/screens/HydrationScreen';
import { RootTabs, type RootTabParamList } from './RootTabs';

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList> | undefined;
  /** `from` names the back pill ("Home", "Features"). */
  Hydrate: { from?: string } | undefined;
  Move: { from?: string } | undefined;
  Burn: { from?: string } | undefined;
  Fuel: { from?: string } | undefined;
  Rest: { from?: string } | undefined;
  Day: { key: string };
};

let statsRequests = 0;

function HydrateRoute({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'Hydrate'>) {
  const { now } = useHydrationDeps();
  return (
    <HydrationScreen
      back={{
        label: route.params?.from ?? 'Home',
        onPress: () => navigation.goBack(),
      }}
      onOpenHistory={range =>
        navigation.navigate('Tabs', {
          screen: 'Stats',
          params: { feature: 'hydrate', range, at: ++statsRequests },
        })
      }
      onOpenDay={key => {
        if (key !== dayKey(now())) {
          navigation.navigate('Day', { key });
        }
      }}
    />
  );
}

const Stack = createNativeStackNavigator<RootStackParamList>();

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

function MoveRoute({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'Move'>) {
  return (
    <MoveScreen
      backLabel={route.params?.from ?? 'Home'}
      onBack={() => navigation.goBack()}
    />
  );
}

function BurnRoute({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'Burn'>) {
  return (
    <BurnScreen
      backLabel={route.params?.from ?? 'Home'}
      onBack={() => navigation.goBack()}
    />
  );
}

function FuelRoute({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'Fuel'>) {
  return (
    <FuelScreen
      backLabel={route.params?.from ?? 'Home'}
      onBack={() => navigation.goBack()}
    />
  );
}

function RestRoute({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'Rest'>) {
  return (
    <RestScreen
      backLabel={route.params?.from ?? 'Home'}
      onBack={() => navigation.goBack()}
    />
  );
}

/** Tabs at the root; feature screens and past days push on top. */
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
      <Stack.Screen name="Hydrate" component={HydrateRoute} />
      <Stack.Screen name="Move" component={MoveRoute} />
      <Stack.Screen name="Burn" component={BurnRoute} />
      <Stack.Screen name="Fuel" component={FuelRoute} />
      <Stack.Screen name="Rest" component={RestRoute} />
      <Stack.Screen name="Day" component={DayRoute} />
    </Stack.Navigator>
  );
}
