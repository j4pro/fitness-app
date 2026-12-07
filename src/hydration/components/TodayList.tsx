import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DropIcon, MoreIcon } from '../../components/icons';
import { Glass } from '../../components/Glass';
import { tokens } from '../../theme/tokens';
import type { DrinkLog, Unit } from '../types';
import { formatAmount } from '../units';

const { color, space, font } = tokens;

import { clockTime } from './clockTime';
import { DrinkActionsSheet } from './DrinkActionsSheet';

export { clockTime };

interface Props {
  logs: DrinkLog[];
  unit: Unit;
  onDelete(log: DrinkLog): void;
  onEdit(log: DrinkLog): void;
}

export function TodayList({ logs, unit, onDelete, onEdit }: Props) {
  const [menuFor, setMenuFor] = useState<DrinkLog | null>(null);

  return (
    <Glass style={styles.card}>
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
            onLongPress={() => setMenuFor(log)}
            accessibilityHint="Long-press for actions"
            style={[styles.row, i > 0 && styles.divider]}
          >
            <View style={styles.amount}>
              <View style={styles.dropTile}>
                <DropIcon size={15} color={color.accent} />
              </View>
              <Text style={styles.amountText}>
                {formatAmount(log.ml, unit)}
              </Text>
            </View>
            <View style={styles.right}>
              <Text style={styles.time}>{clockTime(new Date(log.at))}</Text>
              <Pressable
                testID={`more-${log.id}`}
                accessibilityRole="button"
                accessibilityLabel={`More actions for ${formatAmount(
                  log.ml,
                  unit,
                )} at ${clockTime(new Date(log.at))}`}
                hitSlop={8}
                onPress={() => setMenuFor(log)}
                style={({ pressed }) => [
                  styles.more,
                  pressed && styles.morePressed,
                ]}
              >
                <MoreIcon color={color.muted} />
              </Pressable>
            </View>
          </Pressable>
        ))
      )}
      <DrinkActionsSheet
        log={menuFor}
        unit={unit}
        onEdit={onEdit}
        onDelete={onDelete}
        onClose={() => setMenuFor(null)}
      />
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: space.l, paddingVertical: space.m },
  dropTile: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: color.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: space.s,
  },
  title: { fontSize: font.body + 2, fontWeight: '800', color: color.charcoal },
  count: { fontSize: font.small + 1, color: color.muted },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  divider: { borderTopWidth: 1, borderTopColor: 'rgba(35,42,37,0.06)' },
  amount: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  amountText: {
    fontSize: font.body - 1,
    fontWeight: '700',
    color: color.charcoal,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  more: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  morePressed: { opacity: 0.6 },
  time: { fontSize: font.small + 1, fontWeight: '500', color: color.muted },
  empty: {
    fontSize: font.body - 1,
    color: color.muted,
    paddingVertical: space.s,
  },
});
