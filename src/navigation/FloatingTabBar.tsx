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

/** Edge-to-edge frosted bar; the active tab lifts out of it as a dark circle. */
export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.wrap}>
      {/* Edge to edge: the bar runs under the home indicator, its items sit above it. */}
      <View
        style={[
          styles.bar,
          { height: BAR + insets.bottom, paddingBottom: insets.bottom + 9 },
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

const BUBBLE = 54;
const BAR = 66;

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
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: space.s,
    backgroundColor: 'rgba(248,250,247,0.96)',
    borderTopWidth: 1,
    borderColor: color.glassBorder,
    // Shadow cast upwards onto the content above.
    shadowColor: '#283C2D',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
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
