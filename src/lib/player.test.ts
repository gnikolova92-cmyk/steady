/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialPlayer, playerReducer, progress, secondsLeft, type PlayerAction, type PlayerState } from './player.ts';
import { buildSteps, type Routine } from './workouts.ts';

const r: Routine = {
  id: 't',
  name: 'Test',
  level: 1,
  description: '',
  rounds: 1,
  rest: 30,
  items: [
    { ex: 'chair_squat', reps: 10 },
    { ex: 'plank', seconds: 20 },
  ],
};
const steps = buildSteps(r); // squat, rest, plank
const run = (s: PlayerState, ...as: PlayerAction[]) => as.reduce((acc, a) => playerReducer(steps, acc, a), s);

test('rep exercise waits for Done, then rest counts down by itself', () => {
  let s = initialPlayer(steps, 0);
  assert.equal(s.i, 0);
  assert.equal(secondsLeft(s), null);
  s = run(s, { type: 'tick', now: 60_000 });
  assert.equal(s.i, 0, 'reps do not auto-advance');
  s = run(s, { type: 'next', now: 60_000 });
  assert.equal(steps[s.i].kind, 'rest');
  assert.equal(secondsLeft(s), 30);
  s = run(s, { type: 'tick', now: 70_500 });
  assert.equal(secondsLeft(s), 20);
  s = run(s, { type: 'tick', now: 90_000 });
  assert.equal(s.i, 2, 'rest ended, on to plank');
  assert.equal(s.autoAdvances, 1, 'rest running out counts as an automatic advance');
});

test('timed exercise waits for Start, pauses and resumes, then finishes', () => {
  let s = run(initialPlayer(steps, 0), { type: 'next', now: 0 }, { type: 'next', now: 0 });
  assert.equal(s.i, 2);
  assert.equal(secondsLeft(s), null);
  s = run(s, { type: 'tick', now: 50_000 });
  assert.equal(s.i, 2, 'not started yet');
  s = run(s, { type: 'start', now: 50_000 }, { type: 'tick', now: 55_000 });
  assert.equal(secondsLeft(s), 15);
  s = run(s, { type: 'pause', now: 55_000 }, { type: 'tick', now: 99_000 });
  assert.equal(secondsLeft(s), 15, 'paused');
  s = run(s, { type: 'resume', now: 100_000 }, { type: 'tick', now: 115_000 });
  assert.equal(s.done, true);
  assert.equal(progress(steps, s), 1);
});

test('back skips the rest and returns to the previous exercise', () => {
  const s = run(initialPlayer(steps, 0), { type: 'next', now: 0 }, { type: 'next', now: 0 }, { type: 'back', now: 0 });
  assert.equal(s.i, 0);
});

test('start is ignored on rep exercises and done state is final', () => {
  const s = run(initialPlayer(steps, 0), { type: 'start', now: 0 });
  assert.equal(s.endsAt, null);
  const done = run(initialPlayer(steps, 0), { type: 'next', now: 0 }, { type: 'next', now: 0 }, { type: 'next', now: 0 });
  assert.equal(done.done, true);
  assert.equal(done.autoAdvances, 0, 'tapping through never counts');
  assert.equal(run(done, { type: 'back', now: 0 }).done, true);
});

test('progress counts finished exercises', () => {
  const s = run(initialPlayer(steps, 0), { type: 'next', now: 0 });
  assert.equal(progress(steps, s), 0.5);
});
