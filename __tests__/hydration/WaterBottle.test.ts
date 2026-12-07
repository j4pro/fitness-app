import { wavePath } from '../../src/hydration/components/WaterBottle';

test('wave surface is periodic and spans past both edges so it can drift seamlessly', () => {
  const d = wavePath(3);
  expect(d.startsWith('M-92 0 Q-80.5 -3 -69 0')).toBe(true);
  const xs = [...d.matchAll(/T(-?[\d.]+) 0/g)].map(m => Number(m[1]));
  // every half-wavelength (23) step, reaching beyond the right edge (92 + one wavelength)
  xs.slice(1).forEach((x, i) => expect(x - xs[i]).toBe(23));
  expect(Math.max(...xs)).toBeGreaterThanOrEqual(92 + 46);
  expect(d.endsWith('V220 H-92 Z')).toBe(true);
});
