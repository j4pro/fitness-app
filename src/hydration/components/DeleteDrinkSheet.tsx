import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { DropIcon, TrashIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import type { DrinkLog, Unit } from '../types';
import { formatAmount } from '../units';
import { clockTime } from './clockTime';

const { color, radius, space, font } = tokens;

interface Props {
  log: DrinkLog | null;
  unit: Unit;
  onConfirm(id: string): void;
  onClose(): void;
}

export function DeleteDrinkSheet({ log, unit, onConfirm, onClose }: Props) {
  return (
    <BottomSheet visible={log !== null} onClose={onClose}>
      {log ? (
        <View style={styles.body}>
          <View style={styles.badge}>
            <TrashIcon size={28} color={color.danger} />
          </View>
          <Text style={styles.title}>Delete this drink?</Text>
          <View style={styles.chip}>
            <DropIcon size={14} color={color.accent} />
            <Text style={styles.chipText}>
              <Text>{formatAmount(log.ml, unit)}</Text>
              <Text style={styles.chipTime}>{` · ${clockTime(
                new Date(log.at),
              )}`}</Text>
            </Text>
          </View>
          <Text style={styles.sub}>
            It will be removed from today's total and your reminders will
            update.
          </Text>
          <Pressable
            testID="confirm-delete"
            accessibilityRole="button"
            onPress={() => {
              onConfirm(log.id);
              onClose();
            }}
            style={({ pressed }) => [
              styles.btn,
              styles.delete,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
          <Pressable
            testID="keep-drink"
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.btn,
              styles.keep,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.keepText}>Keep it</Text>
          </Pressable>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: space.m - 2, paddingTop: space.xs },
  badge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: color.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: font.h2 + 1,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: space.xs,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    backgroundColor: color.bg,
    borderRadius: radius.pill,
    paddingHorizontal: space.m + 2,
    paddingVertical: space.s,
  },
  chipText: {
    fontSize: font.body - 1,
    fontWeight: '600',
    color: color.charcoal,
  },
  chipTime: { fontWeight: '500', color: color.muted },
  sub: {
    fontSize: font.body - 1,
    color: color.muted,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: space.s,
  },
  btn: {
    alignSelf: 'stretch',
    borderRadius: radius.pill,
    paddingVertical: space.l - 1,
    alignItems: 'center',
  },
  delete: { backgroundColor: color.danger, marginTop: space.s },
  keep: { backgroundColor: color.bg },
  pressed: { opacity: 0.75 },
  deleteText: { color: color.onAccent, fontWeight: '700', fontSize: font.body },
  keepText: { color: color.charcoal, fontWeight: '700', fontSize: font.body },
});
