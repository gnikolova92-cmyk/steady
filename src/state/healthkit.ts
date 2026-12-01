import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';

import type { DaySteps, SleepSample, WeightSample } from '@/lib/health.ts';
import { parseISODate } from '@/lib/dates.ts';

type HK = typeof import('@kingstinct/react-native-healthkit');

/**
 * HealthKit lives in native code that Expo Go and the web preview don't have.
 * Load it lazily so the rest of the app still runs there.
 */
let cached: HK | null | undefined;
function hk(): HK | null {
  if (cached !== undefined) return cached;
  cached = null;
  if (Platform.OS !== 'ios') return cached;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return cached; // Expo Go
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@kingstinct/react-native-healthkit') as HK;
    if (mod.isHealthDataAvailable()) cached = mod;
  } catch {
    cached = null;
  }
  return cached;
}

export type HealthAvailability = 'available' | 'expo-go' | 'not-iphone' | 'unavailable';

export function healthAvailability(): HealthAvailability {
  if (Platform.OS !== 'ios') return 'not-iphone';
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return 'expo-go';
  return hk() ? 'available' : 'unavailable';
}

const READ = ['HKQuantityTypeIdentifierBodyMass', 'HKQuantityTypeIdentifierStepCount', 'HKCategoryTypeIdentifierSleepAnalysis'] as const;

/**
 * Shows Apple's permission sheet. iOS never tells apps whether read access was
 * granted, so this only says whether the sheet could be shown.
 */
export async function requestHealthAccess(): Promise<boolean> {
  const mod = hk();
  if (!mod) return false;
  return mod.requestAuthorization({ toRead: READ });
}

export interface HealthFetch {
  weights: WeightSample[];
  steps: DaySteps[];
  sleep: SleepSample[];
}

/** Reads weight, daily steps and sleep from `from` (YYYY-MM-DD, local midnight) until now. */
export async function fetchHealth(from: string): Promise<HealthFetch> {
  const mod = hk();
  if (!mod) return { weights: [], steps: [], sleep: [] };
  const startDate = parseISODate(from);
  const endDate = new Date();
  const filter = { date: { startDate, endDate } };

  const [weights, steps, sleep] = await Promise.all([
    mod.queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', { limit: -1, unit: 'kg', ascending: true, filter }),
    mod.queryStatisticsCollectionForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], startDate, { day: 1 }, { filter, unit: 'count' }),
    mod.queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', { limit: -1, ascending: true, filter }),
  ]);

  const pad = (n: number) => String(n).padStart(2, '0');
  const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  return {
    weights: weights.map((s) => ({ time: s.startDate.getTime(), kg: s.quantity })),
    steps: steps.filter((r) => r.startDate && r.sumQuantity).map((r) => ({ date: iso(r.startDate as Date), steps: r.sumQuantity!.quantity })),
    sleep: sleep.map((s) => ({ start: s.startDate.getTime(), end: s.endDate.getTime(), value: Number(s.value) })),
  };
}
