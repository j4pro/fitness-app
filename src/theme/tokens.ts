import { Platform } from 'react-native';

export const tokens = {
  // "Calm Sage": off-white instead of pure white, soft green-charcoal instead
  // of black, and a muted mid-spectrum green accent for low-glare reading.
  color: {
    charcoal: '#232A25',
    charcoalSoft: '#2C3630',
    ink: '#1A201C',
    surfaceDark: '#28322C',
    accent: '#4E8A68',
    accentOnDark: '#6FAE89',
    accentSoft: '#DCE8DF',
    // Darker green for text/icons on accentSoft (4.7:1, passes AA).
    accentDeep: '#3A6E52',
    danger: '#B5524A',
    dangerSoft: '#F3E4E1',
    bg: '#EFF2EE',
    track: '#DFE4DE',
    card: '#F8FAF7',
    muted: '#626B64',
    onAccent: '#F8FAF7',
    onDark: '#E9EEE9',
    onDarkMuted: '#A3ADA6',
    onDarkTrack: 'rgba(233,238,233,0.1)',
    scrim: 'rgba(26,32,28,0.45)',
    // Soft-glass direction
    bgGlow: '#D6E6DA',
    bgGlow2: '#E4EDE2',
    // Android paints elevation shadows underneath the view, so a translucent
    // surface shows a grey box through it. Use the same tint, pre-blended.
    glass: Platform.OS === 'android' ? '#F8FAF8' : 'rgba(255,255,255,0.58)',
    glassBorder: 'rgba(255,255,255,0.9)',
    heroTop: '#2F3B33',
    heroBottom: '#1E2621',
    // Splash + status-bar band: same deep green-charcoal as the app icon.
    brandDark: '#1E2621',
    waterTop: '#8CC3A2',
    waterPale: '#A9C9B4',
    onDarkSub: '#93A79A',
    tabInactive: '#7B857D',
  },
  shadow: {
    // Android's elevation shadow sits under the whole view and shows through
    // whenever a card is faded (press, screen transitions). boxShadow only
    // paints outside the edge, so light cards use it there.
    card: Platform.select({
      android: { boxShadow: '0px 6px 14px rgba(40,60,45,0.10)' },
      default: {
        shadowColor: '#283C2D',
        shadowOpacity: 0.1,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 8 },
      },
    }),
    lifted: {
      shadowColor: '#1E2822',
      shadowOpacity: 0.28,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
  },

  // Restrained corners: refined rather than bubbly.
  radius: { sm: 8, md: 10, button: 12, tile: 14, card: 16, xl: 20, pill: 999 },
  space: { xs: 4, s: 8, m: 12, l: 16, xl: 24 },
  font: { title: 30, h2: 20, body: 15, small: 12 },
} as const;

export type Tokens = typeof tokens;
