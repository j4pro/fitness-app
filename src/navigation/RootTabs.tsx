import React from 'react';
import { useNavigationState } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  createBottomTabNavigator,
  type BottomTabScreenProps,
} from '@react-navigation/bottom-tabs';
import { dayKey } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { HomeScreen } from '../home/HomeScreen';
import { HistoryScreen, type Range } from '../hydration/screens/HistoryScreen';
import { HydrationScreen } from '../hydration/screens/HydrationScreen';
import { ProfileScreen } from '../profile/ProfileScreen';
import { FloatingTabBar } from './FloatingTabBar';

export type RootTabParamList = {
  Home: undefined;
  Hydration: undefined;
  // `at` makes each request distinct so a repeated choice still applies.
  Stats: { range?: Range; at?: number } | undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();
let statsRequests = 0;

function HydrationRoute({
  navigation,
}: BottomTabScreenProps<RootTabParamList, 'Hydration'>) {
  const { now } = useHydrationDeps();
  // Past days live on the parent stack.
  const stack = navigation.getParent();
  return (
    <HydrationScreen
      onOpenHistory={range =>
        navigation.navigate('Stats', { range, at: ++statsRequests })
      }
      onOpenDay={key => {
        if (key !== dayKey(now())) {
          stack?.navigate('Day', { key });
        }
      }}
    />
  );
}

const TAB_LABELS: Record<string, string> = {
  Home: 'Home',
  Hydration: 'Water',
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
    <HistoryScreen
      tabBack={{
        label: TAB_LABELS[target] ?? 'Home',
        onPress: () =>
          previous ? navigation.goBack() : navigation.navigate('Home'),
      }}
      initialRange={route.params?.range}
      rangeRequestAt={route.params?.at}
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
      <Tab.Screen name="Hydration" component={HydrationRoute} />
      <Tab.Screen name="Stats" component={StatsRoute} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
