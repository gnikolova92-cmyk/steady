/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Profile } from './types.ts';
import { DEFAULT_REMINDERS } from './reminders.ts';
import {
  backupFileName,
  convertUnits,
  convertWeight,
  latestWeight,
  makeBackup,
  parseBackup,
  parseDateInput,
  parseProteinInput,
  parseWeightInput,
  type AppData,
} from './backup.ts';

const profile: Profile = {
  status: 'stopped',
  medication: 'semaglutide',
  lastDoseDate: '2026-10-01',
  startWeight: 100,
  currentWeight: 80,
  goalWeight: 78,
  unit: 'kg',
  fear: 'regain',
  proteinTarget: 95,
  createdAt: '2026-09-01',
};
const data: AppData = {
  profile,
  checkIns: {
    '2026-11-30': { date: '2026-11-30', weight: 80.2, appetite: 3, foodNoise: 2, mood: 4, protein: 90 },
    '2026-12-01': { date: '2026-12-01', weight: null, appetite: null, foodNoise: null, mood: 3, protein: 40 },
  },
  taper: [{ id: 't1', date: '2026-09-20', dose: '1 mg', note: 'ok' }],
  reminders: { ...DEFAULT_REMINDERS, daily: true, hour: 7 },
  workoutLog: [{ id: 'w1', date: '2026-11-30', routineId: 'starter' }],
};
const NOW = new Date(2026, 11, 1, 10, 0);

test('backup round-trips', () => {
  const r = parseBackup(makeBackup(data, NOW));
  assert.ok(r.ok);
  assert.deepEqual(r.data, data);
  assert.equal(r.summary.days, 2);
  assert.equal(r.summary.workouts, 1);
  assert.equal(r.summary.taperSteps, 1);
  assert.equal(r.summary.skipped, 0);
});

test('backup leaves out weights that came from Apple Health', () => {
  const shown: AppData = {
    ...data,
    checkIns: {
      ...data.checkIns,
      '2026-11-28': { date: '2026-11-28', weight: 80.4, appetite: null, foodNoise: null, mood: null, protein: 0, weightFromHealth: true },
      '2026-11-29': { date: '2026-11-29', weight: 80.1, appetite: 3, foodNoise: null, mood: null, protein: 50, weightFromHealth: true },
    },
  };
  const text = makeBackup(shown, NOW);
  assert.ok(!text.includes('weightFromHealth'));
  const r = parseBackup(text);
  assert.ok(r.ok);
  assert.equal(r.data.checkIns['2026-11-28'], undefined, 'Health-only day dropped');
  assert.equal(r.data.checkIns['2026-11-29'].weight, null, 'own ratings kept, Health weight removed');
  assert.equal(r.data.checkIns['2026-11-29'].protein, 50);
});

test('backup never carries the subscription', () => {
  const text = makeBackup({ ...data, premium: true } as AppData, NOW);
  assert.ok(!text.includes('premium'));
});

test('rejects non-backups, newer versions and broken profiles', () => {
  assert.equal(parseBackup('not json').ok, false);
  assert.equal(parseBackup('{"hello":1}').ok, false);
  const newer = JSON.parse(makeBackup(data, NOW));
  newer.version = 99;
  const r = parseBackup(JSON.stringify(newer));
  assert.ok(!r.ok && /newer version/.test(r.error));
  const broken = JSON.parse(makeBackup(data, NOW));
  broken.data.profile.goalWeight = 'eighty';
  assert.equal(parseBackup(JSON.stringify(broken)).ok, false);
});

test('skips malformed entries but keeps the rest', () => {
  const b = JSON.parse(makeBackup(data, NOW));
  b.data.checkIns['2026-11-29'] = { date: '2026-11-29', weight: 9999, protein: 0 };
  b.data.checkIns['bad'] = { date: 'bad', weight: null, protein: 0 };
  b.data.workoutLog.push({ id: 'x' });
  b.data.reminders = 'nope';
  const r = parseBackup(JSON.stringify(b));
  assert.ok(r.ok);
  assert.equal(r.summary.days, 2);
  assert.equal(r.summary.skipped, 3);
  assert.deepEqual(r.data.reminders, DEFAULT_REMINDERS);
});

test('file name uses the local date', () => {
  assert.equal(backupFileName(NOW), 'steady-backup-2026-12-01.json');
});

test('unit conversion converts every weight and back', () => {
  assert.equal(convertWeight(80, 'kg', 'lb'), 176.4);
  assert.equal(convertWeight(176.4, 'lb', 'kg'), 80);
  const lb = convertUnits(profile, data.checkIns, 'lb');
  assert.equal(lb.profile.unit, 'lb');
  assert.equal(lb.profile.goalWeight, 172);
  assert.equal(lb.checkIns['2026-11-30'].weight, 176.8);
  assert.equal(lb.checkIns['2026-12-01'].weight, null);
  assert.equal(lb.profile.proteinTarget, 95);
  const same = convertUnits(profile, data.checkIns, 'kg');
  assert.equal(same.profile, profile);
});

test('latest weight ignores days without weight', () => {
  assert.equal(latestWeight(data.checkIns), 80.2);
  assert.equal(latestWeight({}), null);
});

test('input parsing', () => {
  assert.equal(parseWeightInput(' 79,5 '), 79.5);
  assert.equal(parseWeightInput('79.55'), 79.6);
  assert.equal(parseWeightInput('5'), null);
  assert.equal(parseWeightInput('abc'), null);
  assert.equal(parseWeightInput(''), null);
  assert.equal(parseProteinInput('120'), 120);
  assert.equal(parseProteinInput('-5'), null);
  assert.equal(parseDateInput('2026-11-30', '2026-12-01'), '2026-11-30');
  assert.equal(parseDateInput('2026-12-02', '2026-12-01'), null, 'future');
  assert.equal(parseDateInput('2026-02-30', '2026-12-01'), null, 'not a real date');
  assert.equal(parseDateInput('30/11/2026', '2026-12-01'), null);
});

test('backups keep several worries and reject unknown ones', () => {
  const r = parseBackup(makeBackup({ ...data, profile: { ...profile, fears: ['regain', 'muscle'] } }, NOW));
  assert.ok(r.ok);
  assert.deepEqual(r.data.profile?.fears, ['regain', 'muscle']);
  const bad = JSON.parse(makeBackup(data, NOW));
  bad.data.profile.fears = ['regain', 'boredom'];
  assert.equal(parseBackup(JSON.stringify(bad)).ok, false);
});
