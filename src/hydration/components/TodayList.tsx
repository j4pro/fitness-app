import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../../components/Text';
import { Glass } from '../../components/Glass';
import { MoreIcon } from '../../components/icons';
import { tokens } from '../../theme/tokens';
import { makeStyles, useColors, type Palette } from '../../theme/theme';
import type { DrinkLog, Unit } from '../types';
import { containerName, formatAmount } from '../units';
import { clockTime } from './clockTime';
import { DrinkActionsSheet } from './DrinkActionsSheet';

export { clockTime };

const { radius, space, font } = tokens;
// Newest drink is strongest; older ones fade back in time.
const dotsFor = (color: Palette) => [
  color.accent,
  color.accentOnDark,
  color.waterTop,
  color.waterPale,
];
const TIME_W = 46;
const DOT = 12;

interface Props {
  /** Newest first. */
  logs: DrinkLog[];
  unit: Unit;
  onDelete(log: DrinkLog): void;
  onEdit(log: DrinkLog): void;
  /** Card heading; "Today" on the Water tab. */
  title?: string;
}

/** Running total up to and including each drink (logs newest first). */
function runningTotals(logs: DrinkLog[]): Map<string, number> {
  const out = new Map<string, number>();
  let sum = 0;
  [...logs].reverse().forEach(l => {
    sum += l.ml;
    out.set(l.id, sum);
  });
  return out;
}

export function TodayList({
  logs,
  unit,
  onDelete,
  onEdit,
  title = 'Today',
}: Props) {
  const styles = useStyles();
  const color = useColors();
  const dots = dotsFor(color);
  const [menuFor, setMenuFor] = useState<DrinkLog | null>(null);
  const totals = runningTotals(logs);
  const total = logs.reduce((s, l) => s + l.ml, 0);
  const count = logs.length === 1 ? '1 drink' : `${logs.length} drinks`;

  return (
    <Glass style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.count}>
          {logs.length ? `${count} · ${formatAmount(total, unit)}` : count}
        </Text>
      </View>
      {logs.length === 0 ? (
        <Text style={styles.empty}>
          {title === 'Today'
            ? 'No drinks yet. Tap an amount above to log one.'
            : 'No drinks logged this day.'}
        </Text>
      ) : (
        <View>
          {logs.length > 1 ? <View style={styles.line} /> : null}
          {logs.map((log, i) => {
            const time = clockTime(new Date(log.at));
            const amount = formatAmount(log.ml, unit);
            return (
              <Pressable
                key={log.id}
                testID={`log-${log.id}`}
                onLongPress={() => setMenuFor(log)}
                accessibilityHint="Long-press for actions"
                style={styles.row}
              >
                <Text style={styles.time}>{time}</Text>
                <View
                  style={[
                    styles.dot,
                    { borderColor: dots[Math.min(i, dots.length - 1)] },
                  ]}
                />
                <View style={styles.what}>
                  <Text style={styles.amount}>{amount}</Text>
                  <Text style={styles.kind}>{containerName(log.ml, unit)}</Text>
                </View>
                <View style={styles.run}>
                  <Text testID={`running-${log.id}`} style={styles.runText}>
                    {formatAmount(totals.get(log.id) ?? 0, unit)}
                  </Text>
                </View>
                <Pressable
                  testID={`more-${log.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`More actions for ${amount} at ${time}`}
                  hitSlop={8}
                  onPress={() => setMenuFor(log)}
                  style={({ pressed }) => [
                    styles.more,
                    pressed && styles.morePressed,
                  ]}
                >
                  <MoreIcon color={color.muted} />
                </Pressable>
              </Pressable>
            );
          })}
        </View>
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

const useStyles = makeStyles(color => ({
  card: { paddingHorizontal: space.l, paddingVertical: space.m + 2 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.xs,
  },
  title: { fontSize: font.body + 2, fontWeight: '800', color: color.charcoal },
  count: { fontSize: font.small, fontWeight: '600', color: color.muted },
  line: {
    position: 'absolute',
    left: TIME_W + space.s + DOT / 2 - 1,
    top: 24,
    bottom: 24,
    width: 2,
    borderRadius: 1,
    backgroundColor: color.accentSoft,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingVertical: space.s + 1,
  },
  time: {
    width: TIME_W,
    fontSize: font.small,
    fontWeight: '600',
    color: color.muted,
    fontVariant: ['tabular-nums'],
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    borderWidth: 3,
    backgroundColor: color.bg,
  },
  what: { flex: 1, marginLeft: space.xs },
  amount: { fontSize: font.body - 1, fontWeight: '700', color: color.charcoal },
  kind: { fontSize: 11.5, fontWeight: '500', color: color.muted, marginTop: 1 },
  run: {
    backgroundColor: color.accentSoft,
    borderRadius: radius.sm,
    paddingHorizontal: space.s,
    paddingVertical: 3,
  },
  runText: { fontSize: font.small, fontWeight: '700', color: color.accentDeep },
  more: {
    width: 30,
    height: 30,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  morePressed: { opacity: 0.6 },
  empty: {
    fontSize: font.body - 1,
    color: color.muted,
    paddingVertical: space.s,
  },
}));
