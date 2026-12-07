import type { Unit } from './types';

const ML_PER_OZ = 29.5735;

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_OZ);
}

export function mlToOz(ml: number): number {
  return Math.round(ml / ML_PER_OZ);
}

export function formatNumber(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatAmount(ml: number, unit: Unit): string {
  if (unit === 'oz') {
    return `${mlToOz(ml)} oz`;
  }
  if (ml < 1000) {
    return `${Math.round(ml)} ml`;
  }
  const litres = Math.round(ml / 100) / 10;
  return `${
    Number.isInteger(litres) ? litres.toFixed(0) : litres.toFixed(1)
  } L`;
}

export function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    return `${Math.floor(minutes / 60)} h`;
  }
  return `${Math.max(0, Math.floor(minutes))} min`;
}

export function presetsFor(unit: Unit): number[] {
  return unit === 'oz' ? [ozToMl(5), ozToMl(8), ozToMl(16)] : [150, 250, 500];
}

export function actionAmountMl(unit: Unit): number {
  return unit === 'oz' ? ozToMl(8) : 250;
}

const CONTAINERS = ['Cup', 'Glass', 'Bottle'];

/** Name a drink by the quick-add preset it matches, else "Custom". */
export function containerName(ml: number, unit: Unit): string {
  const i = presetsFor(unit).indexOf(ml);
  return i >= 0 ? CONTAINERS[i] : 'Custom';
}
