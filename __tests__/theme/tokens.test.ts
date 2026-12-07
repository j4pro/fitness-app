import { tokens } from '../../src/theme/tokens';

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const c = tokens.color;

test('uses the Calm Sage palette', () => {
  expect(c).toMatchObject({
    bg: '#EFF2EE',
    card: '#F8FAF7',
    charcoal: '#232A25',
    muted: '#626B64',
    accent: '#4E8A68',
    accentOnDark: '#6FAE89',
    surfaceDark: '#28322C',
    onDark: '#E9EEE9',
    danger: '#B5524A',
  });
});

test('avoids pure white and pure black', () => {
  const all = Object.values(c).filter(v => v.startsWith('#'));
  expect(all).not.toContain('#FFFFFF');
  expect(all).not.toContain('#000000');
});

test('text stays readable: AAA for body, AA for secondary', () => {
  expect(contrast(c.charcoal, c.card)).toBeGreaterThanOrEqual(7);
  expect(contrast(c.charcoal, c.bg)).toBeGreaterThanOrEqual(7);
  expect(contrast(c.muted, c.card)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(c.onDark, c.surfaceDark)).toBeGreaterThanOrEqual(7);
});

test('but softer than pure black on white', () => {
  expect(contrast(c.charcoal, c.card)).toBeLessThan(16);
});

test('buttons, ring and delete meet the 3:1 minimum', () => {
  expect(contrast(c.card, c.accent)).toBeGreaterThanOrEqual(3);
  expect(contrast(c.accentOnDark, c.surfaceDark)).toBeGreaterThanOrEqual(3);
  expect(contrast(c.danger, c.card)).toBeGreaterThanOrEqual(3);
  expect(contrast(c.danger, c.dangerSoft)).toBeGreaterThanOrEqual(3);
});

test('text on the soft green pill meets AA', () => {
  expect(contrast(c.accentDeep, c.accentSoft)).toBeGreaterThanOrEqual(4.5);
});
