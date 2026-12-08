import React from 'react';
import { Pressable, View } from 'react-native';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { Text } from './Text';

const { radius, space, font } = tokens;

interface Props<K extends string> {
  options: { key: K; label: string }[];
  value: K;
  onChange(key: K): void;
}

/** Row of glass pills; the selected one is filled. */
export function Segment<K extends string>({
  options,
  value,
  onChange,
}: Props<K>) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {options.map(o => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            testID={`seg-${o.key}`}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={({ pressed }) => [
              styles.item,
              on && styles.on,
              pressed && !on && styles.pressed,
            ]}
          >
            <Text style={[styles.text, on && styles.textOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(color => ({
  row: { flexDirection: 'row', gap: space.xs + 2 },
  item: {
    paddingHorizontal: space.m + 1,
    paddingVertical: space.s,
    borderRadius: radius.pill,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  on: { backgroundColor: color.charcoal, borderColor: color.charcoal },
  pressed: { opacity: 0.7 },
  text: {
    fontSize: font.small + 0.5,
    fontWeight: '700',
    color: color.charcoal,
  },
  textOn: { color: color.bgTop },
}));
