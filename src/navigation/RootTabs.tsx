import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../home/HomeScreen';
import { FloatingTabBar } from './FloatingTabBar';

export type RootTabParamList = {
  Home: undefined;
  Hydration: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

function HydrationStub() {
  return <View testID="hydration-screen" style={styles.fill} />;
}

const renderTabBar = (props: BottomTabBarProps) => <FloatingTabBar {...props} />;

const styles = StyleSheet.create({ fill: { flex: 1 } });

export function RootTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={renderTabBar}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Hydration" component={HydrationStub} />
    </Tab.Navigator>
  );
}
