import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DropIcon,
  HomeIcon,
  PersonIcon,
  SparkleIcon,
} from '../components/icons';
import { tokens } from '../theme/tokens';

const { color, radius, space } = tokens;

const ICONS: Record<string, typeof HomeIcon> = {
  Home: HomeIcon,
  Hydration: DropIcon,
};

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.l) }]}
    >
      <View style={styles.side} accessibilityLabel="Profile">
        <PersonIcon color={color.charcoal} />
      </View>
      <View style={styles.pill}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const Icon = ICONS[route.name] ?? HomeIcon;
          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="tab"
              accessibilityLabel={route.name}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name);
                }
              }}
              style={[styles.tab, focused && styles.tabActive]}
            >
              <Icon color={focused ? color.onAccent : color.muted} />
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.side, styles.accent]} accessibilityLabel="Coach">
        <SparkleIcon color={color.onAccent} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingTop: space.s,
    backgroundColor: color.bg,
  },
  side: {
    width: 52,
    height: 52,
    borderRadius: radius.button + 2,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accent: { backgroundColor: color.accent },
  pill: {
    flexDirection: 'row',
    backgroundColor: color.track,
    borderRadius: radius.pill,
    padding: space.xs,
    gap: space.xs,
  },
  tab: {
    width: 56,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: color.accent },
});
