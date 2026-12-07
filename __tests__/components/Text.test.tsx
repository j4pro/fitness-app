import React from 'react';
import { StyleSheet } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { fontFamilyFor, Text } from '../../src/components/Text';

function hostStyles(el: React.ReactElement) {
  let r!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    r = ReactTestRenderer.create(el);
  });
  return r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => StyleSheet.flatten(n.props.style) ?? {});
}

test('maps weights to Plus Jakarta Sans faces', () => {
  expect(fontFamilyFor(undefined)).toBe('PlusJakartaSans-Regular');
  expect(fontFamilyFor('500')).toBe('PlusJakartaSans-Medium');
  expect(fontFamilyFor('600')).toBe('PlusJakartaSans-SemiBold');
  expect(fontFamilyFor('bold')).toBe('PlusJakartaSans-Bold');
  expect(fontFamilyFor(800)).toBe('PlusJakartaSans-ExtraBold');
  expect(fontFamilyFor('900')).toBe('PlusJakartaSans-ExtraBold');
  expect(fontFamilyFor('300')).toBe('PlusJakartaSans-Regular');
});

test('replaces fontWeight with the matching face so Android renders it too', () => {
  const [s] = hostStyles(
    <Text style={{ fontSize: 20, fontWeight: '800', color: 'red' }}>Hi</Text>,
  );
  expect(s.fontFamily).toBe('PlusJakartaSans-ExtraBold');
  expect(s.fontWeight).toBeUndefined();
  expect(s.fontSize).toBe(20);
  expect(s.color).toBe('red');
});

test('plain text gets the regular face', () => {
  const [s] = hostStyles(<Text>Hi</Text>);
  expect(s.fontFamily).toBe('PlusJakartaSans-Regular');
});

test('nested text inherits unless it sets its own weight', () => {
  const [outer, plain, weighted] = hostStyles(
    <Text style={{ fontWeight: '600' }}>
      <Text>250 ml</Text>
      <Text style={{ fontWeight: '500' }}> · 21:52</Text>
    </Text>,
  );
  expect(outer.fontFamily).toBe('PlusJakartaSans-SemiBold');
  expect(plain.fontFamily).toBeUndefined();
  expect(weighted.fontFamily).toBe('PlusJakartaSans-Medium');
});
