import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TodayList } from '../../src/hydration/components/TodayList';
import { tokens } from '../../src/theme/tokens';

const log = { id: 'a1', ml: 500, at: new Date(2026, 11, 10, 21, 14).getTime() };

function render(onDelete = jest.fn()) {
  let r!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    r = ReactTestRenderer.create(
      <TodayList logs={[log]} unit="ml" onDelete={onDelete} />,
    );
  });
  return { r, onDelete };
}

const pressable = (r: ReactTestRenderer.ReactTestRenderer, id: string) =>
  r.root.find(
    n => n.props.testID === id && typeof n.props.onPress === 'function',
  );
const texts = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root
    .findAll(n => (n.type as unknown) === 'Text')
    .map(n => [n.props.children].flat().join(''));
const sheetOpen = (r: ReactTestRenderer.ReactTestRenderer) =>
  texts(r).includes('Delete this drink?');

test('each drink has a red trash button in a soft square', () => {
  const { r } = render();
  const btn = pressable(r, 'delete-a1');
  expect(btn.props.accessibilityLabel).toBe('Delete 500 ml at 21:14');
  const icon = r.root.find(n => n.props.testID === 'trash-icon');
  expect(icon.props.color).toBe(tokens.color.danger);
  expect(tokens.color.dangerSoft).toBe('#F3E4E1');
});

test('trash opens the delete sheet; Delete removes the drink', () => {
  const { r, onDelete } = render();
  expect(sheetOpen(r)).toBe(false);
  act(() => pressable(r, 'delete-a1').props.onPress());
  expect(sheetOpen(r)).toBe(true);
  expect(texts(r)).toContain('500 ml');
  expect(texts(r)).toContain(' · 21:14');
  expect(onDelete).not.toHaveBeenCalled();
  act(() => pressable(r, 'confirm-delete').props.onPress());
  expect(onDelete).toHaveBeenCalledWith('a1');
  expect(sheetOpen(r)).toBe(false);
});

test('Keep it closes the sheet without deleting', () => {
  const { r, onDelete } = render();
  act(() => pressable(r, 'delete-a1').props.onPress());
  act(() => pressable(r, 'keep-drink').props.onPress());
  expect(onDelete).not.toHaveBeenCalled();
  expect(sheetOpen(r)).toBe(false);
});

test('long-press on a drink opens the same sheet', () => {
  const { r } = render();
  act(() =>
    r.root
      .find(
        n =>
          n.props.testID === 'log-a1' &&
          typeof n.props.onLongPress === 'function',
      )
      .props.onLongPress(),
  );
  expect(sheetOpen(r)).toBe(true);
});
