/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CheckIn } from './types.ts';
import {
  DEFAULT_HEALTH_SYNC,
  EMPTY_HEALTH_CACHE,
  mergeSyncIntoCache,
  parseHealthCache,
  withHealthWeights,
  healthAverages,
  mergeHealthDays,
  shouldAutoSync,
  sleepAppetiteInsight,
  sleepByNight,
  syncWindowStart,
  weightsByDay,
} from './health.ts';

const at = (d: string, h: number, m = 0) => {
  const [y, mo, da] = d.split('-').map(Number);
  return new Date(y, mo - 1, da, h, m).getTime();
};
const ci = (date: string, p: Partial<CheckIn> = {}): CheckIn => ({ date, weight: null, appetite: null, foodNoise: null, mood: null, protein: 0, ...p });

test('earliest weigh-in of the day wins; nonsense values ignored', () => {
  const m = weightsByDay([
    { time: at('2026-11-30', 19), kg: 81 },
    { time: at('2026-11-30', 7), kg: 80 },
    { time: at('2026-11-29', 8), kg: 5 },
  ]);
  assert.deepEqual([...m], [['2026-11-30', 80]]);
});

test('Health weights show only on days without a typed weight, converted and marked', () => {
  const checkIns = { '2026-11-30': ci('2026-11-30', { weight: 79.9 }), '2026-11-29': ci('2026-11-29', { mood: 3 }) };
  const kg = { '2026-11-28': 80.04, '2026-11-29': 80, '2026-11-30': 79.5, '2026-12-02': 79 };
  const m = withHealthWeights(checkIns, kg, 'kg', '2026-12-01');
  assert.equal(m['2026-11-30'].weight, 79.9, 'typed weight wins');
  assert.equal(m['2026-11-30'].weightFromHealth, undefined);
  assert.deepEqual(m['2026-11-29'], { ...ci('2026-11-29', { mood: 3 }), weight: 80, weightFromHealth: true });
  assert.equal(m['2026-11-28'].weight, 80, 'new day created from Health');
  assert.equal(m['2026-12-02'], undefined, 'future ignored');
  assert.equal(withHealthWeights({}, kg, 'lb', '2026-12-01')['2026-11-29'].weight, 176.4);
  assert.equal(checkIns['2026-11-29'].weight, null, 'input not mutated');
});

test('sync results fold into the cache; unreadable cache counts as empty', () => {
  const c1 = mergeSyncIntoCache(EMPTY_HEALTH_CACHE, { weights: [{ time: at('2026-11-30', 7), kg: 80 }], steps: [{ date: '2026-11-30', steps: 5000 }], sleep: [] }, 'T1');
  const c2 = mergeSyncIntoCache(c1, { weights: [{ time: at('2026-12-01', 7), kg: 79.8 }], steps: [{ date: '2026-11-30', steps: 6000 }], sleep: [] }, 'T2');
  assert.deepEqual(c2, { version: 1, weightsKg: { '2026-11-30': 80, '2026-12-01': 79.8 }, days: { '2026-11-30': { steps: 6000 } }, lastSync: 'T2' });
  assert.deepEqual(parseHealthCache(JSON.stringify(c2)), c2);
  assert.deepEqual(parseHealthCache('garbage'), EMPTY_HEALTH_CACHE);
  assert.deepEqual(parseHealthCache(null), EMPTY_HEALTH_CACHE);
  assert.deepEqual(parseHealthCache(JSON.stringify({ ...c2, weightsKg: { bad: 1, '2026-11-30': 'x' } })).weightsKg, {});
});

test('sleep: only asleep stages, overlaps merged, assigned to the wake-up date', () => {
  const night = '2026-12-01';
  const m = sleepByNight([
    { start: at('2026-11-30', 23), end: at(night, 3), value: 3 }, // core 4h
    { start: at(night, 2), end: at(night, 6, 30), value: 1 }, // overlaps from another source → +3.5h
    { start: at(night, 3), end: at(night, 3, 20), value: 2 }, // awake: ignored
    { start: at('2026-11-30', 22, 30), end: at(night, 7), value: 0 }, // in bed: ignored
  ]);
  assert.deepEqual([...m], [[night, 7.5]]);
});

test('merging steps and sleep into health days', () => {
  const h = mergeHealthDays({ '2026-11-29': { steps: 100 } }, [{ date: '2026-11-30', steps: 8123.6 }, { date: '2026-11-29', steps: 0 }], new Map([['2026-11-30', 7.2]]));
  assert.deepEqual(h, { '2026-11-29': { steps: 100 }, '2026-11-30': { steps: 8124, sleepHours: 7.2 } });
});

test('averages over a range', () => {
  const h = { '2026-11-29': { steps: 6000, sleepHours: 6 }, '2026-11-30': { steps: 8000 }, '2026-10-01': { steps: 1 } };
  assert.deepEqual(healthAverages(h, '2026-11-25', '2026-12-01'), { steps: 7000, sleepHours: 6 });
  assert.deepEqual(healthAverages({}, '2026-11-25', '2026-12-01'), { steps: null, sleepHours: null });
});

test('sleep/appetite insight needs enough nights and a real difference', () => {
  const days = ['01', '02', '03', '04', '05', '06'].map((d) => `2026-11-${d}`);
  const checkIns = days.map((d, i) => ci(d, { appetite: i < 3 ? 4 : 2 }));
  const health = Object.fromEntries(days.map((d, i) => [d, { sleepHours: i < 3 ? 5.5 : 7.5 }]));
  assert.equal(sleepAppetiteInsight(checkIns, health), 'Your appetite is 2 points higher after nights under 6 hours of sleep.');
  assert.equal(sleepAppetiteInsight(checkIns.slice(1), health), null);
});

test('sync window and throttling', () => {
  assert.equal(syncWindowStart('2026-12-01', true), '2026-09-03');
  assert.equal(syncWindowStart('2026-12-01', false), '2026-11-18');
  const now = new Date('2026-12-01T10:00:00Z');
  assert.equal(shouldAutoSync(DEFAULT_HEALTH_SYNC, now), false);
  assert.equal(shouldAutoSync({ enabled: true, lastSync: null }, now), true);
  assert.equal(shouldAutoSync({ enabled: true, lastSync: '2026-12-01T09:30:00Z' }, now), false);
  assert.equal(shouldAutoSync({ enabled: true, lastSync: '2026-12-01T08:59:00Z' }, now), true);
});
