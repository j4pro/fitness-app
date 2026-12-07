import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TodayList } from '../../src/hydration/components/TodayList';

jest.useFakeTimers();

// Sheets slide away before unmounting.
const afterExit = () => act(() => jest.advanceTimersByTime(400));

const log = { id: 'a1', ml: 500, at: new Date(2026, 11, 10, 21, 14).getTime() };

function render() {
  const onDelete = jest.fn();
  const onEdit = jest.fn();
  let r!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    r = ReactTestRenderer.create(
      <TodayList logs={[log]} unit="ml" onDelete={onDelete} onEdit={onEdit} />,
    );
  });
  return { r, onDelete, onEdit };
}

const pressable = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  r.root.find(
    n => n.props.testID === id && typeof n.props.onPress === 'function',
  );
const texts = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));
const menuOpen = (r: ReactTestRenderer.ReactTestRenderer) =>
  texts(r).includes('Delete drink');

test('each drink has a "more" button instead of a trash icon', () => {
  const { r } = render();
  expect(pressable(r, 'more-a1').props.accessibilityLabel).toBe(
    'More actions for 500 ml at 21:14',
  );
  expect(r.root.findAll(n => n.props.testID === 'delete-a1')).toHaveLength(0);
  expect(menuOpen(r)).toBe(false);
});

test('the menu offers Edit amount and Delete drink', () => {
  const { r } = render();
  act(() => pressable(r, 'more-a1').props.onPress());
  expect(texts(r)).toEqual(
    expect.arrayContaining(['Edit amount', 'Delete drink', 'Cancel']),
  );
});

test('Delete drink deletes right away and closes the menu', () => {
  const { r, onDelete } = render();
  act(() => pressable(r, 'more-a1').props.onPress());
  act(() => pressable(r, 'menu-delete').props.onPress());
  expect(onDelete).toHaveBeenCalledWith(log);
  afterExit();
  expect(menuOpen(r)).toBe(false);
});

test('Edit amount opens the editor only after the menu has fully dismissed', () => {
  // Opening a second sheet while the first is still on screen makes iOS refuse
  // it and leaves an invisible overlay that blocks every tap.
  const { r, onEdit, onDelete } = render();
  act(() => pressable(r, 'more-a1').props.onPress());
  act(() => pressable(r, 'menu-edit').props.onPress());
  expect(onEdit).not.toHaveBeenCalled();
  afterExit();
  expect(onEdit).not.toHaveBeenCalled();
  const modal = r.root.find(n => typeof n.props.onDismiss === 'function');
  act(() => modal.props.onDismiss());
  expect(onEdit).toHaveBeenCalledWith(log);
  expect(onDelete).not.toHaveBeenCalled();
  expect(menuOpen(r)).toBe(false);
});

test('Cancel and long-press', () => {
  const { r, onDelete } = render();
  act(() =>
    r.root
      .find(
        n =>
          n.props.testID === 'log-a1' &&
          typeof n.props.onLongPress === 'function',
      )
      .props.onLongPress(),
  );
  expect(menuOpen(r)).toBe(true);
  act(() => pressable(r, 'menu-cancel').props.onPress());
  afterExit();
  expect(menuOpen(r)).toBe(false);
  expect(onDelete).not.toHaveBeenCalled();
});

test('timeline shows container, time and a running total, newest first', () => {
  const logs = [
    { id: 'b', ml: 500, at: new Date(2026, 11, 10, 13, 40).getTime() },
    { id: 'a', ml: 250, at: new Date(2026, 11, 10, 11, 5).getTime() },
  ];
  let r!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    r = ReactTestRenderer.create(
      <TodayList
        logs={logs}
        unit="ml"
        onDelete={jest.fn()}
        onEdit={jest.fn()}
      />,
    );
  });
  const t = texts(r);
  expect(t).toContain('2 drinks · 750 ml');
  expect(t).toEqual(
    expect.arrayContaining(['Bottle', 'Glass', '13:40', '11:05']),
  );
  expect(r.root.find(n => n.props.testID === 'running-b').props.children).toBe(
    '750 ml',
  );
  expect(r.root.find(n => n.props.testID === 'running-a').props.children).toBe(
    '250 ml',
  );
});
