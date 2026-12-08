import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';
import { ScreenBackground } from './ScreenBackground';
import { Text } from './Text';

const { radius, space, font } = tokens;
const OFFSCREEN = 700;
const EXIT_MS = 240;

interface Props {
  visible: boolean;
  title?: string;
  onClose(): void;
  /**
   * Called once the sheet is completely gone (native modal dismissed). Open a
   * follow-up sheet from here: iOS refuses to present a second modal while
   * one is still on screen, leaving an invisible overlay that blocks taps.
   */
  onDismissed?(): void;
  testID?: string;
  children: React.ReactNode;
}

/** Drag release decision: far enough or flicked down fast closes the sheet. */
export function shouldDismiss(dy: number, vy: number): boolean {
  return dy > 0 && (dy > 120 || vy > 1.2);
}

/**
 * Bottom sheet with a fading backdrop, a spring entrance, drag-down-to-close,
 * and an exit animation that keeps the last content visible while it slides
 * away.
 */
export function BottomSheet({
  visible,
  title,
  onClose,
  onDismissed,
  testID,
  children,
}: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const lastChildren = useRef(children);
  if (visible) {
    lastChildren.current = children;
  }
  const y = useRef(new Animated.Value(OFFSCREEN)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onDismissedRef = useRef(onDismissed);
  onDismissedRef.current = onDismissed;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.setValue(0);
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(y, {
          toValue: 0,
          damping: 22,
          stiffness: 220,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 0,
          duration: EXIT_MS,
          useNativeDriver: true,
        }),
        Animated.timing(y, {
          toValue: OFFSCREEN,
          duration: EXIT_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setMounted(false);
        if (Platform.OS !== 'ios') {
          onDismissedRef.current?.();
        }
      });
    }
    // `mounted` is read, not tracked: only `visible` drives the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, fade, y, drag]);

  const pan = useRef(
    PanResponder.create({
      // The handle area holds no buttons, so it can own the touch from the start.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (shouldDismiss(g.dy, g.vy)) {
          onCloseRef.current();
        } else {
          Animated.spring(drag, {
            toValue: 0,
            damping: 18,
            stiffness: 260,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  const translateY = Animated.add(y, drag);
  const dim = Animated.multiply(
    fade,
    drag.interpolate({
      inputRange: [0, 300],
      outputRange: [1, 0.4],
      extrapolate: 'clamp',
    }),
  );

  return (
    // Stays mounted (visible=false) after closing so iOS can report onDismiss.
    <Modal
      testID={testID}
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      onDismiss={() => {
        if (Platform.OS === 'ios') {
          onDismissedRef.current?.();
        }
      }}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: dim }]}>
          <Pressable
            testID="sheet-backdrop"
            style={styles.backdrop}
            onPress={onClose}
            accessibilityLabel="Close"
          />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom + space.l,
              transform: [{ translateY }],
            },
          ]}
        >
          <ScreenBackground />
          <View
            testID="sheet-handle"
            {...pan.panHandlers}
            style={styles.handleArea}
          >
            <View style={styles.grab} />
            {title ? <Text style={styles.title}>{title}</Text> : null}
          </View>
          <View style={styles.body}>{lastChildren.current}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles(color => ({
  flex: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: color.scrim },
  sheet: {
    overflow: 'hidden',
    borderTopLeftRadius: radius.xl + 4,
    borderTopRightRadius: radius.xl + 4,
    borderTopWidth: 1,
    borderColor: color.glassBorder,
    paddingHorizontal: space.l + 2,
    backgroundColor: color.bg,
  },
  handleArea: { paddingTop: space.m, paddingBottom: space.s },
  grab: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(35,42,37,0.15)',
    marginBottom: space.s,
  },
  title: {
    fontSize: font.h2,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.4,
  },
  body: { gap: space.s + 2 },
}));
