import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { BottomSheet } from '../components/BottomSheet';
import { PlusIcon } from '../components/icons';
import { Stepper } from '../components/Stepper';
import { Text } from '../components/Text';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { PrimaryButton } from '../hydration/screens/settingsControls';
import { formatNumber } from '../hydration/units';
import { makeStyles, useColors } from '../theme/theme';
import { tokens } from '../theme/tokens';
import {
  addEntry,
  favouriteFoods,
  isFavourite,
  MEALS,
  nutrientsFor,
  recentFoods,
  toggleFavourite,
  type Entry,
  type Food,
  type Meal,
} from './log';
import { lookupBarcode, searchCommon, searchFoods } from './openFoodFacts';
import { scanBarcode } from './scanner';

const { radius, space } = tokens;
type Tab = 'recent' | 'favourites' | 'quick';
const TABS: { id: Tab; label: string }[] = [
  { id: 'recent', label: 'Recent' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'quick', label: '⚡ Just add calories' },
];

const per = (f: Food) => {
  const g = f.servingG ?? 100;
  const n = nutrientsFor(f, g);
  return `${f.servingLabel ?? `${g} g`} · ${formatNumber(
    n.kcal,
  )} cal · protein ${Math.round(n.protein)} g`;
};

function FoodRow({ f, onPick }: { f: Food; onPick(): void }) {
  const styles = useStyles();
  const color = useColors();
  return (
    <Pressable
      testID={`food-${f.id}`}
      accessibilityRole="button"
      accessibilityLabel={`Add ${f.name}`}
      onPress={onPick}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>
          {f.brand ? `${f.name} · ${f.brand}` : f.name}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>
          {per(f)}
        </Text>
      </View>
      <View style={styles.plus}>
        <PlusIcon size={14} color={color.bgTop} />
      </View>
    </Pressable>
  );
}

/** Pick a food (search, barcode, recents) or just type calories, then add it. */
export function AddFoodSheet({
  meal,
  dayKey,
  onClose,
  onAdded,
}: {
  meal: Meal | null;
  dayKey: string;
  onClose(): void;
  onAdded?(entry: Entry): void;
}) {
  const styles = useStyles();
  const color = useColors();
  const { store } = useHydrationDeps();
  const [shownMeal, setShownMeal] = useState<Meal>('breakfast');
  const [tab, setTab] = useState<Tab>('recent');
  const [q, setQ] = useState('');
  const [online, setOnline] = useState<Food[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [picked, setPicked] = useState<Food | null>(null);
  const [grams, setGrams] = useState(100);
  const [quick, setQuick] = useState({ kcal: 300, protein: 0 });
  const [typing, setTyping] = useState(false);
  const [code, setCode] = useState('');
  const [, bump] = useState(0);

  useEffect(() => {
    if (meal) {
      setShownMeal(meal);
      setTab('recent');
      setQ('');
      setOnline([]);
      setPicked(null);
      setNote(null);
      setTyping(false);
      setCode('');
    }
  }, [meal]);

  // Online search, a moment after typing stops.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setOnline([]);
      setNote(null);
      return;
    }
    let live = true;
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const found = await searchFoods(term);
        if (live) {
          setOnline(found);
          setNote(
            found.length ? null : 'Nothing found online. Try a simpler word.',
          );
        }
      } catch {
        if (live) {
          setNote("Can't search online right now. Everyday foods still work.");
        }
      } finally {
        if (live) {
          setBusy(false);
        }
      }
    }, 450);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);

  const pick = (f: Food) => {
    setPicked(f);
    setGrams(f.servingG ?? 100);
  };

  const byCode = async (c: string) => {
    setBusy(true);
    setNote(null);
    try {
      const f = await lookupBarcode(c);
      if (f) {
        pick(f);
      } else {
        setNote("We couldn't find that barcode. Try searching by name.");
      }
    } catch {
      setNote("Can't look up barcodes without internet.");
    } finally {
      setBusy(false);
    }
  };

  const scan = async () => {
    const r = await scanBarcode();
    if (r.status === 'ok') {
      byCode(r.code);
    } else if (r.status === 'unsupported') {
      setTyping(true);
    }
  };

  const list = useMemo(() => {
    if (q.trim().length >= 1) {
      const local = searchCommon(q);
      const seen = new Set(local.map(f => f.name.toLowerCase()));
      return [...local, ...online.filter(f => !seen.has(f.name.toLowerCase()))];
    }
    return tab === 'favourites' ? favouriteFoods(store) : recentFoods(store);
  }, [q, online, tab, store]);

  const mealLabel = MEALS.find(m => m.id === shownMeal)!;
  const add = (
    name: string,
    n: { kcal: number; protein: number; carbs: number; fat: number },
    food?: Food,
    g?: number,
  ) => {
    const entry = addEntry(store, dayKey, {
      meal: shownMeal,
      name,
      grams: g,
      ...n,
      food,
    });
    onAdded?.(entry);
    onClose();
  };

  let content: React.ReactNode;
  if (picked) {
    const n = nutrientsFor(picked, grams);
    const step =
      picked.servingG && picked.servingG >= 20 ? picked.servingG / 2 : 10;
    const fav = isFavourite(store, picked.id);
    content = (
      <View style={styles.body}>
        <View style={styles.pickedHead}>
          <View style={styles.rowText}>
            <Text style={styles.pickedName}>{picked.name}</Text>
            {picked.brand ? (
              <Text style={styles.rowSub}>{picked.brand}</Text>
            ) : null}
          </View>
          <Pressable
            testID="food-fav"
            accessibilityRole="button"
            accessibilityLabel={
              fav ? 'Remove from favourites' : 'Add to favourites'
            }
            onPress={() => {
              toggleFavourite(store, picked);
              bump(x => x + 1);
            }}
            style={styles.fav}
          >
            <Text style={styles.favText}>{fav ? '★' : '☆'}</Text>
          </Pressable>
        </View>
        <Stepper
          testID="food-grams"
          label="How much"
          value={
            picked.servingG
              ? `${Math.round(grams)} g · ${
                  Math.round((grams / picked.servingG) * 10) / 10
                } × ${picked.servingLabel ?? 'serving'}`
              : `${Math.round(grams)} g`
          }
          onMinus={() => setGrams(g => Math.max(step, g - step))}
          onPlus={() => setGrams(g => Math.min(2000, g + step))}
        />
        <View style={styles.macros}>
          <Macro k="Calories" v={formatNumber(n.kcal)} />
          <Macro k="Protein" v={`${Math.round(n.protein)} g`} />
          <Macro k="Carbs" v={`${Math.round(n.carbs)} g`} />
          <Macro k="Fat" v={`${Math.round(n.fat)} g`} />
        </View>
        <PrimaryButton
          testID="food-add"
          title={`Add to ${mealLabel.label} · ${formatNumber(n.kcal)} cal`}
          onPress={() => add(picked.name, n, picked, grams)}
        />
        <Pressable
          onPress={() => setPicked(null)}
          style={styles.back}
          testID="food-back"
        >
          <Text style={styles.backText}>Back to foods</Text>
        </Pressable>
      </View>
    );
  } else if (tab === 'quick' && !q) {
    content = (
      <View style={styles.body}>
        <Text style={styles.lead}>
          Know roughly how many calories? Just add the number.
        </Text>
        <Stepper
          testID="quick-kcal"
          label="Calories"
          value={formatNumber(quick.kcal)}
          onMinus={() =>
            setQuick(x => ({ ...x, kcal: Math.max(10, x.kcal - 50) }))
          }
          onPlus={() =>
            setQuick(x => ({ ...x, kcal: Math.min(3000, x.kcal + 50) }))
          }
        />
        <Stepper
          testID="quick-protein"
          label="Protein (optional)"
          value={`${quick.protein} g`}
          onMinus={() =>
            setQuick(x => ({ ...x, protein: Math.max(0, x.protein - 5) }))
          }
          onPlus={() =>
            setQuick(x => ({ ...x, protein: Math.min(200, x.protein + 5) }))
          }
        />
        <PrimaryButton
          testID="quick-add"
          title={`Add ${formatNumber(quick.kcal)} calories`}
          onPress={() =>
            add('Quick add', {
              kcal: quick.kcal,
              protein: quick.protein,
              carbs: 0,
              fat: 0,
            })
          }
        />
      </View>
    );
  } else {
    content = (
      <View style={styles.body}>
        {typing ? (
          <View style={styles.codeRow}>
            <TextInput
              testID="barcode-input"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              placeholder="Type the barcode number"
              placeholderTextColor={color.muted}
              style={styles.input}
              onSubmitEditing={() => code && byCode(code)}
            />
            <Pressable
              onPress={() => code && byCode(code)}
              style={styles.codeGo}
            >
              <Text style={styles.codeGoText}>Find</Text>
            </Pressable>
          </View>
        ) : null}
        {busy ? <ActivityIndicator color={color.muted} /> : null}
        {note ? <Text style={styles.note}>{note}</Text> : null}
        {list.length === 0 && !busy ? (
          <Text style={styles.note}>
            {q
              ? 'No matches yet.'
              : tab === 'favourites'
              ? 'Tap ☆ on a food to keep it here.'
              : 'Foods you add will show up here for quick re-adding.'}
          </Text>
        ) : null}
        {list.map(f => (
          <FoodRow key={f.id} f={f} onPick={() => pick(f)} />
        ))}
      </View>
    );
  }

  return (
    <BottomSheet
      visible={meal !== null}
      onClose={onClose}
      title={`Add to ${mealLabel.label} ${mealLabel.emoji}`}
      testID="add-food-sheet"
    >
      {picked ? null : (
        <>
          <View style={styles.searchRow}>
            <TextInput
              testID="food-search"
              value={q}
              onChangeText={setQ}
              placeholder="Search foods, e.g. banana"
              placeholderTextColor={color.muted}
              returnKeyType="search"
              style={[styles.input, styles.search]}
            />
            <Pressable
              testID="food-scan"
              accessibilityRole="button"
              accessibilityLabel="Scan a barcode"
              onPress={scan}
              style={styles.scan}
            >
              <Text style={styles.scanText}>▥</Text>
            </Pressable>
          </View>
          {q ? null : (
            <View style={styles.tabs}>
              {TABS.map(t => (
                <Pressable
                  key={t.id}
                  testID={`food-tab-${t.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: t.id === tab }}
                  onPress={() => setTab(t.id)}
                  style={[styles.tab, t.id === tab && styles.tabOn]}
                >
                  <Text
                    style={[styles.tabText, t.id === tab && styles.tabTextOn]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled">
        {content}
      </ScrollView>
    </BottomSheet>
  );
}

function Macro({ k, v }: { k: string; v: string }) {
  const styles = useStyles();
  return (
    <View style={styles.macro}>
      <Text style={styles.macroV}>{v}</Text>
      <Text style={styles.macroK}>{k}</Text>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  scroll: { maxHeight: 420 },
  body: { gap: space.s + 2, paddingBottom: space.l },
  lead: {
    fontSize: 14,
    fontWeight: '500',
    color: color.charcoalSoft,
    lineHeight: 20,
  },
  searchRow: { flexDirection: 'row', gap: space.s, marginBottom: space.m },
  input: {
    fontFamily: 'Figtree-SemiBold',
    fontSize: 15,
    color: color.charcoal,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
    borderRadius: radius.pill,
    paddingHorizontal: space.l,
    paddingVertical: space.m,
  },
  search: { flex: 1 },
  scan: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#557D1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanText: { fontSize: 20, color: '#FFFFFF', fontWeight: '800' },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s,
    marginBottom: space.m,
  },
  tab: {
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderRadius: radius.pill,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  tabOn: { backgroundColor: color.charcoal, borderColor: color.charcoal },
  tabText: { fontSize: 13, fontWeight: '700', color: color.charcoal },
  tabTextOn: { color: color.bgTop },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    padding: space.m,
    borderRadius: radius.tile + 2,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  pressed: { opacity: 0.7 },
  rowText: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '800', color: color.charcoal },
  rowSub: { fontSize: 13, fontWeight: '600', color: color.muted, marginTop: 1 },
  plus: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: color.charcoal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    fontSize: 14,
    fontWeight: '500',
    color: color.muted,
    paddingVertical: space.s,
  },
  codeRow: { flexDirection: 'row', gap: space.s },
  codeGo: {
    paddingHorizontal: space.l,
    borderRadius: radius.pill,
    backgroundColor: color.charcoal,
    justifyContent: 'center',
  },
  codeGoText: { fontSize: 14, fontWeight: '800', color: color.bgTop },
  pickedHead: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  pickedName: { fontSize: 20, fontWeight: '800', color: color.charcoal },
  fav: { padding: space.s },
  favText: { fontSize: 26, color: '#E3A73A' },
  macros: { flexDirection: 'row', gap: space.s },
  macro: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.m,
    borderRadius: radius.tile,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  macroV: { fontSize: 16, fontWeight: '800', color: color.charcoal },
  macroK: { fontSize: 12, fontWeight: '600', color: color.muted },
  back: { alignItems: 'center', paddingVertical: space.m },
  backText: { fontSize: 14, fontWeight: '700', color: color.muted },
}));
