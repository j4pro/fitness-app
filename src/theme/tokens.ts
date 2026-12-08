import { Platform } from 'react-native';
import { palettes } from './theme';

export const tokens = {
  // "Calm Sage": off-white instead of pure white, soft green-charcoal instead
  // of black, and a muted mid-spectrum green accent for low-glare reading.
  // Transitional: components move to useColors()/makeStyles (theme.ts).
  color: palettes.light,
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

  // Soft, generous corners (Sage Glass).
  radius: { sm: 8, md: 12, button: 14, tile: 18, card: 24, xl: 26, pill: 999 },
  space: { xs: 4, s: 8, m: 12, l: 16, xl: 24 },
  font: { title: 30, h2: 20, body: 15, small: 12 },
} as const;

export type Tokens = typeof tokens;
