import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { tokens } from '../theme/tokens';

/** Translucent card with a light edge and soft shadow. */
export function Glass({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[styles.glass, style]} />;
}

const styles = StyleSheet.create({
  glass: {
    backgroundColor: tokens.color.glass,
    borderColor: tokens.color.glassBorder,
    borderWidth: 1,
    borderRadius: tokens.radius.card,
    ...tokens.shadow.card,
  },
});
