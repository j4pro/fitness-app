import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeInUp, SpringPressable } from '../components/Animated';
import { Donut } from '../components/charts/Donut';
import { DarkCard } from '../components/DarkCard';
import { Glass } from '../components/Glass';
import { PlusIcon } from '../components/icons';
import { ScreenBackground } from '../components/ScreenBackground';
import { Text } from '../components/Text';
import { UndoToast } from '../components/UndoToast';
import { FeatureHeader } from '../health/components/FeatureHeader';
import { dayKey } from '../hydration/day';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { PrimaryButton } from '../hydration/screens/settingsControls';
import { formatNumber } from '../hydration/units';
import { featureById } from '../features/registry';
import { useProfile } from '../profile/profile';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { AddFoodSheet } from './AddFoodSheet';
import { FuelSetupSheet } from './FuelSetupSheet';
import { MEALS, removeEntry, restoreEntry, type Entry, type Meal } from './log';
import { GOALS } from './targets';
import { useFuelDay } from './useFuel';

const { radius, space } = tokens;
export const MACRO_COLORS = {
  protein: '#B9D46B',
  carbs: '#F3C65B',
  fat: '#F08A5D',
};
const MEAL_BG: Record<Meal, string> = {
  breakfast: '#FBE2B8',
  lunch: '#F8C8B2',
  dinner: '#D9E8B5',
  snacks: '#F6D0D0',
};

interface Props {
  onBack(): void;
  backLabel?: string;
}

export function FuelScreen({ onBack, backLabel = 'Home' }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { store, now } = useHydrationDeps();
  const key = dayKey(now());
  const fuel = featureById('fuel')!;
  const { body } = useProfile();
  const d = useFuelDay(key);
  const [setup, setSetup] = useState(false);
  const [adding, setAdding] = useState<Meal | null>(null);
  const [toast, setToast] = useState<{ title: string; undo?(): void } | null>(
    null,
  );

  useEffect(() => {
    if (!toast) {
      return;
    }
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const remove = (e: Entry) => {
    removeEntry(store, key, e.id);
    setToast({
      title: `Removed ${e.name}`,
      undo: () => restoreEntry(store, key, e),
    });
  };

  const t = d.target;
  const over = d.left !== null && d.left < 0;
  const budget = t ? t.kcal + d.moving : 0;

  return (
    <View testID="fuel-screen" style={styles.screen}>
      <ScreenBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + space.m,
            paddingBottom: insets.bottom + 100,
          },
        ]}
      >
        <FeatureHeader
          feature={fuel}
          back={{ label: backLabel, onPress: onBack }}
          right={
            body ? (
              <Pressable
                testID="fuel-edit-goal"
                onPress={() => setSetup(true)}
                style={styles.goalChip}
              >
                <Text style={styles.goalChipText}>{`💪 Goal: ${GOALS[
                  body.goal
                ].label.toLowerCase()}`}</Text>
              </Pressable>
            ) : null
          }
        />

        {!t ? (
          <Glass style={styles.card}>
            <Text style={styles.cardTitle}>Set your daily target</Text>
            <Text style={styles.hint}>
              Tell us a little about you and your goal, and we'll work out how
              many calories and how much protein to aim for each day.
            </Text>
            <View style={styles.gapTop}>
              <PrimaryButton
                testID="fuel-setup"
                title="Set up Fuel"
                onPress={() => setSetup(true)}
              />
            </View>
          </Glass>
        ) : (
          <FadeInUp delay={0}>
            <DarkCard
              style={styles.hero}
              glows={[
                { color: '#B9D46B', x: 0, y: 0, r: 0.6, opacity: 0.35 },
                { color: '#F3C65B', x: 1, y: 1, r: 0.5, opacity: 0.2 },
              ]}
            >
              <View style={styles.heroRow}>
                <Donut
                  size={134}
                  stroke={13}
                  total={budget}
                  track="rgba(255,255,255,0.08)"
                  segments={[
                    { value: d.eaten.protein * 4, color: MACRO_COLORS.protein },
                    { value: d.eaten.carbs * 4, color: MACRO_COLORS.carbs },
                    { value: d.eaten.fat * 9, color: MACRO_COLORS.fat },
                  ]}
                >
                  <Text style={styles.left}>
                    {formatNumber(Math.abs(d.left ?? 0))}
                  </Text>
                  <Text style={styles.leftK}>{over ? 'OVER' : 'LEFT'}</Text>
                </Donut>
                <View style={styles.sums}>
                  <Sum k="Target" v={formatNumber(t.kcal)} />
                  <Sum
                    k="− Eaten"
                    v={formatNumber(d.eaten.kcal)}
                    c={MACRO_COLORS.protein}
                  />
                  <Sum
                    k="+ From moving"
                    v={formatNumber(d.moving)}
                    c="#FF9C7A"
                  />
                </View>
              </View>
              <View style={styles.bars}>
                <MacroBar
                  k="Protein"
                  v={d.eaten.protein}
                  goal={t.protein}
                  c={MACRO_COLORS.protein}
                />
                <MacroBar
                  k="Carbs"
                  v={d.eaten.carbs}
                  goal={t.carbs}
                  c={MACRO_COLORS.carbs}
                />
                <MacroBar
                  k="Fat"
                  v={d.eaten.fat}
                  goal={t.fat}
                  c={MACRO_COLORS.fat}
                />
              </View>
              <Text style={styles.heroHint}>
                {over
                  ? `${formatNumber(
                      -(d.left ?? 0),
                    )} calories over today's budget.`
                  : `${formatNumber(d.left ?? 0)} calories left to eat today.`}
              </Text>
            </DarkCard>
          </FadeInUp>
        )}

        <Text style={styles.section}>Meals</Text>
        {MEALS.map((m, i) => {
          const items = d.entries.filter(e => e.meal === m.id);
          const kcal = items.reduce((a, e) => a + e.kcal, 0);
          return (
            <FadeInUp key={m.id} delay={80 + i * 50}>
              <Glass style={styles.meal}>
                <View style={styles.mealHead}>
                  <View
                    style={[
                      styles.mealIcon,
                      { backgroundColor: MEAL_BG[m.id] },
                    ]}
                  >
                    <Text style={styles.mealEmoji}>{m.emoji}</Text>
                  </View>
                  <View style={styles.mealText}>
                    <Text style={styles.mealName}>{m.label}</Text>
                    <Text style={styles.hint} numberOfLines={1}>
                      {items.length
                        ? `${formatNumber(kcal)} calories · ${items.length} ${
                            items.length === 1 ? 'item' : 'items'
                          }`
                        : 'Tap + to log'}
                    </Text>
                  </View>
                  <SpringPressable
                    testID={`add-${m.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Add food to ${m.label}`}
                    onPress={() => setAdding(m.id)}
                    style={styles.addBtn}
                  >
                    <PlusIcon size={16} color="#FFFFFF" />
                  </SpringPressable>
                </View>
                {items.map(e => (
                  <View key={e.id} style={styles.entry}>
                    <View style={styles.mealText}>
                      <Text style={styles.entryName} numberOfLines={1}>
                        {e.name}
                      </Text>
                      <Text style={styles.entrySub}>
                        {`${
                          e.grams ? `${Math.round(e.grams)} g · ` : ''
                        }protein ${Math.round(e.protein)} g`}
                      </Text>
                    </View>
                    <Text style={styles.entryKcal}>{formatNumber(e.kcal)}</Text>
                    <Pressable
                      testID={`remove-${e.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${e.name}`}
                      hitSlop={10}
                      onPress={() => remove(e)}
                    >
                      <Text style={styles.x}>✕</Text>
                    </Pressable>
                  </View>
                ))}
              </Glass>
            </FadeInUp>
          );
        })}
        <Text style={styles.foot}>
          Food data from Open Food Facts and typical values for everyday foods.
        </Text>
      </ScrollView>

      {toast ? (
        <UndoToast
          title={toast.title}
          icon="check"
          bottom={insets.bottom + space.l}
          onUndo={() => {
            toast.undo?.();
            setToast(null);
          }}
        />
      ) : null}

      <FuelSetupSheet visible={setup} onClose={() => setSetup(false)} />
      <AddFoodSheet
        meal={adding}
        dayKey={key}
        onClose={() => setAdding(null)}
        onAdded={e =>
          setToast({
            title: `Added ${e.name} · ${formatNumber(e.kcal)} cal`,
            undo: () => removeEntry(store, key, e.id),
          })
        }
      />
    </View>
  );
}

function Sum({ k, v, c }: { k: string; v: string; c?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.sum}>
      <Text style={[styles.sumK, c ? { color: c } : null]}>{k}</Text>
      <Text style={styles.sumV}>{v}</Text>
    </View>
  );
}

function MacroBar({
  k,
  v,
  goal,
  c,
}: {
  k: string;
  v: number;
  goal: number;
  c: string;
}) {
  const styles = useStyles();
  const p = goal ? Math.min(1, v / goal) : 0;
  return (
    <View style={styles.macro}>
      <View style={styles.macroHead}>
        <Text style={[styles.macroK, { color: c }]}>{k}</Text>
        <Text style={styles.macroV}>{`${Math.round(v)} / ${goal} g`}</Text>
      </View>
      <View style={styles.track}>
        <View
          style={[styles.fill, { width: `${p * 100}%`, backgroundColor: c }]}
        />
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { paddingHorizontal: space.l + 2, gap: space.m + 2 },
  goalChip: {
    backgroundColor: '#EDF4DA',
    borderRadius: radius.pill,
    paddingHorizontal: space.m,
    paddingVertical: space.xs + 1,
  },
  goalChipText: { fontSize: 13, fontWeight: '800', color: '#4E6E19' },
  card: { padding: space.l },
  cardTitle: { fontSize: 17, fontWeight: '800', color: color.charcoal },
  hint: { fontSize: 13, fontWeight: '500', color: color.muted, lineHeight: 18 },
  gapTop: { marginTop: space.m },
  hero: { padding: space.l + 2, gap: space.l },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  left: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.8,
  },
  leftK: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#A9B8AE',
  },
  sums: { flex: 1, gap: space.s + 2 },
  sum: { flexDirection: 'row', justifyContent: 'space-between' },
  sumK: { fontSize: 13, fontWeight: '700', color: '#C9D3CC' },
  sumV: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  bars: { gap: space.s + 2 },
  macro: { gap: 5 },
  macroHead: { flexDirection: 'row', justifyContent: 'space-between' },
  macroK: { fontSize: 13, fontWeight: '800' },
  macroV: { fontSize: 13, fontWeight: '700', color: '#E6ECE8' },
  track: {
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 4 },
  heroHint: { fontSize: 13, fontWeight: '600', color: '#C9D3CC' },
  section: {
    fontSize: 17,
    fontWeight: '800',
    color: color.charcoal,
    marginTop: space.s,
  },
  meal: { padding: space.m, gap: space.s },
  mealHead: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  mealIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mealEmoji: { fontSize: 22 },
  mealText: { flex: 1 },
  mealName: { fontSize: 15.5, fontWeight: '800', color: color.charcoal },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#6E9A2C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingTop: space.s,
    borderTopWidth: 1,
    borderTopColor: color.glassBorder,
  },
  entryName: { fontSize: 14, fontWeight: '700', color: color.charcoal },
  entrySub: { fontSize: 13, fontWeight: '500', color: color.muted },
  entryKcal: { fontSize: 14, fontWeight: '800', color: color.charcoal },
  x: { fontSize: 14, fontWeight: '800', color: color.muted },
  foot: {
    fontSize: 12,
    fontWeight: '500',
    color: color.muted,
    textAlign: 'center',
    marginTop: space.s,
  },
}));
