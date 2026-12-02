/**
 * Apple Health data → Steady. Pure: the HealthKit adapter fetches raw samples,
 * these functions decide what to keep.
 *
 * Rules:
 * - Weights from Health only fill days that have no weight in Steady. A weight
 *   typed into Steady is never overwritten.
 * - If several weigh-ins exist on one day, the earliest (morning) one is used.
 * - Steps come pre-summed per day from HealthKit's statistics query, which
 *   removes iPhone/Watch double counting.
 * - Sleep is counted for the night that ends on a date; overlapping records
 *   from several sources are merged before summing.
 */
import { addDays, toISODate } from './dates.ts';
import { round1 } from './insights.ts';
import type { CheckIn, WeightUnit } from './types.ts';

export interface WeightSample {
  /** ms since epoch */
  time: number;
  kg: number;
}

export interface SleepSample {
  start: number;
  end: number;
  /** HealthKit sleep analysis value: 0 inBed, 1 asleep, 2 awake, 3 core, 4 deep, 5 REM */
  value: number;
}

export interface DaySteps {
  date: string;
  steps: number;
}

export interface HealthDay {
  steps?: number;
  sleepHours?: number;
}

export interface HealthSyncState {
  enabled: boolean;
  /** ISO timestamp of the last successful sync */
  lastSync: string | null;
}

export const DEFAULT_HEALTH_SYNC: HealthSyncState = { enabled: false, lastSync: null };

/**
 * Everything read from Apple Health, kept apart from the user's own entries.
 * The app stores it in iOS's Caches folder, which is never included in iCloud
 * or computer backups (Apple: health data may not be stored in iCloud). If iOS
 * clears the folder, the next sync simply reads it from Apple Health again.
 */
export interface HealthCache {
  version: 1;
  /** Earliest weigh-in per day, in kg */
  weightsKg: Record<string, number>;
  days: Record<string, HealthDay>;
  lastSync: string | null;
}

export const EMPTY_HEALTH_CACHE: HealthCache = { version: 1, weightsKg: {}, days: {}, lastSync: null };

/** Days fetched on the first sync, and on later ones. */
export const FIRST_SYNC_DAYS = 90;
export const SYNC_DAYS = 14;

const ASLEEP = new Set([1, 3, 4, 5]);

/** Earliest weigh-in per local day. */
export function weightsByDay(samples: WeightSample[]): Map<string, number> {
  const best = new Map<string, WeightSample>();
  for (const s of samples) {
    if (!(s.kg >= 20 && s.kg <= 400)) continue;
    const d = toISODate(new Date(s.time));
    const cur = best.get(d);
    if (!cur || s.time < cur.time) best.set(d, s);
  }
  return new Map([...best].map(([d, s]) => [d, s.kg]));
}

/** Hours asleep per night, keyed by the local date the sleep ended on. */
export function sleepByNight(samples: SleepSample[]): Map<string, number> {
  const byDay = new Map<string, [number, number][]>();
  for (const s of samples) {
    if (!ASLEEP.has(s.value) || s.end <= s.start) continue;
    const d = toISODate(new Date(s.end));
    const list = byDay.get(d) ?? [];
    list.push([s.start, s.end]);
    byDay.set(d, list);
  }
  const out = new Map<string, number>();
  for (const [d, intervals] of byDay) {
    intervals.sort((a, b) => a[0] - b[0]);
    let total = 0;
    let [cs, ce] = intervals[0];
    for (const [s, e] of intervals.slice(1)) {
      if (s <= ce) ce = Math.max(ce, e);
      else {
        total += ce - cs;
        [cs, ce] = [s, e];
      }
    }
    total += ce - cs;
    out.set(d, round1(total / 3_600_000));
  }
  return out;
}

/** Combines steps and sleep into per-day health records, replacing those days in `existing`. */
export function mergeHealthDays(existing: Record<string, HealthDay>, steps: DaySteps[], sleep: Map<string, number>): Record<string, HealthDay> {
  const next = { ...existing };
  for (const s of steps) {
    if (s.steps > 0) next[s.date] = { ...next[s.date], steps: Math.round(s.steps) };
  }
  for (const [d, h] of sleep) {
    if (h > 0) next[d] = { ...next[d], sleepHours: h };
  }
  return next;
}

export function healthAverages(health: Record<string, HealthDay>, from: string, to: string) {
  const days = Object.entries(health).filter(([d]) => d >= from && d <= to);
  const steps = days.map(([, h]) => h.steps).filter((x): x is number => x != null);
  const sleep = days.map(([, h]) => h.sleepHours).filter((x): x is number => x != null);
  return {
    steps: steps.length ? Math.round(steps.reduce((a, b) => a + b, 0) / steps.length) : null,
    sleepHours: sleep.length ? round1(sleep.reduce((a, b) => a + b, 0) / sleep.length) : null,
  };
}

/**
 * "Appetite is 0.8 higher after nights under 6 hours of sleep."
 * Needs at least 3 short nights and 3 good nights (7 h+) with an appetite rating that day.
 */
export function sleepAppetiteInsight(checkIns: CheckIn[], health: Record<string, HealthDay>): string | null {
  const short: number[] = [];
  const good: number[] = [];
  for (const c of checkIns) {
    const h = health[c.date]?.sleepHours;
    if (c.appetite == null || h == null) continue;
    if (h < 6) short.push(c.appetite);
    else if (h >= 7) good.push(c.appetite);
  }
  if (short.length < 3 || good.length < 3) return null;
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const diff = round1(avg(short) - avg(good));
  if (diff < 0.5) return null;
  return `Your appetite is ${diff} points higher after nights under 6 hours of sleep.`;
}

/** Start of the fetch window: midnight `days - 1` days before today. */
export function syncWindowStart(today: string, firstSync: boolean): string {
  return addDays(today, -((firstSync ? FIRST_SYNC_DAYS : SYNC_DAYS) - 1));
}

/** Avoid re-syncing on every app open: at most once per `minutes`. */
export function shouldAutoSync(state: HealthSyncState, now: Date, minutes = 60): boolean {
  if (!state.enabled) return false;
  if (!state.lastSync) return true;
  return now.getTime() - new Date(state.lastSync).getTime() >= minutes * 60_000;
}

/** Folds one sync's samples into the cache. Days in the new window replace older values. */
export function mergeSyncIntoCache(
  cache: HealthCache,
  fetched: { weights: WeightSample[]; steps: DaySteps[]; sleep: SleepSample[] },
  at: string,
): HealthCache {
  return {
    version: 1,
    weightsKg: { ...cache.weightsKg, ...Object.fromEntries(weightsByDay(fetched.weights)) },
    days: mergeHealthDays(cache.days, fetched.steps, sleepByNight(fetched.sleep)),
    lastSync: at,
  };
}

const LB_PER_KG = 2.20462;

/**
 * The check-ins the app shows: the user's own entries, plus Apple Health
 * weights on days without a typed weight (marked `weightFromHealth`).
 * A typed weight always wins. Nothing here is saved.
 */
export function withHealthWeights(checkIns: Record<string, CheckIn>, weightsKg: Record<string, number>, unit: WeightUnit, today: string): Record<string, CheckIn> {
  const out = { ...checkIns };
  for (const [date, kg] of Object.entries(weightsKg)) {
    if (date > today || out[date]?.weight != null) continue;
    const w = round1(unit === 'lb' ? kg * LB_PER_KG : kg);
    out[date] = { ...(out[date] ?? { date, appetite: null, foodNoise: null, mood: null, protein: 0 }), date, weight: w, weightFromHealth: true };
  }
  return out;
}

/** Reads the cache file; anything unreadable counts as empty (the next sync refills it). */
export function parseHealthCache(text: string | null): HealthCache {
  if (!text) return EMPTY_HEALTH_CACHE;
  try {
    const raw = JSON.parse(text);
    if (raw?.version !== 1 || typeof raw.weightsKg !== 'object' || typeof raw.days !== 'object') return EMPTY_HEALTH_CACHE;
    const weightsKg: Record<string, number> = {};
    for (const [d, v] of Object.entries(raw.weightsKg ?? {})) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && typeof v === 'number' && v >= 20 && v <= 400) weightsKg[d] = v;
    const days: Record<string, HealthDay> = {};
    for (const [d, v] of Object.entries(raw.days ?? {})) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || typeof v !== 'object' || v === null) continue;
      const h = v as Record<string, unknown>;
      days[d] = {
        ...(typeof h.steps === 'number' ? { steps: h.steps } : {}),
        ...(typeof h.sleepHours === 'number' ? { sleepHours: h.sleepHours } : {}),
      };
    }
    return { version: 1, weightsKg, days, lastSync: typeof raw.lastSync === 'string' ? raw.lastSync : null };
  } catch {
    return EMPTY_HEALTH_CACHE;
  }
}
