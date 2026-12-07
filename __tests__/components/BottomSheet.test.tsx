import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { BottomSheet, shouldDismiss } from '../../src/components/BottomSheet';

jest.useFakeTimers();

const has = (r: ReactTestRenderer.ReactTestRenderer, s: string) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .some(n => [n.props.children].flat().join('') === s);

function render(visible: boolean, onClose = jest.fn()) {
  return (
    <BottomSheet visible={visible} title="Sheet" onClose={onClose}>
      <Text>Body</Text>
    </BottomSheet>
  );
}

test('content stays on screen while the sheet animates out, then unmounts', async () => {
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(render(true));
  });
  expect(has(r, 'Body')).toBe(true);
  await act(async () => r.update(render(false)));
  expect(has(r, 'Body')).toBe(true); // still sliding down
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  expect(has(r, 'Body')).toBe(false);
  await act(async () => r.unmount());
});

test('tapping the backdrop asks to close', async () => {
  const onClose = jest.fn();
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(render(true, onClose));
  });
  await act(async () =>
    r.root
      .find(n => n.props.testID === 'sheet-backdrop' && n.props.onPress)
      .props.onPress(),
  );
  expect(onClose).toHaveBeenCalledTimes(1);
  await act(async () => r.unmount());
});

test('drag release: far or fast closes, a small slow drag springs back', () => {
  expect(shouldDismiss(40, 0.1)).toBe(false);
  expect(shouldDismiss(180, 0.4)).toBe(true);
  expect(shouldDismiss(50, 1.4)).toBe(true); // quick flick
  expect(shouldDismiss(-30, 2)).toBe(false); // flicking upwards never closes
});

test('onDismissed fires only once the native modal is gone, so the next sheet can open', async () => {
  const onDismissed = jest.fn();
  const tree = (visible: boolean) => (
    <BottomSheet
      visible={visible}
      onClose={jest.fn()}
      onDismissed={onDismissed}
    >
      <Text>Body</Text>
    </BottomSheet>
  );
  let r!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    r = ReactTestRenderer.create(tree(true));
  });
  await act(async () => r.update(tree(false)));
  await act(async () => {
    jest.advanceTimersByTime(600);
  });
  expect(onDismissed).not.toHaveBeenCalled(); // iOS hasn't finished dismissing yet
  const modal = r.root.find(n => typeof n.props.onDismiss === 'function');
  await act(async () => modal.props.onDismiss());
  expect(onDismissed).toHaveBeenCalledTimes(1);
  await act(async () => r.unmount());
});
