import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../components/Text';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DropIcon,
  HomeOutlineIcon,
  UserOutlineIcon,
} from '../components/icons';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';

const { space, shadow } = tokens;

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

/**
 * Edge-to-edge bar. One raised dark circle glides (spring) to the active tab
 * and its icon pops in; the tab's own icon slot stays put so labels never jump.
 */
export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const styles = useStyles();
  const color = useColors();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const pos = useRef(new Animated.Value(state.index)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const pad = Math.max(insets.bottom - 12, 8);

  useEffect(() => {
    Animated.spring(pos, {
      toValue: state.index,
      damping: 16,
      stiffness: 180,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
    pop.setValue(0.6);
    Animated.spring(pop, {
      toValue: 1,
      damping: 9,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [state.index, pos, pop]);

  const n = state.routes.length;
  const itemW = width ? (width - space.s * 2) / n : 0;
  const active = state.routes[state.index];
  const ActiveIcon = (TABS[active.name] ?? TABS.Home).Icon;

  return (
    <View style={styles.wrap}>
      <View
        onLayout={e => setWidth(e.nativeEvent.layout.width)}
        style={[styles.bar, { height: BAR + pad, paddingBottom: pad + 6 }]}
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
              {/* the circle covers the active tab's slot */}
              <View style={focused && styles.hidden}>
                <Icon size={22} color={color.tabInactive} />
              </View>
              <Text style={[styles.label, focused && styles.labelOn]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
        {width ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.bubble,
              {
                bottom: pad + 6 + LABEL_H + 3 + 11 - BUBBLE / 2 + LIFT,
                transform: [
                  {
                    translateX: pos.interpolate({
                      inputRange: [0, n - 1],
                      outputRange: [
                        space.s + itemW / 2 - BUBBLE / 2,
                        space.s + itemW * (n - 1) + itemW / 2 - BUBBLE / 2,
                      ],
                    }),
                  },
                ],
              },
            ]}
          >
            <Animated.View style={{ transform: [{ scale: pop }] }}>
              <ActiveIcon size={22} color={color.waterTop} />
            </Animated.View>
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const LABEL_H = 14;
const LIFT = 14;
const BUBBLE = 50;
const BAR = 58;

const useStyles = makeStyles(color => ({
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
  hidden: { opacity: 0 },
  bubble: {
    position: 'absolute',
    left: 0,
    width: BUBBLE,
    height: BUBBLE,
    borderRadius: BUBBLE / 2,
    backgroundColor: color.surfaceDark,
    borderWidth: 4,
    borderColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.lifted,
  },
  label: {
    fontSize: 11,
    lineHeight: LABEL_H,
    fontWeight: '600',
    color: color.tabInactive,
  },
  labelOn: { color: color.charcoal, fontWeight: '800' },
}));
