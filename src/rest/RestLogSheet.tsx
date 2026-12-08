import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BottomSheet } from '../components/BottomSheet';
import { Stepper } from '../components/Stepper';
import { Text } from '../components/Text';
import { clockTime } from '../hydration/components/clockTime';
import { useHydrationDeps } from '../hydration/HydrationContext';
import { PrimaryButton } from '../hydration/screens/settingsControls';
import { keyToDate } from '../hydration/history';
import { makeStyles } from '../theme/theme';
import { tokens } from '../theme/tokens';
import { clearLoggedNight, formatSleep, logNight, nightFor } from './sleep';

const { space } = tokens;
const STEP = 15;
const BED_MIN = -6 * 60; // 18:00 the evening before
const BED_MAX = 3 * 60; // 03:00
const WAKE_MIN = 3 * 60;
const WAKE_MAX = 14 * 60;

/** Bedtime and wake time for the night ending on `dayKey`. */
export function RestLogSheet({
  visible,
  dayKey,
  onClose,
}: {
  visible: boolean;
  dayKey: string;
  onClose(): void;
}) {
  const styles = useStyles();
  const { store } = useHydrationDeps();
  const midnight = keyToDate(dayKey).getTime();
  const [bed, setBed] = useState(-60);
  const [wake, setWake] = useState(7 * 60);
  const [mine, setMine] = useState(false);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const n = nightFor(store, dayKey);
    if (n) {
      setBed(Math.round((n.bed - midnight) / 60000 / STEP) * STEP);
      setWake(Math.round((n.wake - midnight) / 60000 / STEP) * STEP);
    }
    setMine(n?.source === 'you');
  }, [visible, store, dayKey, midnight]);

  const at = (m: number) => new Date(midnight + m * 60000);
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, v));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Log last night"
      testID="rest-log-sheet"
    >
      <View style={styles.body}>
        <Text style={styles.lead}>When did you fall asleep and wake up?</Text>
        <Stepper
          testID="bed-time"
          label="Fell asleep"
          value={clockTime(at(bed))}
          onMinus={() => setBed(b => clamp(b - STEP, BED_MIN, BED_MAX))}
          onPlus={() => setBed(b => clamp(b + STEP, BED_MIN, BED_MAX))}
        />
        <Stepper
          testID="wake-time"
          label="Woke up"
          value={clockTime(at(wake))}
          onMinus={() => setWake(w => clamp(w - STEP, WAKE_MIN, WAKE_MAX))}
          onPlus={() => setWake(w => clamp(w + STEP, WAKE_MIN, WAKE_MAX))}
        />
        <Text style={styles.total}>
          {wake > bed
            ? `That's ${formatSleep(wake - bed)} of sleep`
            : 'Wake time must be after bedtime'}
        </Text>
        <PrimaryButton
          testID="rest-log-save"
          title="Save"
          disabled={wake <= bed}
          onPress={() => {
            logNight(
              store,
              dayKey,
              midnight + bed * 60000,
              midnight + wake * 60000,
            );
            onClose();
          }}
        />
        {mine ? (
          <Pressable
            testID="rest-log-clear"
            onPress={() => {
              clearLoggedNight(store, dayKey);
              onClose();
            }}
            style={styles.clear}
          >
            <Text style={styles.clearText}>Use health data instead</Text>
          </Pressable>
        ) : null}
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  body: { gap: space.m, paddingBottom: space.l },
  lead: { fontSize: 14, fontWeight: '500', color: color.charcoalSoft },
  total: {
    fontSize: 15,
    fontWeight: '800',
    color: color.charcoal,
    textAlign: 'center',
  },
  clear: { alignItems: 'center', paddingVertical: space.m },
  clearText: { fontSize: 14, fontWeight: '700', color: color.muted },
}));
