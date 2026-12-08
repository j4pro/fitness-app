import React, { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../components/Text';
import { BottomSheet } from '../../components/BottomSheet';
import { DropIcon, PencilIcon, TrashIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors } from '../../theme/theme';
import type { DrinkLog, Unit } from '../types';
import { formatAmount } from '../units';
import { clockTime } from './clockTime';

const { radius, space, font } = tokens;

interface Props {
  log: DrinkLog | null;
  unit: Unit;
  onEdit(log: DrinkLog): void;
  onDelete(log: DrinkLog): void;
  onClose(): void;
}

/** "⋯" menu for one drink: edit its amount or delete it. */
export function DrinkActionsSheet({
  log,
  unit,
  onEdit,
  onDelete,
  onClose,
}: Props) {
  const styles = useStyles();
  const color = useColors();
  // Editing opens another sheet, so it must wait until this one is fully gone.
  const pending = useRef<(() => void) | null>(null);
  const edit = () => {
    if (log) {
      const target = log;
      pending.current = () => onEdit(target);
      onClose();
    }
  };
  const remove = () => {
    if (log) {
      onClose();
      onDelete(log);
    }
  };

  return (
    <BottomSheet
      testID="drink-menu"
      visible={log !== null}
      onClose={onClose}
      onDismissed={() => {
        const next = pending.current;
        pending.current = null;
        next?.();
      }}
    >
      {log ? (
        <>
          <View style={styles.chip}>
            <DropIcon size={14} color={color.accent} />
            <Text style={styles.chipText}>
              <Text>{formatAmount(log.ml, unit)}</Text>
              <Text style={styles.chipTime}>
                {` · ${clockTime(new Date(log.at))}`}
              </Text>
            </Text>
          </View>
          <View style={styles.group}>
            <Pressable
              testID="menu-edit"
              accessibilityRole="button"
              onPress={edit}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <View style={styles.icon}>
                <PencilIcon color={color.charcoal} />
              </View>
              <Text style={styles.itemText}>Edit amount</Text>
            </Pressable>
            <View style={styles.divider} />
            <Pressable
              testID="menu-delete"
              accessibilityRole="button"
              onPress={remove}
              style={({ pressed }) => [styles.item, pressed && styles.pressed]}
            >
              <View style={[styles.icon, styles.iconDanger]}>
                <TrashIcon color={color.danger} />
              </View>
              <Text style={[styles.itemText, styles.danger]}>Delete drink</Text>
            </Pressable>
          </View>
          <Pressable
            testID="menu-cancel"
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </>
      ) : null}
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  chip: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    borderRadius: radius.pill,
    paddingHorizontal: space.m + 2,
    paddingVertical: space.s,
    marginBottom: space.xs,
  },
  chipText: {
    fontSize: font.body - 1,
    fontWeight: '600',
    color: color.charcoal,
  },
  chipTime: { fontWeight: '500', color: color.muted },
  group: {
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    borderRadius: radius.tile,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingHorizontal: space.l,
    paddingVertical: space.m + 2,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: color.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: { backgroundColor: color.dangerSoft },
  itemText: { fontSize: font.body, fontWeight: '600', color: color.charcoal },
  danger: { color: color.danger },
  divider: { height: 1, backgroundColor: color.track, marginLeft: 62 },
  cancel: {
    borderRadius: radius.pill,
    paddingVertical: space.l - 1,
    alignItems: 'center',
    marginTop: space.xs,
  },
  cancelText: { fontSize: font.body, fontWeight: '700', color: color.muted },
  pressed: { opacity: 0.7 },
}));
