/**
 * Weekly recap: a calm summary of the last full week (Mon–Sun), plus lines
 * safe to share publicly (no weights unless the user opts in).
 */
import { addDays, daysBetween, parseISODate } from './dates.ts';
import { isLogged, keepZone, round1 } from './insights.ts';
import type { CheckIn, Profile } from './types.ts';
import { weekStart, type WorkoutLogEntry } from './workouts.ts';

export type RecapTone = 'steady' | 'down' | 'up-in-zone' | 'drift' | 'below' | 'no-weight';

export interface WeeklyRecap {
  weekStart: string;
  weekEnd: string;
  /** "Week 6 off GLP-1"; null when the user hasn't stopped */
  weekOff: number | null;
  title: string;
  headline: string;
  tone: RecapTone;
  checkInDays: number;
  weighIns: number;
  inZoneDays: number;
  avgWeight: number | null;
  /** Change in weekly average vs the week before, in the user's unit */
  change: number | null;
  proteinDaysHit: number;
  strengthSessions: number;
  /** Lines for the share card that never reveal a weight */
  highlights: string[];
}

/** The last completed Monday–Sunday week before `today`. */
export function lastFullWeek(today: string): { start: string; end: string } {
  const start = addDays(weekStart(today), -7);
  return { start, end: addDays(start, 6) };
}

const avg = (xs: number[]) => (xs.length ? round1(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

export function weeklyRecap(profile: Profile, checkIns: CheckIn[], workoutLog: WorkoutLogEntry[], today: string): WeeklyRecap | null {
  const { start, end } = lastFullWeek(today);
  const week = checkIns.filter((c) => c.date >= start && c.date <= end && isLogged(c));
  if (week.length === 0) return null;

  const weights = week.map((c) => c.weight).filter((w): w is number => w != null);
  const prevStart = addDays(start, -7);
  const prevWeights = checkIns.filter((c) => c.date >= prevStart && c.date < start && c.weight != null).map((c) => c.weight as number);
  const avgWeight = avg(weights);
  const prevAvg = avg(prevWeights);
  const change = avgWeight != null && prevAvg != null ? round1(avgWeight - prevAvg) : null;

  const zone = keepZone(profile.goalWeight);
  const inZoneDays = weights.filter((w) => w >= zone.low && w <= zone.high).length;
  const proteinDaysHit = week.filter((c) => c.protein >= profile.proteinTarget).length;
  const strengthSessions = workoutLog.filter((w) => w.date >= start && w.date <= end).length;

  const weekOff =
    profile.status === 'stopped' && profile.lastDoseDate && profile.lastDoseDate <= end
      ? Math.max(1, Math.ceil((daysBetween(profile.lastDoseDate, end) + 1) / 7))
      : null;

  // The threshold scales with units: 0.5 kg ≈ 1 lb.
  const small = profile.unit === 'lb' ? 1 : 0.5;
  let tone: RecapTone;
  let headline: string;
  if (avgWeight == null) {
    tone = 'no-weight';
    headline = 'You showed up';
  } else if (avgWeight > zone.high) {
    tone = 'drift';
    headline = 'A small drift — easy to catch';
  } else if (avgWeight < zone.low) {
    tone = 'below';
    headline = 'Below your keep zone';
  } else if (change != null && change <= -small) {
    tone = 'down';
    headline = 'Steady, and a little lighter';
  } else if (change != null && change >= small) {
    tone = 'up-in-zone';
    headline = 'Still in your keep zone';
  } else {
    tone = 'steady';
    headline = 'Held steady';
  }

  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const highlights = [
    `${week.length}/7 days checked in`,
    `${plural(proteinDaysHit, 'day', 'days')} at ${profile.proteinTarget} g protein`,
    plural(strengthSessions, 'strength session', 'strength sessions'),
  ];
  if (weights.length) highlights.push(`${inZoneDays}/${weights.length} weigh-ins in my keep zone`);

  const fmt = (d: string) => parseISODate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return {
    weekStart: start,
    weekEnd: end,
    weekOff,
    title: weekOff ? `Week ${weekOff} off GLP-1` : `Week of ${fmt(start)}`,
    headline,
    tone,
    checkInDays: week.length,
    weighIns: weights.length,
    inZoneDays,
    avgWeight,
    change,
    proteinDaysHit,
    strengthSessions,
    highlights,
  };
}

/** "−0.4 kg vs last week" / "+1 lb vs last week" / "Same as last week". */
export function changeText(change: number | null, unit: string): string | null {
  if (change == null) return null;
  if (change === 0) return 'Same as last week';
  return `${change > 0 ? '+' : '−'}${Math.abs(change)} ${unit} vs last week`;
}

/** The Today card shows Monday to Wednesday, until dismissed. */
export function showRecapOnToday(today: string, recap: WeeklyRecap | null, dismissedWeek: string | null): boolean {
  if (!recap || dismissedWeek === recap.weekStart) return false;
  return daysBetween(weekStart(today), today) <= 2;
}
