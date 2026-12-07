import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TodayList } from '../../src/hydration/components/TodayList';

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
  expect(menuOpen(r)).toBe(false);
});

test('Edit amount hands the drink to the editor', () => {
  const { r, onEdit, onDelete } = render();
  act(() => pressable(r, 'more-a1').props.onPress());
  act(() => pressable(r, 'menu-edit').props.onPress());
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
  expect(menuOpen(r)).toBe(false);
  expect(onDelete).not.toHaveBeenCalled();
});
