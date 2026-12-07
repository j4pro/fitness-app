import {
  actionAmountMl,
  containerName,
  formatAmount,
  formatDuration,
  formatNumber,
  mlToOz,
  ozToMl,
  presetsFor,
} from '../../src/hydration/units';

test('formatAmount', () => {
  expect(formatAmount(400, 'ml')).toBe('400 ml');
  expect(formatAmount(1200, 'ml')).toBe('1.2 L');
  expect(formatAmount(2000, 'ml')).toBe('2 L');
  expect(formatAmount(237, 'oz')).toBe('8 oz');
});

test('conversions', () => {
  expect(ozToMl(8)).toBe(237);
  expect(mlToOz(2500)).toBe(85);
});

test('formatDuration', () => {
  expect(formatDuration(380)).toBe('6 h');
  expect(formatDuration(45)).toBe('45 min');
});

test('formatNumber uses thousands separators', () => {
  expect(formatNumber(1300)).toBe('1,300');
  expect(formatNumber(250)).toBe('250');
});

test('presets', () => {
  expect(presetsFor('ml')).toEqual([150, 250, 500]);
  expect(presetsFor('oz')).toEqual([148, 237, 473]);
});

test('notification action amount', () => {
  expect(actionAmountMl('ml')).toBe(250);
  expect(actionAmountMl('oz')).toBe(237);
});

test('containerName follows the quick-add presets', () => {
  expect(containerName(150, 'ml')).toBe('Cup');
  expect(containerName(250, 'ml')).toBe('Glass');
  expect(containerName(500, 'ml')).toBe('Bottle');
  expect(containerName(300, 'ml')).toBe('Custom');
  expect(containerName(237, 'oz')).toBe('Glass');
});
