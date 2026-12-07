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

const { color, space, shadow } = tokens;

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

/** Edge-to-edge frosted bar; the active tab lifts out of it as a dark circle. */
export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.wrap}>
      {/* Edge to edge: the bar runs under the home indicator, its items sit above it. */}
      <View
        style={[
          styles.bar,
          {
            height: BAR + Math.max(insets.bottom - 12, 8),
            paddingBottom: Math.max(insets.bottom - 12, 8) + 6,
          },
        ]}
      >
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

const BUBBLE = 50;
const BAR = 58;

const styles = StyleSheet.create({
  wrap: {
    paddingTop: space.l + 4,
    backgroundColor: 'transparent',
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: space.s,
    backgroundColor: color.card,
    // Square, edge-to-edge bar with a hairline, like a native tab bar.
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(35,42,37,0.12)',
  },
  item: { flex: 1, alignItems: 'center', gap: 3 },
  bubble: {
    width: BUBBLE,
    height: BUBBLE,
    borderRadius: BUBBLE / 2,
    marginTop: -24,
    backgroundColor: color.surfaceDark,
    borderWidth: 4,
    borderColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lifted,
  },
  label: { fontSize: 11, fontWeight: '600', color: color.tabInactive },
  labelOn: { color: color.charcoal, fontWeight: '800' },
});
