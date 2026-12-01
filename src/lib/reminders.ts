/**
 * Which local notifications should be scheduled right now. Pure: the app
 * re-runs this whenever settings or check-ins change and replaces all
 * scheduled notifications with the result.
 */
import type { CheckIn } from './types.ts';
import { addDays, toISODate } from './dates.ts';
import { checkInStreak, isLogged } from './insights.ts';

export interface ReminderSettings {
  /** Daily check-in reminder */
  daily: boolean;
  hour: number;
  minute: number;
  /** Monday-morning "your plan for the week" */
  weeklyPlan: boolean;
  /** 8 pm nudge on days with no check-in yet */
  streakSaver: boolean;
  /** Whether the app has already offered reminders (shows the opt-in card once) */
  asked: boolean;
}

export const DEFAULT_REMINDERS: ReminderSettings = {
  daily: false,
  hour: 8,
  minute: 0,
  weeklyPlan: false,
  streakSaver: false,
  asked: false,
};

export const STREAK_SAVER_HOUR = 20;
/** Streak savers are scheduled this many days ahead, so a user who stops opening the app is not nagged forever. */
export const STREAK_SAVER_DAYS = 3;
/** Monday in expo-notifications' weekday numbering (1 = Sunday). */
export const MONDAY = 2;

export type ReminderSpec =
  | { id: string; title: string; body: string; kind: 'daily'; hour: number; minute: number }
  | { id: string; title: string; body: string; kind: 'weekly'; weekday: number; hour: number; minute: number }
  | { id: string; title: string; body: string; kind: 'date'; date: Date };

export function planReminders(settings: ReminderSettings, checkIns: CheckIn[], now: Date): ReminderSpec[] {
  const out: ReminderSpec[] = [];
  const today = toISODate(now);

  if (settings.daily) {
    out.push({
      id: 'daily',
      kind: 'daily',
      hour: settings.hour,
      minute: settings.minute,
      title: 'Your 15-second check-in',
      body: 'Weight, appetite, food noise — tap to log today.',
    });
  }

  if (settings.weeklyPlan) {
    out.push({
      id: 'weekly',
      kind: 'weekly',
      weekday: MONDAY,
      hour: 9,
      minute: 0,
      title: 'Your Keep Plan for this week',
      body: 'New protein target, strength sessions and one focus. Takes a minute to read.',
    });
  }

  // An evening daily reminder already does the streak saver's job.
  const dailyIsEvening = settings.daily && settings.hour >= STREAK_SAVER_HOUR - 1;
  if (settings.streakSaver && !dailyIsEvening) {
    const loggedToday = checkIns.some((c) => c.date === today && isLogged(c));
    const streak = checkInStreak(checkIns, today);
    for (let d = 0; d < STREAK_SAVER_DAYS; d++) {
      if (d === 0 && loggedToday) continue;
      const date = new Date(now);
      date.setDate(date.getDate() + d);
      date.setHours(STREAK_SAVER_HOUR, 0, 0, 0);
      if (date <= now) continue;
      // Tomorrow's streak only survives if today gets logged; keep the copy honest.
      const keep = d === 0 ? streak : loggedToday && d === 1 ? streak + 1 : 0;
      out.push({
        id: `streak-${addDays(today, d)}`,
        kind: 'date',
        date,
        title: keep >= 2 ? `Keep your ${keep}-day streak` : 'Quick check-in?',
        body: keep >= 2 ? 'You haven’t checked in today — it takes 15 seconds.' : 'A daily check-in is how Steady spots trends early.',
      });
    }
  }

  return out;
}

export function formatTime(hour: number, minute: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'am' : 'pm'}`;
}
