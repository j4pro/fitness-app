import React from 'react';
import { View, type ViewProps } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

/** Translucent card with a light edge and soft shadow. */
export function Glass({ style, ...rest }: ViewProps) {
  const styles = useStyles();
  return <View {...rest} style={[styles.glass, style]} />;
}

const useStyles = makeStyles(color => ({
  glass: {
    backgroundColor: color.glass,
    borderColor: color.glassBorder,
    borderWidth: 1,
    borderRadius: tokens.radius.card,
    ...tokens.shadow.card,
  },
}));
