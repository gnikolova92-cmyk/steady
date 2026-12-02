/**
 * Pure wellness logic: keep zone, trend, regain alerts, streaks, weekly plan.
 * Plain rules, no medical advice. Imports use explicit .ts extensions so the
 * file runs under `node --test` without a build step.
 */
import type { CheckIn, Profile } from './types.ts';
import { addDays, daysBetween } from './dates.ts';

/** ±2.5% band around the goal weight. */
export const KEEP_ZONE_PCT = 0.025;

export function keepZone(goalWeight: number) {
  return {
    low: round1(goalWeight * (1 - KEEP_ZONE_PCT)),
    high: round1(goalWeight * (1 + KEEP_ZONE_PCT)),
  };
}

/** Round to 1 decimal; toPrecision absorbs float error (78 × 1.025 = 79.94999…). */
export function round1(n: number) {
  return Math.round(Number((n * 10).toPrecision(12))) / 10;
}

function sortByDate(checkIns: CheckIn[]) {
  return [...checkIns].sort((a, b) => a.date.localeCompare(b.date));
}

/** Average of logged weights in the 7 days ending on `endDate` (inclusive). */
export function sevenDayAverage(checkIns: CheckIn[], endDate: string): number | null {
  const start = addDays(endDate, -6);
  const ws = checkIns
    .filter((c) => c.date >= start && c.date <= endDate && c.weight != null)
    .map((c) => c.weight as number);
  if (ws.length === 0) return null;
  return round1(ws.reduce((a, b) => a + b, 0) / ws.length);
}

export type AlertReason = 'weight_trend' | 'appetite_streak';

export interface RegainAlert {
  reasons: AlertReason[];
  trendPct: number | null;
  message: string;
}

/**
 * v1 early-warning rule:
 *  - 7-day average weight ≥ 1% above the top of the keep zone, or
 *  - appetite ≥ 4 for 3+ consecutive logged days ending today.
 */
export function regainAlert(profile: Profile, checkIns: CheckIn[], date: string): RegainAlert | null {
  const reasons: AlertReason[] = [];
  const avg = sevenDayAverage(checkIns, date);
  const { high } = keepZone(profile.goalWeight);
  let trendPct: number | null = null;
  if (avg != null) {
    trendPct = round1(((avg - high) / high) * 100);
    if (trendPct >= 1) reasons.push('weight_trend');
  }

  const byDate = new Map(checkIns.map((c) => [c.date, c]));
  let streak = 0;
  for (let d = date; ; d = addDays(d, -1)) {
    const c = byDate.get(d);
    if (!c || c.appetite == null || c.appetite < 4) break;
    streak++;
  }
  if (streak >= 3) reasons.push('appetite_streak');

  if (reasons.length === 0) return null;
  const parts: string[] = [];
  if (reasons.includes('weight_trend')) parts.push(`your 7-day average is ${trendPct}% above your keep zone`);
  if (reasons.includes('appetite_streak')) parts.push(`${parts.length ? 'appetite' : 'your appetite'} has been high ${streak} days in a row`);
  const sentence = parts.join(' and ');
  return {
    reasons,
    trendPct,
    message: `${sentence[0].toUpperCase()}${sentence.slice(1)}. Small moves now keep it easy.`,
  };
}

/** Consecutive days with a check-in, ending today (or yesterday if today isn't logged yet). */
export function checkInStreak(checkIns: CheckIn[], date: string): number {
  const dates = new Set(checkIns.filter(isLogged).map((c) => c.date));
  let d = dates.has(date) ? date : addDays(date, -1);
  let n = 0;
  while (dates.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export function isLogged(c: CheckIn) {
  return c.weight != null || c.appetite != null || c.foodNoise != null || c.mood != null || c.protein > 0;
}

export function daysOffGlp(profile: Profile, date: string): number | null {
  if (profile.status !== 'stopped' || !profile.lastDoseDate) return null;
  return Math.max(0, daysBetween(profile.lastDoseDate, date));
}

/** Suggested protein target: ~1.2 g per kg of goal weight, rounded to 5 g, clamped. */
export function suggestedProtein(goalWeight: number, unit: 'kg' | 'lb'): number {
  const kg = unit === 'lb' ? goalWeight * 0.4536 : goalWeight;
  return Math.min(180, Math.max(60, Math.round((kg * 1.2) / 5) * 5));
}

export interface WeeklyPlan {
  proteinTarget: number;
  strengthSessions: number;
  focus: string;
}

/**
 * Picks one habit focus for the week from the last 7 days of data.
 * Order matters: the first matching signal wins.
 */
export function weeklyPlan(profile: Profile, checkIns: CheckIn[], date: string): WeeklyPlan {
  const start = addDays(date, -6);
  const week = sortByDate(checkIns).filter((c) => c.date >= start && c.date <= date);
  const proteinDays = week.filter((c) => c.protein >= profile.proteinTarget).length;
  const noise = avgOf(week.map((c) => c.foodNoise));
  const alert = regainAlert(profile, checkIns, date);

  let focus: string;
  if (week.length < 3) focus = 'Build the habit: check in every day this week — it takes 15 seconds.';
  else if (proteinDays < 4) focus = `Protein first: hit ${profile.proteinTarget} g on at least 5 days. Start each meal with the protein.`;
  else if (noise != null && noise >= 3.5) focus = 'Quiet the food noise: plan tomorrow’s meals tonight and keep trigger foods out of sight.';
  else if (alert) focus = 'Tighten the routine: add a 20-minute walk after your biggest meal every day.';
  else focus = 'Hold steady: keep doing what works — you’re in your keep zone.';

  return {
    proteinTarget: profile.proteinTarget,
    strengthSessions: alert ? 3 : 2,
    focus,
  };
}

function avgOf(xs: (number | null)[]): number | null {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/**
 * Simple correlation insight: compares food noise on high- vs low-protein days.
 * Needs at least 3 days in each group.
 */
export function proteinNoiseInsight(profile: Profile, checkIns: CheckIn[]): string | null {
  const withNoise = checkIns.filter((c) => c.foodNoise != null);
  const hi = withNoise.filter((c) => c.protein >= profile.proteinTarget);
  const lo = withNoise.filter((c) => c.protein < profile.proteinTarget);
  if (hi.length < 3 || lo.length < 3) return null;
  const hiAvg = avgOf(hi.map((c) => c.foodNoise))!;
  const loAvg = avgOf(lo.map((c) => c.foodNoise))!;
  const diff = loAvg - hiAvg;
  if (diff < 0.5) return null;
  return `Food noise is ${round1(diff)} points lower on days you hit ${profile.proteinTarget} g protein.`;
}
