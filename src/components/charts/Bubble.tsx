import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '../../theme/theme';
import { Text } from '../Text';

const W = 92;

/** Small dark value bubble centred over x, kept inside the chart. */
export function Bubble({
  x,
  y,
  width,
  text,
}: {
  x: number;
  y: number;
  width: number;
  text: string;
}) {
  const styles = useStyles();
  const left = Math.max(0, Math.min(width - W, x - W / 2));
  return (
    <View pointerEvents="none" style={[styles.wrap, { left, top: y }]}>
      <View style={styles.bubble}>
        <Text numberOfLines={1} style={styles.text}>
          {text}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  wrap: { position: 'absolute', width: W, alignItems: 'center' },
  bubble: {
    backgroundColor: color.charcoal,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  text: { fontSize: 12, fontWeight: '800', color: color.bgTop },
}));
