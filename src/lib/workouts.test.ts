/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXERCISES,
  ROUTINES,
  buildSteps,
  exercise,
  itemLabel,
  nextRoutine,
  routineMinutes,
  sessionsThisWeek,
  weekDays,
  weekStart,
  type Pose,
} from './workouts.ts';

test('every routine uses known exercises and lasts 8–22 minutes', () => {
  for (const r of ROUTINES) {
    for (const it of r.items) assert.ok(exercise(it.ex), `${r.id} -> ${it.ex}`);
    const m = routineMinutes(r);
    assert.ok(m >= 8 && m <= 22, `${r.id}: ${m} min`);
  }
});

test('ids are unique and every exercise is used somewhere', () => {
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length);
  assert.equal(new Set(ROUTINES.map((r) => r.id)).size, ROUTINES.length);
  const used = new Set(ROUTINES.flatMap((r) => r.items.map((i) => i.ex)));
  for (const e of EXERCISES) assert.ok(used.has(e.id), `${e.id} unused`);
});

test('timed exercises use seconds, counted ones use reps', () => {
  for (const r of ROUTINES)
    for (const it of r.items) {
      const timed = !!exercise(it.ex).timed;
      assert.equal(timed, it.seconds != null, `${r.id}/${it.ex}`);
      assert.equal(!timed, it.reps != null, `${r.id}/${it.ex}`);
    }
});

test('poses stay inside the 100×100 box', () => {
  const keys: (keyof Pose)[] = ['head', 'neck', 'hip', 'elbowA', 'handA', 'elbowB', 'handB', 'kneeA', 'footA', 'kneeB', 'footB'];
  for (const e of EXERCISES)
    for (const p of e.poses)
      for (const k of keys) {
        const [x, y] = p[k];
        assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${e.id}.${k} = ${x},${y}`);
      }
});

test('free version has two routines', () => {
  assert.deepEqual(ROUTINES.filter((r) => r.free).map((r) => r.id), ['starter', 'busy_day']);
});

test('buildSteps: rounds × items exercises, rests between, none at the end', () => {
  const r = ROUTINES.find((x) => x.id === 'busy_day')!;
  const steps = buildSteps(r);
  assert.equal(steps.filter((s) => s.kind === 'exercise').length, 9);
  assert.equal(steps.filter((s) => s.kind === 'rest').length, 8);
  assert.equal(steps[steps.length - 1].kind, 'exercise');
  const restIntoRound2 = steps[5];
  assert.ok(restIntoRound2.kind === 'rest' && restIntoRound2.round === 2 && restIntoRound2.next.ex === 'chair_squat');
});

test('labels', () => {
  assert.equal(itemLabel({ ex: 'reverse_lunge', reps: 8 }), '8 each side');
  assert.equal(itemLabel({ ex: 'chair_squat', reps: 10 }), '10 reps');
  assert.equal(itemLabel({ ex: 'plank', seconds: 25 }), '25 sec');
});

test('week starts on Monday', () => {
  assert.equal(weekStart('2026-12-01'), '2026-11-30'); // Tuesday -> Monday
  assert.equal(weekStart('2026-11-30'), '2026-11-30');
  assert.equal(weekStart('2026-12-06'), '2026-11-30'); // Sunday -> previous Monday
  assert.deepEqual(weekDays('2026-12-01').slice(0, 2), ['2026-11-30', '2026-12-01']);
});

test('sessions this week ignore last week', () => {
  const log = [
    { id: '1', date: '2026-11-29', routineId: 'starter' },
    { id: '2', date: '2026-11-30', routineId: 'starter' },
    { id: '3', date: '2026-12-01', routineId: 'busy_day' },
  ];
  assert.equal(sessionsThisWeek(log, '2026-12-01').length, 2);
});

test('nextRoutine rotates by least recently done, respects plan and level', () => {
  assert.equal(nextRoutine([], 1, false).id, 'starter');
  assert.equal(nextRoutine([{ id: '1', date: '2026-11-30', routineId: 'starter' }], 1, false).id, 'busy_day');
  // Free users at a higher level still get free routines.
  assert.ok(nextRoutine([], 3, false).free);
  assert.equal(nextRoutine([], 2, true).level, 2);
  assert.equal(nextRoutine([], 3, true).id, 'full_strong');
});
