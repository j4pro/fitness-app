import React from 'react';
import { Animated, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AppReady, FadeInUp } from '../../src/components/Animated';

jest.useFakeTimers();

const tree = (ready: boolean) => (
  <AppReady.Provider value={ready}>
    <FadeInUp testID="fade">
      <Text>Hi</Text>
    </FadeInUp>
  </AppReady.Provider>
);

// The entrance runs on the native driver, so assert when it is started
// rather than reading the animated value.
test('entrance waits until the app is ready (splash gone), then starts', async () => {
  const timing = jest.spyOn(Animated, 'timing');
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(tree(false));
  });
  expect(timing).not.toHaveBeenCalled();
  await act(async () => r.update(tree(true)));
  expect(timing).toHaveBeenCalledTimes(1);
  expect(timing.mock.calls[0][1]).toMatchObject({ toValue: 1 });
  timing.mockRestore();
  await act(async () => r.unmount());
});
