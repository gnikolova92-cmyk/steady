/**
 * Backup, restore, unit conversion and input parsing. Pure: the screens call
 * these and hand the results to the store.
 */
import { DEFAULT_REMINDERS, type ReminderSettings } from './reminders.ts';
import type { CheckIn, Profile, TaperStep, WeightUnit } from './types.ts';
import { round1 } from './insights.ts';
import type { WorkoutLogEntry } from './workouts.ts';

/** Everything a backup holds. The subscription is never part of it: that comes from the App Store. */
export interface AppData {
  profile: Profile | null;
  checkIns: Record<string, CheckIn>;
  taper: TaperStep[];
  reminders: ReminderSettings;
  workoutLog: WorkoutLogEntry[];
}

export const BACKUP_VERSION = 1;

/**
 * Backups hold only what the user entered. Weights shown from Apple Health are
 * left out (Health re-imports them after a restore), so Health data never ends
 * up in a file the user might save to iCloud Drive.
 */
export function makeBackup(data: AppData, now: Date): string {
  const { profile, taper, reminders, workoutLog } = data;
  const checkIns: Record<string, CheckIn> = {};
  for (const [d, c] of Object.entries(data.checkIns)) {
    const { weightFromHealth, ...rest } = c;
    const own: CheckIn = weightFromHealth ? { ...rest, weight: null } : rest;
    if (own.weight != null || own.appetite != null || own.foodNoise != null || own.mood != null || own.protein > 0) checkIns[d] = own;
  }
  return JSON.stringify({ app: 'steady', version: BACKUP_VERSION, exportedAt: now.toISOString(), data: { profile, checkIns, taper, reminders, workoutLog } });
}

export function backupFileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `steady-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

export interface BackupSummary {
  exportedAt: string;
  days: number;
  workouts: number;
  taperSteps: number;
  /** Entries that were malformed and left out */
  skipped: number;
}

export type ParseResult = { ok: true; data: AppData; summary: BackupSummary } | { ok: false; error: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, min: number, max: number) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const optScale = (v: unknown) => v === null || v === undefined || (Number.isInteger(v) && num(v, 1, 5));
const oneOf = <T extends string>(v: unknown, xs: readonly T[]): v is T => typeof v === 'string' && (xs as readonly string[]).includes(v);

const FEARS = ['regain', 'food_noise', 'muscle', 'cravings'] as const;

function validProfile(p: unknown): p is Profile {
  if (!isObj(p)) return false;
  return (
    oneOf(p.status, ['on', 'tapering', 'stopped'] as const) &&
    oneOf(p.medication, ['semaglutide', 'tirzepatide', 'liraglutide', 'oral', 'other'] as const) &&
    oneOf(p.unit, ['kg', 'lb'] as const) &&
    oneOf(p.fear, FEARS) &&
    (p.fears === undefined || (Array.isArray(p.fears) && p.fears.length > 0 && p.fears.every((f) => oneOf(f, FEARS)))) &&
    num(p.startWeight, 20, 700) &&
    num(p.currentWeight, 20, 700) &&
    num(p.goalWeight, 20, 700) &&
    num(p.proteinTarget, 20, 400) &&
    (p.lastDoseDate === null || (typeof p.lastDoseDate === 'string' && DATE_RE.test(p.lastDoseDate))) &&
    typeof p.createdAt === 'string'
  );
}

function validCheckIn(c: unknown, key: string): c is CheckIn {
  if (!isObj(c)) return false;
  return (
    c.date === key &&
    DATE_RE.test(key) &&
    (c.weight === null || num(c.weight, 20, 700)) &&
    optScale(c.appetite) &&
    optScale(c.foodNoise) &&
    optScale(c.mood) &&
    num(c.protein, 0, 1000)
  );
}

/**
 * Reads a backup file. Rejects files that aren't Steady backups or have a
 * broken profile; skips individual malformed entries and reports how many.
 */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This isn’t a Steady backup file (it couldn’t be read).' };
  }
  if (!isObj(raw) || raw.app !== 'steady' || !isObj(raw.data)) {
    return { ok: false, error: 'This file isn’t a Steady backup.' };
  }
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) {
    return { ok: false, error: 'This backup was made by a newer version of Steady. Update the app, then try again.' };
  }
  const d = raw.data;
  if (!validProfile(d.profile)) {
    return { ok: false, error: 'The backup is damaged (the profile is missing or invalid).' };
  }

  let skipped = 0;
  const checkIns: Record<string, CheckIn> = {};
  if (isObj(d.checkIns)) {
    for (const [k, v] of Object.entries(d.checkIns)) {
      if (validCheckIn(v, k)) {
        checkIns[k] = { date: k, weight: v.weight ?? null, appetite: v.appetite ?? null, foodNoise: v.foodNoise ?? null, mood: v.mood ?? null, protein: v.protein };
      } else skipped++;
    }
  }

  const taper: TaperStep[] = [];
  for (const t of Array.isArray(d.taper) ? d.taper : []) {
    if (isObj(t) && typeof t.id === 'string' && typeof t.date === 'string' && DATE_RE.test(t.date) && typeof t.dose === 'string') {
      taper.push({ id: t.id, date: t.date, dose: t.dose.slice(0, 200), note: typeof t.note === 'string' ? t.note.slice(0, 500) : '' });
    } else skipped++;
  }

  const workoutLog: WorkoutLogEntry[] = [];
  for (const w of Array.isArray(d.workoutLog) ? d.workoutLog : []) {
    if (isObj(w) && typeof w.id === 'string' && typeof w.date === 'string' && DATE_RE.test(w.date) && typeof w.routineId === 'string') {
      workoutLog.push({ id: w.id, date: w.date, routineId: w.routineId });
    } else skipped++;
  }

  const rem = isObj(d.reminders) ? d.reminders : {};
  const reminders: ReminderSettings = {
    daily: rem.daily === true,
    hour: num(rem.hour, 0, 23) ? (rem.hour as number) : DEFAULT_REMINDERS.hour,
    minute: num(rem.minute, 0, 59) ? (rem.minute as number) : DEFAULT_REMINDERS.minute,
    weeklyPlan: rem.weeklyPlan === true,
    streakSaver: rem.streakSaver === true,
    asked: rem.asked === true,
  };

  return {
    ok: true,
    data: { profile: d.profile, checkIns, taper, reminders, workoutLog },
    summary: {
      exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
      days: Object.keys(checkIns).length,
      workouts: workoutLog.length,
      taperSteps: taper.length,
      skipped,
    },
  };
}

// Units -------------------------------------------------------------------

export const LB_PER_KG = 2.20462;

export function convertWeight(w: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return w;
  return round1(to === 'lb' ? w * LB_PER_KG : w / LB_PER_KG);
}

/** Converts every stored weight to the new unit. Protein (grams) is unchanged. */
export function convertUnits(profile: Profile, checkIns: Record<string, CheckIn>, to: WeightUnit) {
  const from = profile.unit;
  if (from === to) return { profile, checkIns };
  const c = (w: number) => convertWeight(w, from, to);
  const next: Record<string, CheckIn> = {};
  for (const [k, v] of Object.entries(checkIns)) next[k] = { ...v, weight: v.weight == null ? null : c(v.weight) };
  return {
    profile: { ...profile, unit: to, startWeight: c(profile.startWeight), currentWeight: c(profile.currentWeight), goalWeight: c(profile.goalWeight) },
    checkIns: next,
  };
}

/** Most recent logged weight, or null. */
export function latestWeight(checkIns: Record<string, CheckIn>): number | null {
  const withW = Object.values(checkIns).filter((c) => c.weight != null);
  if (!withW.length) return null;
  return withW.reduce((a, b) => (b.date > a.date ? b : a)).weight;
}

// Input parsing --------------------------------------------------------------

/** "79,5" / " 79.5 " → 79.5. Null for empty or out-of-range input. */
export function parseWeightInput(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^\d{1,3}(\.\d+)?$/.test(t)) return null;
  const n = round1(parseFloat(t));
  return n >= 20 && n <= 700 ? n : null;
}

export function parseProteinInput(text: string): number | null {
  const t = text.trim();
  if (!/^\d{1,4}$/.test(t)) return null;
  const n = parseInt(t, 10);
  return n <= 1000 ? n : null;
}

/** Accepts YYYY-MM-DD that is a real calendar date not after `today`. */
export function parseDateInput(text: string, today: string): string | null {
  const t = text.trim();
  if (!DATE_RE.test(t)) return null;
  const [y, m, d] = t.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return t <= today ? t : null;
}
