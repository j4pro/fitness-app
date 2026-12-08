import React from 'react';
import { View } from 'react-native';
import { BackPill } from '../../components/BackPill';
import { GradientFill } from '../../components/GradientFill';
import { Text } from '../../components/Text';
import type { FeatureDescriptor } from '../../features/types';
import { makeStyles } from '../../theme/theme';
import { tokens } from '../../theme/tokens';

const { space } = tokens;

/** Back pill, then the feature's gradient icon, name and plain subtitle. */
export function FeatureHeader({
  feature: f,
  back,
  right,
}: {
  feature: FeatureDescriptor;
  back: { label: string; onPress(): void };
  right?: React.ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <BackPill
          testID={`${f.id}-back`}
          label={back.label}
          onPress={back.onPress}
        />
        {right}
      </View>
      <View style={styles.titleRow}>
        <View style={styles.icon}>
          <GradientFill
            id={`fh-${f.id}`}
            from={f.colors.from}
            to={f.colors.to}
            radius={14}
          />
          <f.Icon size={21} color="#FFFFFF" />
        </View>
        <View>
          <Text style={styles.title}>{f.name}</Text>
          <Text style={styles.sub}>{f.subtitle}</Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles(color => ({
  wrap: { gap: space.m },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  icon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: color.charcoal,
    letterSpacing: -0.8,
    lineHeight: 33,
  },
  sub: { fontSize: 14, fontWeight: '600', color: color.muted },
}));
