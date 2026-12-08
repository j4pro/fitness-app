import { NativeModules } from 'react-native';
import type { HealthDay, HealthSource } from './types';

interface Native {
  availability(): Promise<string>;
  requestAccess(): Promise<boolean>;
  getDay(key: string): Promise<HealthDay>;
  getSleep?(
    key: string,
  ): Promise<{ stages?: { start: number; end: number; stage: string }[] }>;
}

const native: Native | undefined = NativeModules.GainlyHealth;

/** Apple Health (iOS) / Health Connect (Android) via the GainlyHealth module. */
export const nativeHealthSource: HealthSource = {
  async availability() {
    if (!native) {
      return 'unavailable';
    }
    const a = await native.availability();
    return a === 'available' || a === 'needs-install' ? a : 'unavailable';
  },
  async requestAccess() {
    return native ? native.requestAccess() : false;
  },
  async getDay(key) {
    if (!native) {
      throw new Error('Health data is not available on this device');
    }
    return native.getDay(key);
  },
  async getSleep(key) {
    if (!native?.getSleep) {
      return [];
    }
    const r = await native.getSleep(key);
    return r?.stages ?? [];
  },
};
