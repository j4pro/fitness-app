export const tokens = {
  color: {
    charcoal: '#18181B',
    charcoalSoft: '#27272A',
    ink: '#09090B',
    accent: '#F97316',
    accentSoft: '#FED7AA',
    danger: '#EF4444',
    dangerSoft: '#FEE2E2',
    bg: '#F4F4F5',
    track: '#E4E4E7',
    card: '#FFFFFF',
    muted: '#71717A',
    white: '#FFFFFF',
    onDarkMuted: '#A1A1AA',
    onDarkTrack: 'rgba(255,255,255,0.1)',
    scrim: 'rgba(9,9,11,0.45)',
  },
  radius: { card: 24, pill: 999, button: 16 },
  space: { xs: 4, s: 8, m: 12, l: 16, xl: 24 },
  font: { title: 28, h2: 20, body: 15, small: 12 },
} as const;

export type Tokens = typeof tokens;
