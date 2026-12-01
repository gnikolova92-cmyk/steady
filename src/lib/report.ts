/**
 * Doctor report data. Pure: everything the PDF and the in-app preview show comes from here.
 * It summarises self-reported data; it does not interpret it medically.
 */
import type { CheckIn, Medication, Profile, TaperStep } from './types.ts';
import { addDays, daysBetween } from './dates.ts';
import { healthAverages, type HealthDay } from './health.ts';
import { daysOffGlp, keepZone, round1 } from './insights.ts';

export const MEDICATION_LABEL: Record<Medication, string> = {
  semaglutide: 'Semaglutide',
  tirzepatide: 'Tirzepatide',
  liraglutide: 'Liraglutide',
  oral: 'Oral GLP-1',
  other: 'Other GLP-1',
};

export interface Averages {
  weight: number | null;
  appetite: number | null;
  foodNoise: number | null;
  /** Days with at least one logged value */
  days: number;
}

export interface WeekRow extends Averages {
  start: string;
  end: string;
  protein: number | null;
  proteinDaysHit: number;
}

export interface TaperRow {
  step: TaperStep;
  before: Averages;
  after: Averages;
}

export interface Report {
  generated: string;
  from: string;
  to: string;
  unit: string;
  medication: string;
  status: string;
  lastDoseDate: string | null;
  daysOff: number | null;
  startWeight: number;
  latestWeight: number;
  goalWeight: number;
  totalChange: number;
  keepZone: { low: number; high: number };
  /** % of weigh-ins inside the keep zone during the period */
  inZonePct: number | null;
  weighIns: number;
  proteinTarget: number;
  proteinDaysHit: number;
  proteinDaysLogged: number;
  /** Strength workouts completed in the period */
  strengthSessions: number;
  /** From Apple Health, when connected */
  avgSteps: number | null;
  avgSleepHours: number | null;
  weeks: WeekRow[];
  taper: TaperRow[];
}

const avg = (xs: (number | null | undefined)[]) => {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? round1(v.reduce((a, b) => a + b, 0) / v.length) : null;
};

/** Averages over check-ins with `from <= date <= to`. */
export function averages(checkIns: CheckIn[], from: string, to: string): Averages {
  const inRange = checkIns.filter((c) => c.date >= from && c.date <= to);
  const logged = inRange.filter((c) => c.weight != null || c.appetite != null || c.foodNoise != null || c.protein > 0);
  return {
    weight: avg(inRange.map((c) => c.weight)),
    appetite: avg(inRange.map((c) => c.appetite)),
    foodNoise: avg(inRange.map((c) => c.foodNoise)),
    days: logged.length,
  };
}

const STATUS_LABEL = { on: 'Currently taking', tapering: 'Tapering', stopped: 'Stopped' } as const;

/** Window used on each side of a dose change for the before/after comparison. */
export const TAPER_WINDOW_DAYS = 14;

export function buildReport(
  profile: Profile,
  checkIns: CheckIn[],
  taper: TaperStep[],
  today: string,
  weeks = 12,
  workoutDates: string[] = [],
  health: Record<string, HealthDay> = {},
): Report {
  const sorted = [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
  const earliest = sorted[0]?.date ?? today;
  const windowStart = addDays(today, -(weeks * 7 - 1));
  const from = earliest > windowStart ? earliest : windowStart;
  const period = sorted.filter((c) => c.date >= from && c.date <= today);

  const zone = keepZone(profile.goalWeight);
  const weighIns = period.filter((c) => c.weight != null);
  const inZone = weighIns.filter((c) => (c.weight as number) >= zone.low && (c.weight as number) <= zone.high).length;
  const latestWeight = [...weighIns].reverse()[0]?.weight ?? profile.currentWeight;

  const proteinLogged = period.filter((c) => c.protein > 0);

  // 7-day blocks ending today, oldest first; empty weeks are left out.
  const rows: WeekRow[] = [];
  const nWeeks = Math.ceil((daysBetween(from, today) + 1) / 7);
  for (let i = nWeeks - 1; i >= 0; i--) {
    const end = addDays(today, -7 * i);
    const start = addDays(end, -6);
    const week = period.filter((c) => c.date >= start && c.date <= end);
    const a = averages(period, start, end);
    if (a.days === 0) continue;
    const pDays = week.filter((c) => c.protein > 0);
    rows.push({
      ...a,
      start,
      end,
      protein: pDays.length ? Math.round(pDays.reduce((s, c) => s + c.protein, 0) / pDays.length) : null,
      proteinDaysHit: week.filter((c) => c.protein >= profile.proteinTarget).length,
    });
  }

  const taperRows: TaperRow[] = [...taper]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((step) => ({
      step,
      before: averages(sorted, addDays(step.date, -TAPER_WINDOW_DAYS), addDays(step.date, -1)),
      after: averages(sorted, step.date, addDays(step.date, TAPER_WINDOW_DAYS - 1) < today ? addDays(step.date, TAPER_WINDOW_DAYS - 1) : today),
    }));

  return {
    generated: today,
    from,
    to: today,
    unit: profile.unit,
    medication: MEDICATION_LABEL[profile.medication],
    status: STATUS_LABEL[profile.status],
    lastDoseDate: profile.lastDoseDate,
    daysOff: daysOffGlp(profile, today),
    startWeight: profile.startWeight,
    latestWeight,
    goalWeight: profile.goalWeight,
    totalChange: round1(latestWeight - profile.startWeight),
    keepZone: zone,
    inZonePct: weighIns.length ? Math.round((inZone / weighIns.length) * 100) : null,
    weighIns: weighIns.length,
    proteinTarget: profile.proteinTarget,
    proteinDaysHit: proteinLogged.filter((c) => c.protein >= profile.proteinTarget).length,
    proteinDaysLogged: proteinLogged.length,
    strengthSessions: workoutDates.filter((d) => d >= from && d <= today).length,
    avgSteps: healthAverages(health, from, today).steps,
    avgSleepHours: healthAverages(health, from, today).sleepHours,
    weeks: rows,
    taper: taperRows,
  };
}

/** "+1.2" / "−0.8" / "0" for before→after changes; null when either side is missing. */
export function delta(before: number | null, after: number | null): string | null {
  if (before == null || after == null) return null;
  const d = round1(after - before);
  if (d === 0) return '0';
  return d > 0 ? `+${d}` : `−${Math.abs(d)}`;
}
