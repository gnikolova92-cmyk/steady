/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CheckIn, Profile } from './types.ts';
import { addDays } from './dates.ts';
import { averages, buildReport, delta } from './report.ts';
import { reportHtml } from './reportHtml.ts';

const TODAY = '2026-12-01';
const profile: Profile = {
  status: 'stopped',
  medication: 'tirzepatide',
  lastDoseDate: '2026-11-01',
  startWeight: 100,
  currentWeight: 80,
  goalWeight: 80,
  unit: 'kg',
  fear: 'regain',
  proteinTarget: 100,
  createdAt: '2026-09-01',
};
const ci = (daysAgo: number, p: Partial<CheckIn> = {}): CheckIn => ({
  date: addDays(TODAY, -daysAgo),
  weight: null,
  appetite: null,
  foodNoise: null,
  mood: null,
  protein: 0,
  ...p,
});

// 28 days: weight 80 for the older two weeks, 83 (out of zone) for the last two.
const data = Array.from({ length: 28 }, (_, i) =>
  ci(i, { weight: i < 14 ? 83 : 80, appetite: i < 14 ? 4 : 2, foodNoise: 3, protein: i % 2 ? 120 : 60 }),
);

test('averages only count the date range', () => {
  const a = averages(data, addDays(TODAY, -6), TODAY);
  assert.equal(a.weight, 83);
  assert.equal(a.days, 7);
});

test('report summary', () => {
  const r = buildReport(profile, data, [], TODAY);
  assert.equal(r.from, addDays(TODAY, -27));
  assert.equal(r.latestWeight, 83);
  assert.equal(r.totalChange, -17);
  assert.equal(r.weighIns, 28);
  assert.equal(r.inZonePct, 50);
  assert.equal(r.proteinDaysHit, 14);
  assert.equal(r.proteinDaysLogged, 28);
  assert.equal(r.daysOff, 30);
  assert.equal(r.weeks.length, 4);
  assert.equal(r.weeks[r.weeks.length - 1].end, TODAY);
  assert.equal(r.weeks[0].weight, 80);
});

test('report window is capped at 12 weeks and skips empty weeks', () => {
  const old = [...data, ci(200, { weight: 90 })];
  const r = buildReport(profile, old, [], TODAY);
  assert.equal(r.from, addDays(TODAY, -83));
  assert.equal(r.weeks.length, 4);
});

test('taper before/after uses 14-day windows', () => {
  const step = { id: '1', date: addDays(TODAY, -13), dose: '2.5 mg', note: '' };
  const r = buildReport(profile, data, [step], TODAY);
  const t = r.taper[0];
  assert.equal(t.before.weight, 80);
  assert.equal(t.after.weight, 83);
  assert.equal(t.after.days, 14);
  assert.equal(delta(t.before.weight, t.after.weight), '+3');
  assert.equal(delta(2.5, 2), '−0.5');
  assert.equal(delta(null, 2), null);
});

test('html escapes user text and includes key figures', () => {
  const step = { id: '1', date: addDays(TODAY, -13), dose: '<b>2.5 mg</b>', note: 'Dr & me' };
  const html = reportHtml(buildReport(profile, data, [step], TODAY));
  assert.ok(html.includes('&lt;b&gt;2.5 mg&lt;/b&gt;'));
  assert.ok(html.includes('Dr &amp; me'));
  assert.ok(html.includes('Tirzepatide — Stopped'));
  assert.ok(html.includes('<svg'));
  assert.ok(!html.includes('<b>2.5'));
});

test('strength sessions are counted inside the period only', () => {
  const r = buildReport(profile, data, [], TODAY, 12, [addDays(TODAY, -2), addDays(TODAY, -10), addDays(TODAY, -200)]);
  assert.equal(r.strengthSessions, 2);
  assert.ok(reportHtml(r).includes('strength sessions in 4 weeks'));
});

test('Apple Health averages appear when present', () => {
  const health = { [addDays(TODAY, -1)]: { steps: 8000, sleepHours: 7 }, [addDays(TODAY, -2)]: { steps: 6000 } };
  const r = buildReport(profile, data, [], TODAY, 12, [], health);
  assert.equal(r.avgSteps, 7000);
  assert.equal(r.avgSleepHours, 7);
  assert.ok(reportHtml(r).includes('7,000 steps/day · 7 h sleep/night'));
  assert.ok(!reportHtml(buildReport(profile, data, [], TODAY)).includes('Apple Health'));
});

test('report works with no data', () => {
  const r = buildReport(profile, [], [], TODAY);
  assert.equal(r.weeks.length, 0);
  assert.equal(r.inZonePct, null);
  assert.ok(reportHtml(r).includes('No check-ins in this period.'));
});
