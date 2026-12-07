import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { DropIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import type { DrinkLog, Unit } from '../types';
import { formatAmount } from '../units';

const { color, radius, space, font } = tokens;

const pad = (n: number) => String(n).padStart(2, '0');
export const clockTime = (d: Date) =>
  `${pad(d.getHours())}:${pad(d.getMinutes())}`;

interface Props {
  logs: DrinkLog[];
  unit: Unit;
  onDelete(id: string): void;
}

export function TodayList({ logs, unit, onDelete }: Props) {
  const confirmDelete = (log: DrinkLog) =>
    Alert.alert(
      'Delete drink?',
      `${formatAmount(log.ml, unit)} at ${clockTime(new Date(log.at))}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete(log.id),
        },
      ],
    );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Today</Text>
        <Text style={styles.count}>
          {logs.length === 1 ? '1 drink' : `${logs.length} drinks`}
        </Text>
      </View>
      {logs.length === 0 ? (
        <Text style={styles.empty}>
          No drinks yet. Tap an amount above to log one.
        </Text>
      ) : (
        logs.map((log, i) => (
          <Pressable
            key={log.id}
            testID={`log-${log.id}`}
            onLongPress={() => confirmDelete(log)}
            accessibilityHint="Long-press to delete"
            style={[styles.row, i > 0 && styles.divider]}
          >
            <View style={styles.amount}>
              <DropIcon size={14} color={color.accent} />
              <Text style={styles.amountText}>
                {formatAmount(log.ml, unit)}
              </Text>
            </View>
            <Text style={styles.time}>{clockTime(new Date(log.at))}</Text>
          </Pressable>
        ))
      )}
      {logs.length > 0 ? (
        <Text style={styles.hint}>Long-press a drink to delete it</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.card,
    borderRadius: radius.card,
    padding: space.l,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: space.s,
  },
  title: { fontSize: font.body + 2, fontWeight: '700', color: color.charcoal },
  count: { fontSize: font.small + 1, color: color.muted },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: color.bg },
  amount: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  amountText: { fontSize: font.body - 1, color: color.charcoal },
  time: { fontSize: font.body - 1, color: color.muted },
  empty: {
    fontSize: font.body - 1,
    color: color.muted,
    paddingVertical: space.s,
  },
  hint: {
    fontSize: 11,
    color: color.muted,
    marginTop: space.xs,
    textAlign: 'center',
  },
});
