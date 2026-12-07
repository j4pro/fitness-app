import React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { TodayList } from '../../src/hydration/components/TodayList';
import { tokens } from '../../src/theme/tokens';

const log = { id: 'a1', ml: 250, at: new Date(2026, 11, 10, 9, 30).getTime() };

function render(onDelete = jest.fn()) {
  let r!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    r = ReactTestRenderer.create(
      <TodayList logs={[log]} unit="ml" onDelete={onDelete} />,
    );
  });
  return { r, onDelete };
}

const trash = (r: ReactTestRenderer.ReactTestRenderer) =>
  r.root.find(
    n =>
      n.props.testID === 'delete-a1' && typeof n.props.onPress === 'function',
  );

test('each drink has a red trash button', () => {
  const { r } = render();
  expect(trash(r).props.accessibilityLabel).toBe('Delete 250 ml at 09:30');
  const icon = r.root.find(n => n.props.testID === 'trash-icon');
  expect(icon.props.color).toBe(tokens.color.danger);
  expect(tokens.color.danger).toBe('#EF4444');
});

test('trash asks for confirmation, then deletes', () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const { r, onDelete } = render();
  act(() => trash(r).props.onPress());
  expect(alert).toHaveBeenCalledWith(
    'Delete drink?',
    '250 ml at 09:30',
    expect.any(Array),
  );
  expect(onDelete).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0][2] as {
    text: string;
    onPress?: () => void;
  }[];
  act(() => buttons.find(b => b.text === 'Delete')!.onPress!());
  expect(onDelete).toHaveBeenCalledWith('a1');
  alert.mockRestore();
});
