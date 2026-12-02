/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CheckIn, Profile } from './types.ts';
import { addDays } from './dates.ts';
import {
  checkInStreak,
  daysOffGlp,
  keepZone,
  proteinNoiseInsight,
  regainAlert,
  sevenDayAverage,
  suggestedProtein,
  weeklyPlan,
} from './insights.ts';

const TODAY = '2026-12-01';

const profile: Profile = {
  status: 'stopped',
  medication: 'semaglutide',
  lastDoseDate: '2026-10-02',
  startWeight: 100,
  currentWeight: 80,
  goalWeight: 80,
  unit: 'kg',
  fear: 'regain',
  proteinTarget: 100,
  createdAt: '2026-10-01',
};

function ci(daysAgo: number, p: Partial<CheckIn> = {}): CheckIn {
  return { date: addDays(TODAY, -daysAgo), weight: null, appetite: null, foodNoise: null, mood: null, protein: 0, ...p };
}

test('keep zone is ±2.5% of goal', () => {
  assert.deepEqual(keepZone(80), { low: 78, high: 82 });
  assert.deepEqual(keepZone(78), { low: 76.1, high: 80 });
});

test('seven-day average ignores older and empty entries', () => {
  const data = [ci(0, { weight: 80 }), ci(3, { weight: 82 }), ci(6, { weight: 81 }), ci(7, { weight: 200 }), ci(1)];
  assert.equal(sevenDayAverage(data, TODAY), 81);
  assert.equal(sevenDayAverage([], TODAY), null);
});

test('no alert inside keep zone', () => {
  const data = [0, 1, 2, 3].map((d) => ci(d, { weight: 81, appetite: 2 }));
  assert.equal(regainAlert(profile, data, TODAY), null);
});

test('weight-trend alert at ≥1% above keep zone', () => {
  // keep-zone high = 82; 1% above = 82.82
  const data = [0, 1, 2].map((d) => ci(d, { weight: 83 }));
  const a = regainAlert(profile, data, TODAY);
  assert.ok(a);
  assert.deepEqual(a?.reasons, ['weight_trend']);
});

test('appetite alert needs 3 consecutive days ending today', () => {
  const three = [0, 1, 2].map((d) => ci(d, { appetite: 4 }));
  assert.deepEqual(regainAlert(profile, three, TODAY)?.reasons, ['appetite_streak']);
  assert.equal(regainAlert(profile, three, TODAY)?.message, 'Your appetite has been high 3 days in a row. Small moves now keep it easy.');
  const gap = [ci(0, { appetite: 5 }), ci(1, { appetite: 5 }), ci(3, { appetite: 5 })];
  assert.equal(regainAlert(profile, gap, TODAY), null);
});

test('streak counts back from today, or yesterday if today is unlogged', () => {
  assert.equal(checkInStreak([ci(0, { mood: 3 }), ci(1, { mood: 3 }), ci(3, { mood: 3 })], TODAY), 2);
  assert.equal(checkInStreak([ci(1, { mood: 3 }), ci(2, { protein: 20 })], TODAY), 2);
  assert.equal(checkInStreak([ci(0)], TODAY), 0, 'empty check-in does not count');
});

test('days off GLP-1 only when stopped', () => {
  assert.equal(daysOffGlp(profile, TODAY), 60);
  assert.equal(daysOffGlp({ ...profile, status: 'tapering' }, TODAY), null);
});

test('suggested protein is clamped and unit-aware', () => {
  assert.equal(suggestedProtein(80, 'kg'), 95);
  assert.equal(suggestedProtein(176, 'lb'), 95);
  assert.equal(suggestedProtein(30, 'kg'), 60);
});

test('weekly plan picks protein focus when protein is low', () => {
  const data = [0, 1, 2, 3].map((d) => ci(d, { weight: 80, protein: 50 }));
  assert.match(weeklyPlan(profile, data, TODAY).focus, /Protein first/);
  assert.match(weeklyPlan(profile, [], TODAY).focus, /Build the habit/);
});

test('protein/food-noise insight', () => {
  const data = [
    ...[0, 1, 2].map((d) => ci(d, { protein: 120, foodNoise: 2 })),
    ...[3, 4, 5].map((d) => ci(d, { protein: 40, foodNoise: 4 })),
  ];
  assert.match(proteinNoiseInsight(profile, data) ?? '', /2 points lower/);
  assert.equal(proteinNoiseInsight(profile, data.slice(0, 4)), null);
});
