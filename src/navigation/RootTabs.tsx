import React from 'react';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  createBottomTabNavigator,
  type BottomTabScreenProps,
} from '@react-navigation/bottom-tabs';
import { dayKey } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { HomeScreen } from '../home/HomeScreen';
import { HydrationScreen } from '../hydration/screens/HydrationScreen';
import { ProfileScreen } from '../profile/ProfileScreen';
import { FloatingTabBar } from './FloatingTabBar';

export type RootTabParamList = {
  Home: undefined;
  Hydration: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

function HydrationRoute({
  navigation,
}: BottomTabScreenProps<RootTabParamList, 'Hydration'>) {
  const { now } = useHydrationDeps();
  // History and past days live on the parent stack.
  const stack = navigation.getParent();
  return (
    <HydrationScreen
      onOpenHistory={() => stack?.navigate('History')}
      onOpenDay={key => {
        if (key !== dayKey(now())) {
          stack?.navigate('Day', { key });
        }
      }}
    />
  );
}

const renderTabBar = (props: BottomTabBarProps) => (
  <FloatingTabBar {...props} />
);

export function RootTabs() {
  return (
    <Tab.Navigator
      // Screens shift and cross-fade when switching tabs.
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={renderTabBar}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Hydration" component={HydrationRoute} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
