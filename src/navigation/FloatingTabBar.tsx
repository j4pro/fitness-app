import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChartIcon,
  GridIcon,
  HomeOutlineIcon,
  UserOutlineIcon,
} from '../components/icons';
import { GradientFill } from '../components/GradientFill';
import { Text } from '../components/Text';
import { useReducedMotion } from '../components/motion';
import { makeStyles, useColors } from '../theme/theme';
import { tokens } from '../theme/tokens';

const { space, shadow } = tokens;

type IconCmp = (p: { size?: number; color: string }) => React.JSX.Element;
const TABS: Record<string, { label: string; Icon: IconCmp }> = {
  Home: { label: 'Home', Icon: HomeOutlineIcon },
  Features: { label: 'Features', Icon: GridIcon },
  Stats: { label: 'Stats', Icon: ChartIcon },
  Profile: { label: 'Profile', Icon: UserOutlineIcon },
};

const ITEM = 46;
// Open pill width: icon bubble + gap + padding, plus room for the label.
const activeWidth = (label: string) => 66 + label.length * 9;
const PAD = 6;

/** Height the bar occupies above the bottom inset, for screen padding. */
export const TAB_BAR_SPACE = ITEM + PAD * 2 + 16;

function Tab({
  name,
  focused,
  onPress,
}: {
  name: string;
  focused: boolean;
  onPress(): void;
}) {
  const styles = useStyles();
  const color = useColors();
  const reduced = useReducedMotion();
  const { label, Icon } = TABS[name] ?? TABS.Home;
  const t = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) {
      t.setValue(focused ? 1 : 0);
      return;
    }
    Animated.spring(t, {
      toValue: focused ? 1 : 0,
      damping: 18,
      stiffness: 220,
      mass: 0.8,
      useNativeDriver: false,
    }).start();
  }, [focused, reduced, t]);

  return (
    <Pressable
      testID={`tab-${name}`}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
    >
      <Animated.View
        style={[
          styles.item,
          focused && styles.itemOn,
          {
            width: t.interpolate({
              inputRange: [0, 1],
              outputRange: [ITEM, activeWidth(label)],
            }),
          },
        ]}
      >
        {focused ? (
          <Animated.View style={[styles.fill, { opacity: t }]}>
            {/* Drawn at full width and clipped, so the growing pill reveals it. */}
            <View style={{ width: activeWidth(label), height: ITEM }}>
              <GradientFill
                id={`tab-${name}`}
                from={color.tabFrom}
                to={color.tabTo}
              />
            </View>
          </Animated.View>
        ) : null}
        <View style={focused ? styles.bubble : undefined}>
          <Icon size={19} color={focused ? color.navOnText : color.navIcon} />
        </View>
        {focused ? (
          <Animated.View style={{ opacity: t }}>
            <Text
              testID={`tab-label-${name}`}
              numberOfLines={1}
              style={styles.label}
            >
              {label}
            </Text>
          </Animated.View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Floating dark capsule. Inactive tabs are icons; the active one springs open
 * into a labelled pill.
 */
export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom - 6, space.l) }]}
    >
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          return (
            <Tab
              key={route.key}
              name={route.name}
              focused={focused}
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
            />
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    gap: 4,
    padding: PAD,
    borderRadius: 999,
    backgroundColor: color.nav,
    // A hairline edge keeps the capsule visible on dark backgrounds.
    borderWidth: 1,
    borderColor: color.navEdge,
    ...shadow.lifted,
  },
  item: {
    height: ITEM,
    borderRadius: ITEM / 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  itemOn: {
    justifyContent: 'flex-start',
    paddingLeft: 5,
    shadowColor: color.tabTo,
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  fill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: ITEM / 2,
    overflow: 'hidden',
  },
  bubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 14, fontWeight: '800', color: color.navOnText },
}));
