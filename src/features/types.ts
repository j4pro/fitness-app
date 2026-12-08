import type React from 'react';
import type { KeyValueStore } from '../hydration/store';

export type FeatureId = 'hydrate' | 'move' | 'burn' | 'fuel' | 'rest' | 'train';

/** What a feature shows about today on Home and in the Features hub. */
export interface FeatureToday {
  value: string;
  unit?: string;
  /** Plain-language line, e.g. "of 2.5 L". */
  caption: string;
  /** 0..1, or null when the feature has no daily goal. */
  progress: number | null;
}

export interface FeatureDescriptor {
  id: FeatureId;
  /** Gainly voice name, e.g. "Fuel". */
  name: string;
  /** Plain subtitle, e.g. "Food & calories". */
  subtitle: string;
  colors: { from: string; to: string };
  Icon: (p: { size?: number; color: string }) => React.JSX.Element;
  status: 'live' | 'soon';
  /** Root-stack route that opens the feature. */
  route?: string;
  useToday?(): FeatureToday;
  /** Last 7 days, oldest first, for sparklines. */
  useSpark?(): number[];
  /** Was the goal met on this day? null = not applicable. */
  goalMet?(store: KeyValueStore, key: string): boolean | null;
}
