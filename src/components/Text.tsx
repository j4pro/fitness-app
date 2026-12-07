import React, { createContext, useContext } from 'react';
import {
  Text as RNText,
  StyleSheet,
  type TextProps,
  type TextStyle,
} from 'react-native';

// Plus Jakarta Sans, bundled in assets/fonts. One file per weight, referenced
// by PostScript name so iOS and Android resolve the same face.
const FACES: Record<number, string> = {
  400: 'PlusJakartaSans-Regular',
  500: 'PlusJakartaSans-Medium',
  600: 'PlusJakartaSans-SemiBold',
  700: 'PlusJakartaSans-Bold',
  800: 'PlusJakartaSans-ExtraBold',
};

export function fontFamilyFor(weight: TextStyle['fontWeight']): string {
  const n =
    weight === 'bold'
      ? 700
      : weight === undefined || weight === 'normal'
      ? 400
      : Number(weight);
  const clamped = Math.min(800, Math.max(400, Math.round(n / 100) * 100));
  return FACES[clamped] ?? FACES[400];
}

const Nested = createContext(false);

/** App text: maps fontWeight to the matching bundled face. */
export function Text({ style, ...rest }: TextProps) {
  const nested = useContext(Nested);
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  const { fontWeight, ...without } = flat;
  // Nested text without its own weight inherits its parent's face.
  const family =
    flat.fontFamily ??
    (nested && fontWeight === undefined
      ? undefined
      : fontFamilyFor(fontWeight));
  return (
    <Nested.Provider value>
      <RNText
        {...rest}
        style={family ? [without, { fontFamily: family }] : without}
      />
    </Nested.Provider>
  );
}
