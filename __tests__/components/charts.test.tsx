import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { BarChart } from '../../src/components/charts/BarChart';
import {
  RingStack,
  clampProgress,
} from '../../src/components/charts/RingStack';
import { smoothPath } from '../../src/components/charts/smooth';
import { AreaChart } from '../../src/components/charts/AreaChart';

jest.useFakeTimers();

const texts = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

test('smoothPath draws one curve segment between each pair of points', () => {
  const d = smoothPath([
    [0, 10],
    [10, 0],
    [20, 5],
    [30, 2],
  ]);
  expect(d.startsWith('M0,10')).toBe(true);
  expect(d.match(/C/g)).toHaveLength(3);
  expect(d.endsWith('30,2')).toBe(true);
});

test('smoothPath handles a single point', () => {
  expect(smoothPath([[5, 5]])).toBe('M5,5');
});

test('rings clamp progress to 0..1', () => {
  expect(clampProgress(1.4)).toBe(1);
  expect(clampProgress(-0.2)).toBe(0);
  expect(clampProgress(NaN)).toBe(0);
});

test('bar chart highlights the active bar and shows its value bubble', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(
      <BarChart
        values={[1, 4, 2]}
        labels={['M', 'T', 'W']}
        from="#FFC27A"
        to="#D9682A"
        width={200}
        height={120}
        activeIndex={1}
        format={v => `${v} k`}
      />,
    );
  });
  expect(texts(r)).toContain('4 k');
  const onSelect = r.root.findAll(
    n => n.props.testID === 'bar-2' && typeof n.props.onPress === 'function',
  );
  await act(async () => onSelect[0].props.onPress());
  expect(texts(r)).toContain('2 k');
});

test('area chart shows the bubble for the tapped point', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(
      <AreaChart
        values={[3, 9, 5]}
        labels={['a', 'b', 'c']}
        color="#F08A3E"
        width={200}
        height={120}
        format={v => `${v} steps`}
      />,
    );
  });
  // starts on the highest point
  expect(texts(r)).toContain('9 steps');
  const hit = r.root.findAll(
    n => n.props.testID === 'point-2' && typeof n.props.onPress === 'function',
  );
  await act(async () => hit[0].props.onPress());
  expect(texts(r)).toContain('5 steps');
});

test('ring stack renders one arc per ring with progress', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(
      <RingStack
        size={120}
        rings={[
          { progress: 0.5, from: '#fff', to: '#000' },
          { progress: 0, from: '#fff', to: '#000' },
        ]}
      />,
    );
  });
  expect(
    r.root.findAll(
      n => n.props.testID === 'ring-arc' && typeof n.type === 'string',
    ),
  ).toHaveLength(1);
});
