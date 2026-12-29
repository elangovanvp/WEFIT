import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS, SOURCE, byFood } from '../web/js/data/foods.js';
import { alternatives, allergensOf, approx, blocked, dayTotal, mealData, offered, portion, rounded, search, servings, signature, slotAt, total } from '../web/js/nutrition.js';
import { suggestMeal } from '../web/js/planner.js';

const fix = { id: 'fix', per100: { kcal: 120, protein: 8, carbs: 10, fat: 4, fibre: null } };
const find = (id) => (id === 'fix' ? fix : byFood(id));
const veg = { diet: 'veg', allergies: [], dislikes: [] };

test('per 100 g scaling: 120 kcal and 8 g protein give 180 and 12 at 150 g, and 90 and 6 at half', () => {
  const full = rounded(portion(fix, 150));
  assert.deepEqual([full.kcal, full.protein], [180, 12]);
  const half = rounded(portion(fix, 75));
  assert.deepEqual([half.kcal, half.protein], [90, 6]);
});

test('correcting a portion works the totals out again', () => {
  const first = mealData({ slot: 'lunch', items: [{ food: 'fix', grams: 150 }], via: 'search' }, find);
  assert.deepEqual([first.kcal, first.protein], [180, 12]);
  const fixed = mealData({ ...first, items: [{ food: 'fix', grams: 75 }] }, find);
  assert.deepEqual([fixed.kcal, fixed.protein], [90, 6]);
});

test('sums are rounded once, not item by item', () => {
  const tiny = { id: 'tiny', per100: { kcal: 0.4, protein: 0.04, carbs: 0, fat: 0, fibre: 0 } };
  const t = rounded(total(Array.from({ length: 10 }, () => ({ food: 'tiny', grams: 100 })), () => tiny));
  assert.equal(t.kcal, 4);
  assert.equal(t.protein, 0.4);
});

test('unknown stays unknown: never a silent 0', () => {
  assert.equal(portion(fix, 150).fibre, null);
  assert.equal(total([{ food: 'fix', grams: 100 }], find).fibre, null);
  const mixed = total([{ food: 'fix', grams: 100 }, { food: 'rice', grams: 100 }], find);
  assert.ok(mixed.fibre > 0);
  assert.deepEqual(mixed.partial, ['fibre']);
  assert.equal(mealData({ slot: 'lunch', items: [{ food: 'fix', grams: 100 }], via: 'search' }, find).fibre, null);
});

test('a day is summed from the items of its meals', () => {
  const meals = [1, 2].map(() => mealData({ slot: 'lunch', items: [{ food: 'fix', grams: 75 }], via: 'search' }, find));
  const d = dayTotal(meals, find);
  assert.deepEqual([d.kcal, d.protein], [180, 12]);
  assert.equal(d.fibre, null);
  assert.equal(dayTotal([], find).kcal, 0);
});

test('the food list is complete and honest', () => {
  assert.ok(FOODS.length >= 35);
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
  for (const f of FOODS) {
    assert.ok(f.name.en && f.name.hi && f.name.ta && f.serving.g > 0 && f.serving.label.en && f.serving.label.hi && f.serving.label.ta, f.id);
    assert.equal(f.source, SOURCE);
    assert.ok(f.per100.kcal > 0 && f.per100.protein >= 0, f.id);
    // Energy roughly agrees with its own macros, so a typing slip shows up.
    const est = f.per100.protein * 4 + f.per100.carbs * 4 + f.per100.fat * 9;
    assert.ok(Math.abs(est - f.per100.kcal) <= Math.max(30, f.per100.kcal * 0.25), `${f.id}: ${est} vs ${f.per100.kcal}`);
    assert.ok(['main', 'side'].includes(f.role), f.id);
    for (const g of f.goes ?? []) assert.ok(byFood(g), `${f.id} goes with unknown ${g}`);
    if (f.tags.includes('vegan')) assert.ok(!f.contains.includes('dairy') && !f.contains.includes('egg'), f.id);
    if (f.contains.includes('fish')) assert.deepEqual(f.tags, ['nonveg']);
  }
});

test('diet and allergies are always enforced, with common other words for an allergy', () => {
  assert.equal(blocked(byFood('chicken-curry'), veg).why, 'diet');
  assert.equal(blocked(byFood('boiled-egg'), veg).why, 'diet');
  assert.equal(blocked(byFood('boiled-egg'), { ...veg, diet: 'egg' }), null);
  assert.equal(blocked(byFood('curd'), { ...veg, diet: 'vegan' }).why, 'diet');
  assert.deepEqual(allergensOf({ allergies: ['Milk', 'groundnut'] }), ['dairy', 'peanut']);
  assert.equal(blocked(byFood('curd'), { ...veg, allergies: ['milk'] }).why, 'allergy');
  for (const f of offered(FOODS, { diet: 'nonveg', allergies: ['dairy', 'peanut'], dislikes: [] })) assert.ok(!f.contains.includes('dairy') && !f.contains.includes('peanut'), f.id);
  assert.equal(blocked(byFood('rice'), { ...veg, dislikes: ['tea'] }), null);
  assert.equal(blocked(byFood('chai'), { ...veg, dislikes: ['tea'] }).why, 'dislike');
  assert.equal(blocked(byFood('idli'), veg, ['idli']).why, 'unavailable');
});

test('search finds dishes by English, Hinglish, Hindi and Tamil names', () => {
  for (const [q, id] of [['idly', 'idli'], ['daal', 'dal'], ['panir', 'paneer'], ['chawal', 'rice'], ['दही', 'curd'], ['சாம்பார்', 'sambar'], ['chapathi', 'roti'], ['chhole', 'chole']]) assert.equal(search(FOODS, q)[0]?.id, id, q);
  assert.deepEqual(search(FOODS, 'zzzz'), []);
});

test('alternatives are real dishes the person may eat', () => {
  const profile = { diet: 'veg', allergies: ['dairy'], dislikes: [] };
  const out = alternatives(byFood('idli'), FOODS, { profile, grams: 120, unavailable: ['dosa'] });
  assert.ok(out.length >= 3);
  for (const a of out) {
    assert.ok(a.food.id !== 'idli' && a.food.id !== 'dosa' && !a.food.contains.includes('dairy'));
    assert.equal(blocked(a.food, profile), null);
    assert.ok(a.grams > 0);
  }
  assert.equal(out[0].food.group, 'tiffin');
});

test('the planner can fill every meal from this list, and keeps to the diet', () => {
  for (const diet of ['veg', 'vegan', 'egg', 'nonveg']) {
    const profile = { diet, allergies: [], dislikes: [] };
    for (const slot of ['breakfast', 'lunch', 'snack', 'dinner']) {
      for (let dayNumber = 0; dayNumber < 14; dayNumber++) {
        const ids = suggestMeal(FOODS, slot, { profile, constraints: { unavailable: [] }, dayNumber });
        assert.ok(ids.length, `${diet} ${slot}`);
        for (const id of ids) assert.equal(blocked(byFood(id), profile), null, `${diet} ${id}`);
      }
    }
  }
});

test('words for portions and rough numbers', () => {
  assert.equal(servings(120, 40), '3');
  assert.equal(servings(225, 150), '1½');
  assert.equal(servings(20, 40), '½');
  assert.equal(approx(183, 'kcal'), 180);
  assert.equal(approx(null, 'kcal'), null);
  assert.equal(approx(12.4), 12);
  assert.equal(signature([{ food: 'b', grams: 2 }, { food: 'a', grams: 1 }]), 'a:1+b:2');
  const p = { breakfast: '08:00', lunch: '13:00', dinner: '20:00' };
  assert.equal(slotAt(new Date(2026, 11, 29, 7, 0), p), 'breakfast');
  assert.equal(slotAt(new Date(2026, 11, 29, 13, 30), p), 'lunch');
  assert.equal(slotAt(new Date(2026, 11, 29, 17, 0), p), 'snack');
  assert.equal(slotAt(new Date(2026, 11, 29, 21, 0), p), 'dinner');
});
