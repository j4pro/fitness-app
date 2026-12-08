import React, { createContext, useContext } from 'react';
import {
  Platform,
  StyleSheet,
  useColorScheme,
  type ImageStyle,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

export type Scheme = 'light' | 'dark';

// Android paints elevation under a view, so translucent glass shows a grey
// box there; it gets a solid, pre-blended tint instead (see glassSolid).
const android = Platform.OS === 'android';

const light = {
  // text
  charcoal: '#1E2622',
  charcoalSoft: '#2C3630',
  muted: '#45514A',
  ink: '#1A201C',
  // surfaces
  bg: '#DCE6DF',
  bgTop: '#E6EEE8',
  bgBottom: '#C3D3C9',
  bgGlow: '#F3F7F4',
  bgGlow2: '#D3E2D8',
  card: '#F4F8F5',
  glass: android ? '#EEF3EF' : 'rgba(255,255,255,0.5)',
  glassSolid: '#EEF3EF',
  glassBorder: 'rgba(255,255,255,0.75)',
  track: '#D3DED6',
  scrim: 'rgba(16,22,19,0.45)',
  // brand + accents
  accent: '#3E8A65',
  accentOnDark: '#6FAE89',
  accentSoft: '#DCE8DF',
  accentDeep: '#2F6B4D',
  onAccent: '#F4F8F5',
  onAccentSub: '#CFE6D8',
  heroTop: '#3E8A65',
  heroBottom: '#1F4A38',
  amber: '#E39B4E',
  coral: '#D9704C',
  coralTop: '#E79A72',
  coralBottom: '#B65C40',
  danger: '#B5524A',
  dangerSoft: '#F3E4E1',
  waterTop: '#8FD6AE',
  waterPale: '#A9C9B4',
  brandDark: '#1E2621',
  // dark surfaces (toast, selected pills)
  surfaceDark: '#1E2622',
  onDark: '#E9EEE9',
  onDarkMuted: '#A3ADA6',
  onDarkSub: '#93A79A',
  onDarkTrack: 'rgba(233,238,233,0.12)',
  // tab bar capsule
  nav: '#1E2622',
  navIcon: '#A9B6AD',
  navOn: '#5FD39A',
  navOnText: '#0F2A1D',
  tabFrom: '#8EF0BA',
  tabTo: '#2FB57A',
  navEdge: 'rgba(255,255,255,0.06)',
  tabInactive: '#A9B6AD',
  // bottle drawn on glass
  bottleFill: 'rgba(255,255,255,0.55)',
  bottleStroke: 'rgba(255,255,255,0.95)',
  bottleCap: '#1E2622',
};

export type Palette = { [K in keyof typeof light]: string };

const dark: Palette = {
  charcoal: '#EEF2EF',
  charcoalSoft: '#C9D3CC',
  muted: '#93A097',
  ink: '#0E1210',
  bg: '#111613',
  bgTop: '#16201B',
  bgBottom: '#0E1210',
  bgGlow: '#22382C',
  bgGlow2: '#16241D',
  card: '#1A201C',
  glass: android ? '#1B221E' : 'rgba(255,255,255,0.06)',
  glassSolid: '#1B221E',
  glassBorder: 'rgba(255,255,255,0.09)',
  track: '#2A332D',
  scrim: 'rgba(0,0,0,0.55)',
  accent: '#3E8A65',
  accentOnDark: '#9BE3B5',
  accentSoft: '#1F3329',
  accentDeep: '#9BE3B5',
  onAccent: '#F4F8F5',
  onAccentSub: '#CFE6D8',
  heroTop: '#3E8A65',
  heroBottom: '#1F4A38',
  amber: '#F2B66D',
  coral: '#E0855F',
  coralTop: '#E79A72',
  coralBottom: '#B65C40',
  danger: '#E58A80',
  dangerSoft: '#3A2522',
  waterTop: '#8FD6AE',
  waterPale: '#A9C9B4',
  brandDark: '#1E2621',
  surfaceDark: '#28322C',
  onDark: '#E9EEE9',
  onDarkMuted: '#A3ADA6',
  onDarkSub: '#93A79A',
  onDarkTrack: 'rgba(233,238,233,0.12)',
  nav: '#242C27',
  navIcon: '#7F8B83',
  navOn: '#5FD39A',
  navOnText: '#0F2A1D',
  tabFrom: '#8EF0BA',
  tabTo: '#2FB57A',
  navEdge: 'rgba(255,255,255,0.14)',
  tabInactive: '#7F8B83',
  bottleFill: 'rgba(233,238,233,0.06)',
  bottleStroke: 'rgba(233,238,233,0.25)',
  bottleCap: '#9BE3B5',
};

export const palettes: Record<Scheme, Palette> = { light, dark };

const SchemeContext = createContext<Scheme>('light');

/** Follows the phone's appearance; `scheme` forces one (tests, previews). */
export function ThemeProvider({
  scheme,
  children,
}: {
  scheme?: Scheme;
  children?: React.ReactNode;
}) {
  const system = useColorScheme();
  const value: Scheme = scheme ?? (system === 'dark' ? 'dark' : 'light');
  return React.createElement(SchemeContext.Provider, { value }, children);
}

export const useScheme = (): Scheme => useContext(SchemeContext);
export const useColors = (): Palette => palettes[useScheme()];

/** Styles built from the active palette, created once per scheme. */
export function makeStyles<
  T extends Record<string, ViewStyle | TextStyle | ImageStyle>,
>(build: (c: Palette) => T): () => T {
  const cache: Partial<Record<Scheme, T>> = {};
  return function useStyles() {
    const scheme = useScheme();
    return (cache[scheme] ??= StyleSheet.create(build(palettes[scheme])));
  };
}
