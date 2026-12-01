/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CheckIn } from './types.ts';
import { DEFAULT_REMINDERS, MONDAY, formatTime, planReminders } from './reminders.ts';

const ci = (date: string, mood: number | null = 3): CheckIn => ({ date, weight: null, appetite: null, foodNoise: null, mood, protein: 0 });
const at = (h: number) => new Date(2026, 11, 1, h, 0, 0); // Tue Dec 1 2026, local time
const all = { ...DEFAULT_REMINDERS, daily: true, weeklyPlan: true, streakSaver: true };

test('nothing scheduled by default', () => {
  assert.deepEqual(planReminders(DEFAULT_REMINDERS, [], at(10)), []);
});

test('daily and weekly reminders', () => {
  const r = planReminders(all, [], at(10));
  const daily = r.find((x) => x.id === 'daily');
  const weekly = r.find((x) => x.id === 'weekly');
  assert.ok(daily && daily.kind === 'daily' && daily.hour === 8);
  assert.ok(weekly && weekly.kind === 'weekly' && weekly.weekday === MONDAY);
});

test('streak saver: today skipped once logged, 3 days ahead, never in the past', () => {
  const notLogged = planReminders(all, [], at(10)).filter((x) => x.kind === 'date');
  assert.deepEqual(notLogged.map((x) => x.id), ['streak-2026-12-01', 'streak-2026-12-02', 'streak-2026-12-03']);

  const logged = planReminders(all, [ci('2026-12-01')], at(10)).filter((x) => x.kind === 'date');
  assert.deepEqual(logged.map((x) => x.id), ['streak-2026-12-02', 'streak-2026-12-03']);

  const late = planReminders(all, [], at(21)).filter((x) => x.kind === 'date');
  assert.equal(late[0].id, 'streak-2026-12-02');
});

test('empty check-in does not count as logged', () => {
  const r = planReminders(all, [ci('2026-12-01', null)], at(10)).filter((x) => x.kind === 'date');
  assert.equal(r[0].id, 'streak-2026-12-01');
});

test('streak copy reflects the real streak', () => {
  const history = [ci('2026-11-28'), ci('2026-11-29'), ci('2026-11-30')];
  const r = planReminders(all, history, at(10)).filter((x) => x.kind === 'date');
  assert.equal(r[0].title, 'Keep your 3-day streak');
  assert.equal(r[1].title, 'Quick check-in?');
});

test('no streak saver when the daily reminder is already in the evening', () => {
  const r = planReminders({ ...all, hour: 19 }, [], at(10));
  assert.equal(r.filter((x) => x.kind === 'date').length, 0);
});

test('formatTime', () => {
  assert.equal(formatTime(8, 0), '8:00 am');
  assert.equal(formatTime(12, 30), '12:30 pm');
  assert.equal(formatTime(0, 5), '12:05 am');
  assert.equal(formatTime(19, 0), '7:00 pm');
});
