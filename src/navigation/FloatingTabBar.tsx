import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DropIcon,
  HomeOutlineIcon,
  UserOutlineIcon,
} from '../components/icons';
import { tokens } from '../theme/tokens';

const { color, radius, space, shadow } = tokens;

const TABS: Record<
  string,
  {
    label: string;
    Icon: (p: { size?: number; color: string }) => React.JSX.Element;
  }
> = {
  Home: { label: 'Home', Icon: HomeOutlineIcon },
  Hydration: { label: 'Water', Icon: DropIcon },
  Profile: { label: 'Profile', Icon: UserOutlineIcon },
};

/** Frosted bar; the active tab lifts out of it as a dark circle. */
export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      // Float just above the home indicator rather than a full safe-area height above it.
      style={[
        styles.wrap,
        { paddingBottom: Math.max(insets.bottom - 20, space.s + 2) },
      ]}
    >
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { label, Icon } = TABS[route.name] ?? TABS.Home;
          return (
            <Pressable
              key={route.key}
              testID={`tab-${route.name}`}
              accessibilityRole="tab"
              accessibilityLabel={label}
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
              style={styles.item}
            >
              {focused ? (
                <View style={styles.bubble}>
                  <Icon size={22} color={color.waterTop} />
                </View>
              ) : (
                <Icon size={22} color={color.tabInactive} />
              )}
              <Text style={[styles.label, focused && styles.labelOn]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const BUBBLE = 54;

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: space.l + 2,
    paddingTop: space.l + 4,
    backgroundColor: 'transparent',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    height: 66,
    borderRadius: radius.xl,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingBottom: 9,
    backgroundColor: 'rgba(248,250,247,0.92)',
    borderWidth: 1,
    borderColor: color.glassBorder,
    ...shadow.card,
  },
  item: { flex: 1, alignItems: 'center', gap: 4 },
  bubble: {
    width: BUBBLE,
    height: BUBBLE,
    borderRadius: BUBBLE / 2,
    marginTop: -30,
    backgroundColor: color.surfaceDark,
    borderWidth: 5,
    borderColor: color.bg,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lifted,
  },
  label: { fontSize: 10.5, fontWeight: '600', color: color.tabInactive },
  labelOn: { color: color.charcoal, fontWeight: '800' },
});
