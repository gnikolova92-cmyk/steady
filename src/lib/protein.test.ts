/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, FOOD_EMOJI, MEALS, MEAL_EMOJI, dayPlan, fillGap, food, isVegetarian, mealProtein } from './protein.ts';

test('every meal references known foods and has protein', () => {
  for (const m of MEALS) {
    for (const it of m.items) assert.ok(food(it.food), `${m.id} -> ${it.food}`);
    assert.ok(mealProtein(m) > 0, m.id);
  }
});

test('meal protein is the sum of its items', () => {
  const oats = MEALS.find((m) => m.id === 'protein_oats')!;
  assert.equal(mealProtein(oats), 5 + 8 + 24);
});

test('food ids are unique', () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
});

test('fillGap stays close to the gap and leads with different items', () => {
  for (const gap of [12, 38, 75]) {
    const s = fillGap(gap);
    assert.ok(s.length >= 3, `gap ${gap}`);
    for (const g of s) assert.ok(Math.abs(g.protein - gap) <= Math.max(4, gap * 0.2), `gap ${gap}: ${g.title} ${g.protein}`);
    assert.equal(new Set(s.map((g) => g.key.split('+')[0])).size, s.length);
  }
  assert.deepEqual(fillGap(0), []);
});

test('fillGap never pairs two main proteins', () => {
  for (const gap of [40, 57, 75]) {
    for (const g of fillGap(gap, { limit: 20 })) {
      const names = g.key.split('+');
      assert.ok(!(names.includes('chicken') && names.includes('beef')), g.title);
    }
  }
});

test('fillGap suggests main proteins only on their own', () => {
  for (const gap of [20, 40, 75])
    for (const g of fillGap(gap, { limit: 30 }))
      if (g.parts.length > 1) for (const p of g.parts) assert.ok(p.kind === 'meal' || !['chicken', 'beef', 'pork', 'tuna', 'salmon', 'cod', 'shrimp', 'tofu', 'tempeh', 'whey'].includes(p.food.id), g.title);
});

test('fillGap vegetarian excludes meat and fish', () => {
  for (const g of fillGap(30, { vegetarian: true }))
    for (const p of g.parts) assert.ok(p.kind === 'food' ? p.food.vegetarian : isVegetarian(p.meal), g.title);
});

test('dayPlan reaches common targets without huge overshoot', () => {
  for (const t of [60, 80, 100, 130]) {
    const p = dayPlan(t)!;
    assert.ok(p.protein >= t, `target ${t} got ${p.protein}`);
    assert.ok(p.protein - t <= 15, `target ${t} overshoot ${p.protein}`);
    assert.deepEqual(p.meals.slice(0, 3).map((m) => m.slot), ['breakfast', 'lunch', 'dinner']);
  }
});

test('dayPlan vegetarian and variants', () => {
  const v = dayPlan(90, { vegetarian: true })!;
  assert.ok(v.meals.every(isVegetarian));
  assert.ok(v.protein >= 90);
  const a = dayPlan(90, { variant: 0 })!;
  const b = dayPlan(90, { variant: 1 })!;
  assert.notDeepEqual(a.meals.map((m) => m.id), b.meals.map((m) => m.id));
});

test('every food and meal has a picture', () => {
  for (const f of FOODS) assert.ok(FOOD_EMOJI[f.id], `missing emoji for food ${f.id}`);
  for (const m of MEALS) assert.ok(MEAL_EMOJI[m.id], `missing emoji for meal ${m.id}`);
});
