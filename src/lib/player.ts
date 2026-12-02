/**
 * Guided-workout state machine. Pure reducer: the screen dispatches actions
 * with the current time and renders the result.
 *
 * - Rep exercises wait for the user to tap Done.
 * - Timed exercises (plank) wait for Start, then count down and advance.
 * - Rests start counting down immediately and advance on their own.
 */
import type { Step } from './workouts.ts';

export interface PlayerState {
  i: number;
  /** When the running countdown ends (ms); null when nothing is counting down */
  endsAt: number | null;
  /** Remaining ms of a paused countdown */
  pausedLeft: number | null;
  now: number;
  done: boolean;
  /** Counts countdowns that ran out by themselves (rest or hold) — the screen plays a cue on each. */
  autoAdvances: number;
}

export type PlayerAction =
  | { type: 'next'; now: number }
  | { type: 'back'; now: number }
  | { type: 'start'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number };

export function initialPlayer(steps: Step[], now: number): PlayerState {
  return enter(steps, 0, now, 0);
}

function enter(steps: Step[], i: number, now: number, autoAdvances: number): PlayerState {
  if (i >= steps.length) return { i: steps.length, endsAt: null, pausedLeft: null, now, done: true, autoAdvances };
  const step = steps[i];
  return { i, endsAt: step.kind === 'rest' ? now + step.seconds * 1000 : null, pausedLeft: null, now, done: false, autoAdvances };
}

export function playerReducer(steps: Step[], s: PlayerState, a: PlayerAction): PlayerState {
  if (s.done) return s;
  const step = steps[s.i];
  switch (a.type) {
    case 'next':
      return enter(steps, s.i + 1, a.now, s.autoAdvances);
    case 'back': {
      // Back goes to the previous exercise, skipping the rest in between.
      let j = s.i - 1;
      while (j > 0 && steps[j].kind !== 'exercise') j--;
      return enter(steps, Math.max(0, j), a.now, s.autoAdvances);
    }
    case 'start':
      if (step.kind === 'exercise' && step.item.seconds && s.endsAt == null && s.pausedLeft == null) {
        return { ...s, endsAt: a.now + step.item.seconds * 1000, now: a.now };
      }
      return s;
    case 'tick':
      if (s.endsAt != null && a.now >= s.endsAt) return enter(steps, s.i + 1, a.now, s.autoAdvances + 1);
      return { ...s, now: a.now };
    case 'pause':
      return s.endsAt == null ? s : { ...s, endsAt: null, pausedLeft: Math.max(0, s.endsAt - a.now), now: a.now };
    case 'resume':
      return s.pausedLeft == null ? s : { ...s, endsAt: a.now + s.pausedLeft, pausedLeft: null, now: a.now };
  }
}

/** Whole seconds left on the countdown, or null when there is none. */
export function secondsLeft(s: PlayerState): number | null {
  if (s.endsAt != null) return Math.max(0, Math.ceil((s.endsAt - s.now) / 1000));
  if (s.pausedLeft != null) return Math.ceil(s.pausedLeft / 1000);
  return null;
}

/** 0–1 progress through the workout, counting exercises done. */
export function progress(steps: Step[], s: PlayerState): number {
  const total = steps.filter((x) => x.kind === 'exercise').length;
  const done = steps.slice(0, s.i).filter((x) => x.kind === 'exercise').length;
  return total ? done / total : 1;
}
