/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CheckIn, Profile } from './types.ts';
import { addDays } from './dates.ts';
import { changeText, lastFullWeek, showRecapOnToday, weeklyRecap } from './recap.ts';

const TODAY = '2026-12-02'; // Wednesday → last full week Mon Nov 23 – Sun Nov 29
const profile: Profile = {
  status: 'stopped',
  medication: 'semaglutide',
  lastDoseDate: '2026-10-19',
  startWeight: 98,
  currentWeight: 78,
  goalWeight: 78,
  unit: 'kg',
  fear: 'regain',
  proteinTarget: 95,
  createdAt: '2026-10-01',
};
const ci = (date: string, p: Partial<CheckIn> = {}): CheckIn => ({ date, weight: null, appetite: null, foodNoise: null, mood: 3, protein: 0, ...p });
const week = (start: string, w: number, n = 7, protein = 100) => Array.from({ length: n }, (_, i) => ci(addDays(start, i), { weight: w, protein }));

test('last full week is the previous Monday–Sunday', () => {
  assert.deepEqual(lastFullWeek(TODAY), { start: '2026-11-23', end: '2026-11-29' });
  assert.deepEqual(lastFullWeek('2026-11-30'), { start: '2026-11-23', end: '2026-11-29' }, 'on Monday');
});

test('held steady, with share-safe highlights', () => {
  const data = [...week('2026-11-16', 78.1), ...week('2026-11-23', 78.2, 6, 100)];
  const r = weeklyRecap(profile, data, [{ id: 'a', date: '2026-11-24', routineId: 'starter' }, { id: 'b', date: '2026-11-30', routineId: 'starter' }], TODAY)!;
  assert.equal(r.title, 'Week 6 off GLP-1');
  assert.equal(r.headline, 'Held steady');
  assert.equal(r.checkInDays, 6);
  assert.equal(r.strengthSessions, 1, 'only sessions inside the week');
  assert.deepEqual(r.highlights, ['6/7 days checked in', '6 days at 95 g protein', '1 strength session', '6/6 weigh-ins in my keep zone']);
  assert.ok(r.highlights.every((h) => !/kg|78/.test(h)), 'no weights in highlights');
});

test('tones', () => {
  const down = weeklyRecap(profile, [...week('2026-11-16', 79), ...week('2026-11-23', 78.2)], [], TODAY)!;
  assert.equal(down.tone, 'down');
  assert.equal(down.change, -0.8);
  assert.equal(weeklyRecap(profile, [...week('2026-11-16', 77), ...week('2026-11-23', 78)], [], TODAY)!.tone, 'up-in-zone');
  assert.equal(weeklyRecap(profile, week('2026-11-23', 81), [], TODAY)!.tone, 'drift');
  assert.equal(weeklyRecap(profile, week('2026-11-23', 75), [], TODAY)!.tone, 'below');
  const noW = weeklyRecap(profile, [ci('2026-11-25', { protein: 100 })], [], TODAY)!;
  assert.equal(noW.headline, 'You showed up');
  assert.equal(noW.highlights.length, 3);
});

test('no recap without check-ins; title when still on medication', () => {
  assert.equal(weeklyRecap(profile, [], [], TODAY), null);
  assert.equal(weeklyRecap({ ...profile, status: 'tapering' }, week('2026-11-23', 78), [], TODAY)!.title, 'Week of Nov 23');
});

test('change text and when to show on Today', () => {
  assert.equal(changeText(-0.4, 'kg'), '−0.4 kg vs last week');
  assert.equal(changeText(1, 'lb'), '+1 lb vs last week');
  assert.equal(changeText(0, 'kg'), 'Same as last week');
  assert.equal(changeText(null, 'kg'), null);
  const r = weeklyRecap(profile, week('2026-11-23', 78), [], TODAY)!;
  assert.equal(showRecapOnToday(TODAY, r, null), true, 'Wednesday');
  assert.equal(showRecapOnToday('2026-12-03', r, null), false, 'Thursday');
  assert.equal(showRecapOnToday(TODAY, r, '2026-11-23'), false, 'dismissed');
});
