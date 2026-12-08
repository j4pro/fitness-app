import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  makeStyles,
  palettes,
  ThemeProvider,
  type Palette,
} from '../../src/theme/theme';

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

test('both palettes define the same colours', () => {
  expect(Object.keys(palettes.dark).sort()).toEqual(
    Object.keys(palettes.light).sort(),
  );
});

describe.each(['light', 'dark'] as const)('%s palette', scheme => {
  const c: Palette = palettes[scheme];

  test('avoids pure white and pure black', () => {
    const all = Object.values(c).filter(v => v.startsWith('#'));
    expect(all).not.toContain('#FFFFFF');
    expect(all).not.toContain('#000000');
  });

  test('text: AAA for body, AA for secondary, on bg and cards', () => {
    for (const surface of [c.card, c.bgTop, c.bgBottom]) {
      expect(contrast(c.charcoal, surface)).toBeGreaterThanOrEqual(7);
      expect(contrast(c.muted, surface)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(c.onDark, c.surfaceDark)).toBeGreaterThanOrEqual(7);
  });

  test('buttons, nav and accents meet the 3:1 minimum', () => {
    expect(contrast(c.onAccent, c.accent)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.onAccent, c.heroBottom)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.navOnText, c.navOn)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.navIcon, c.nav)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.danger, c.card)).toBeGreaterThanOrEqual(3);
    expect(contrast(c.accentDeep, c.accentSoft)).toBeGreaterThanOrEqual(4.5);
  });
});

test('makeStyles builds per scheme and reuses the result', () => {
  const useStyles = makeStyles(c => ({ box: { backgroundColor: c.card } }));
  const seen: unknown[] = [];
  function Probe() {
    seen.push(useStyles());
    return null;
  }
  let r: ReactTestRenderer.ReactTestRenderer;
  ReactTestRenderer.act(() => {
    r = ReactTestRenderer.create(
      React.createElement(
        ThemeProvider,
        { scheme: 'dark' },
        React.createElement(Probe),
      ),
    );
  });
  ReactTestRenderer.act(() => {
    r.update(
      React.createElement(
        ThemeProvider,
        { scheme: 'dark' },
        React.createElement(Probe),
      ),
    );
  });
  expect(seen[0]).toEqual({ box: { backgroundColor: palettes.dark.card } });
  expect(seen[1]).toBe(seen[0]);
  ReactTestRenderer.act(() => {
    r.update(
      React.createElement(
        ThemeProvider,
        { scheme: 'light' },
        React.createElement(Probe),
      ),
    );
  });
  expect(seen[2]).toEqual({ box: { backgroundColor: palettes.light.card } });
});
