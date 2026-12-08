import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { BottomSheet } from '../components/BottomSheet';
import { Stepper } from '../components/Stepper';
import { Text } from '../components/Text';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { PrimaryButton } from '../hydration/screens/settingsControls';
import { formatNumber } from '../hydration/units';
import { loadProfile, saveProfile } from '../profile/profile';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';
import {
  ACTIVITY,
  dailyTarget,
  GOALS,
  type Activity,
  type Body,
  type Goal,
} from './targets';

const { radius, space } = tokens;

export const DEFAULT_BODY: Body = {
  sex: 'male',
  birthYear: 1995,
  heightCm: 172,
  weightKg: 72,
  activity: 'light',
  goal: 'maintain',
};

function Choice<T extends string>({
  options,
  value,
  onChange,
  idPrefix,
}: {
  options: { id: T; label: string; hint?: string }[];
  value: T;
  onChange(v: T): void;
  idPrefix: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.choices}>
      {options.map(o => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            testID={`${idPrefix}-${o.id}`}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={[styles.choice, on && styles.choiceOn]}
          >
            <Text style={[styles.choiceText, on && styles.choiceTextOn]}>
              {o.label}
            </Text>
            {o.hint ? (
              <Text style={[styles.choiceHint, on && styles.choiceHintOn]}>
                {o.hint}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Body details that set the daily calorie and protein targets. */
export function FuelSetupSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose(): void;
}) {
  const styles = useStyles();
  const { store, now } = useHydrationDeps();
  const [b, setB] = useState<Body>(
    () => loadProfile(store).body ?? DEFAULT_BODY,
  );
  useEffect(() => {
    if (visible) {
      setB(loadProfile(store).body ?? DEFAULT_BODY);
    }
  }, [visible, store]);
  const set = (patch: Partial<Body>) =>
    setB(x => ({ ...x, ...patch, kcalOverride: undefined }));
  const t = dailyTarget(b, now());
  const age = now().getFullYear() - b.birthYear;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Your body & goal"
      testID="fuel-setup-sheet"
    >
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.body}>
          <Text style={styles.lead}>
            We use these to work out how much to eat each day. They stay on your
            phone.
          </Text>
          <Text style={styles.label}>Your goal</Text>
          <Choice<Goal>
            idPrefix="goal"
            value={b.goal}
            onChange={goal => set({ goal })}
            options={(Object.keys(GOALS) as Goal[]).map(id => ({
              id,
              label: GOALS[id].label,
            }))}
          />
          <Text style={styles.label}>Body</Text>
          <Choice
            idPrefix="sex"
            value={b.sex}
            onChange={sex => set({ sex })}
            options={[
              { id: 'male', label: 'Male' },
              { id: 'female', label: 'Female' },
            ]}
          />
          <Stepper
            testID="fuel-age"
            label="Age"
            value={`${age} years`}
            onMinus={() =>
              set({
                birthYear: Math.min(now().getFullYear() - 13, b.birthYear + 1),
              })
            }
            onPlus={() => set({ birthYear: Math.max(1920, b.birthYear - 1) })}
          />
          <Stepper
            testID="fuel-height"
            label="Height"
            value={`${b.heightCm} cm`}
            onMinus={() => set({ heightCm: Math.max(120, b.heightCm - 1) })}
            onPlus={() => set({ heightCm: Math.min(230, b.heightCm + 1) })}
          />
          <Stepper
            testID="fuel-weight"
            label="Weight"
            value={`${b.weightKg} kg`}
            onMinus={() =>
              set({
                weightKg: Math.max(35, Math.round((b.weightKg - 0.5) * 2) / 2),
              })
            }
            onPlus={() =>
              set({
                weightKg: Math.min(250, Math.round((b.weightKg + 0.5) * 2) / 2),
              })
            }
          />
          <Text style={styles.label}>How active are you?</Text>
          <Choice<Activity>
            idPrefix="activity"
            value={b.activity}
            onChange={activity => set({ activity })}
            options={(Object.keys(ACTIVITY) as Activity[]).map(id => ({
              id,
              label: ACTIVITY[id].label,
              hint: ACTIVITY[id].hint,
            }))}
          />
          {t ? (
            <View style={styles.preview}>
              <Text style={styles.previewK}>Your daily target</Text>
              <Text style={styles.previewV}>{`${formatNumber(
                t.kcal,
              )} calories`}</Text>
              <Text style={styles.previewSub}>
                {`Protein ${t.protein} g · Carbs ${t.carbs} g · Fat ${t.fat} g`}
              </Text>
              <Stepper
                testID="fuel-kcal"
                label="Adjust calories"
                value={formatNumber(t.kcal)}
                onMinus={() =>
                  setB(x => ({
                    ...x,
                    kcalOverride: Math.max(1200, t.kcal - 50),
                  }))
                }
                onPlus={() =>
                  setB(x => ({
                    ...x,
                    kcalOverride: Math.min(6000, t.kcal + 50),
                  }))
                }
              />
            </View>
          ) : null}
          <PrimaryButton
            testID="fuel-setup-save"
            title="Save"
            onPress={() => {
              saveProfile(store, { ...loadProfile(store), body: b });
              onClose();
            }}
          />
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  scroll: { maxHeight: 560 },
  body: { gap: space.m, paddingBottom: space.l },
  lead: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    color: color.charcoalSoft,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    color: color.muted,
    marginTop: space.s,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  choice: {
    flexGrow: 1,
    minWidth: '30%',
    paddingHorizontal: space.m,
    paddingVertical: space.s + 2,
    borderRadius: radius.tile,
    backgroundColor: color.glass,
    borderWidth: 1,
    borderColor: color.glassBorder,
  },
  choiceOn: { backgroundColor: color.charcoal, borderColor: color.charcoal },
  choiceText: { fontSize: 14, fontWeight: '800', color: color.charcoal },
  choiceTextOn: { color: color.bgTop },
  choiceHint: {
    fontSize: 12,
    fontWeight: '500',
    color: color.muted,
    marginTop: 1,
  },
  choiceHintOn: { color: color.bgGlow2 },
  preview: {
    gap: space.xs,
    padding: space.l,
    borderRadius: radius.card,
    backgroundColor: color.accentSoft,
    marginTop: space.s,
  },
  previewK: { fontSize: 13, fontWeight: '700', color: color.accentDeep },
  previewV: { fontSize: 26, fontWeight: '800', color: color.charcoal },
  previewSub: {
    fontSize: 13,
    fontWeight: '600',
    color: color.charcoalSoft,
    marginBottom: space.s,
  },
}));
