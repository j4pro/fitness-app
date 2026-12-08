import React from 'react';
import { useNavigationState } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  createBottomTabNavigator,
  type BottomTabScreenProps,
} from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../home/HomeScreen';
import type { Range } from '../hydration/screens/HistoryScreen';
import { StatsScreen } from '../stats/StatsScreen';
import { FeaturesScreen } from '../features/FeaturesScreen';
import type { FeatureId } from '../features/types';
import { ProfileScreen } from '../profile/ProfileScreen';
import { FloatingTabBar } from './FloatingTabBar';

export type RootTabParamList = {
  Home: undefined;
  Features: undefined;
  // `at` makes each request distinct so a repeated choice still applies.
  Stats: { feature?: FeatureId; range?: Range; at?: number } | undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const TAB_LABELS: Record<string, string> = {
  Home: 'Home',
  Features: 'Features',
  Profile: 'Profile',
};

function StatsRoute({
  navigation,
  route,
}: BottomTabScreenProps<RootTabParamList, 'Stats'>) {
  // The tab visited before Stats (tabs keep history, see backBehavior).
  const previous = useNavigationState(state => {
    const history = (state.history ?? []) as { type: string; key?: string }[];
    const keys = history.filter(h => h.type === 'route').map(h => h.key);
    const prevKey = keys[keys.length - 2];
    return state.routes.find(r => r.key === prevKey)?.name;
  });
  const target = previous && previous !== 'Stats' ? previous : 'Home';
  return (
    <StatsScreen
      feature={route.params?.feature}
      initialRange={route.params?.range}
      rangeRequestAt={route.params?.at}
      tabBack={{
        label: TAB_LABELS[target] ?? 'Home',
        onPress: () =>
          previous ? navigation.goBack() : navigation.navigate('Home'),
      }}
      onOpenDay={key => navigation.getParent()?.navigate('Day', { key })}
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
      // Back from Stats returns to the tab you came from.
      backBehavior="history"
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Features" component={FeaturesScreen} />
      <Tab.Screen name="Stats" component={StatsRoute} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
