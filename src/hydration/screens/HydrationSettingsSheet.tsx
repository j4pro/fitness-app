import React, { useEffect, useState } from 'react';
import { Text } from '../../components/Text';
import { BottomSheet } from '../../components/BottomSheet';
import { tokens } from '../../theme/tokens';
import { makeStyles } from '../../theme/theme';
import type { HydrationSettings } from '../types';
import {
  GOAL_MAX,
  GOAL_MIN,
  GoalStepper,
  IntervalChips,
  PrimaryButton,
  RemindersSwitch,
  UnitToggle,
  WakingHours,
} from './settingsControls';

export function validateSettings(s: HydrationSettings): string | null {
  if (s.goalMl < GOAL_MIN || s.goalMl > GOAL_MAX) {
    return 'Goal must be between 500 and 6,000 ml';
  }
  if (s.wakeEndMin <= s.wakeStartMin) {
    return 'Bedtime must be after wake-up time';
  }
  return null;
}

interface Props {
  visible: boolean;
  settings: HydrationSettings;
  onSave(s: HydrationSettings): void;
  onClose(): void;
}

export function HydrationSettingsSheet({
  visible,
  settings,
  onSave,
  onClose,
}: Props) {
  const styles = useStyles();
  const [draft, setDraft] = useState(settings);
  useEffect(() => {
    if (visible) {
      setDraft(settings);
    }
    // Reset the draft each time the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const change = (patch: Partial<HydrationSettings>) =>
    setDraft(d => ({ ...d, ...patch }));
  const error = validateSettings(draft);

  return (
    <BottomSheet visible={visible} title="Hydration settings" onClose={onClose}>
      <GoalStepper s={draft} onChange={change} />
      <UnitToggle s={draft} onChange={change} />
      <WakingHours s={draft} onChange={change} />
      <IntervalChips s={draft} onChange={change} />
      <RemindersSwitch s={draft} onChange={change} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <PrimaryButton
        testID="settings-save"
        title="Save"
        disabled={!!error}
        onPress={() => {
          onSave(draft);
          onClose();
        }}
      />
    </BottomSheet>
  );
}

const useStyles = makeStyles(color => ({
  error: { color: color.accent, fontSize: tokens.font.small + 1 },
}));
