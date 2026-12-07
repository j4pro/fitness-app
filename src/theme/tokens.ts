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
  },

  radius: { card: 24, pill: 999, button: 16 },
  space: { xs: 4, s: 8, m: 12, l: 16, xl: 24 },
  font: { title: 28, h2: 20, body: 15, small: 12 },
} as const;

export type Tokens = typeof tokens;
