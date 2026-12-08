import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SplashIntro } from '../../src/components/SplashIntro';

jest.useFakeTimers();

const texts = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));

test('shows the brand, then finishes after the intro', async () => {
  const onDone = jest.fn();
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(
      <SplashIntro
        onDone={onDone}
        openedFromNotification={async () => false}
      />,
    );
  });
  expect(texts(r)).toEqual(
    expect.arrayContaining([
      'Gainly',
      'Hydrate',
      'Move',
      'Burn',
      'Fuel',
      'Rest',
    ]),
  );
  // sparks in every feature colour burst out of the logo
  expect(
    r.root.findAll(
      n => n.props.testID === 'splash-spark' && typeof n.type === 'string',
    ).length,
  ).toBeGreaterThanOrEqual(10);
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(onDone).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(1500);
  });
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('gets out of the way fast when opened from a reminder', async () => {
  const onDone = jest.fn();
  await act(async () => {
    ReactTestRenderer.create(
      <SplashIntro onDone={onDone} openedFromNotification={async () => true} />,
    );
  });
  await act(async () => {
    jest.advanceTimersByTime(400);
  });
  expect(onDone).toHaveBeenCalledTimes(1);
});

test('once the intro finishes, the logo stays fully drawn while fading', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(
      <SplashIntro
        onDone={jest.fn()}
        openedFromNotification={async () => false}
      />,
    );
  });
  await act(async () => {
    jest.advanceTimersByTime(1800); // intro done, fade not finished
  });
  const arc = r.root.find(n => n.props.testID === 'splash-arc');
  expect(arc.props.strokeDashoffset).toBeUndefined();
  expect(
    r.root.find(n => n.props.testID === 'splash-plate-left').props.height,
  ).toBe(22);
});
