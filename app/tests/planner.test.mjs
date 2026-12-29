import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSession, diffPlan, patchFor, planDay, suggestMeal } from '../web/js/planner.js';
import { NOTHING, PROFILE, openBook } from '../web/js/daybook.js';
import { EXERCISES, byId } from '../web/js/data/exercises.js';
import { FOODS } from '../web/js/data/foods.js';

const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const today = (book) => book.today;
const profile = { ...PROFILE, days: [0, 1, 2, 3, 4, 5, 6] };
const at = (h, m = 0) => new Date(2026, 11, 29, h, m);
const plan = (book, now = at(9)) => planDay({ profile, today: book.today, events: book.list(), library: EXERCISES, foods: FOODS, now });

test('the class, the closed gym and the missing paneer: only what is ahead changes', () => {
  const book = openBook(store());
  book.add('meal', { slot: 'breakfast', items: [{ food: 'idli', grams: 150 }] }, { id: 'b', day: today(book).day });
  const before = plan(book);
  const { patch, used, urgent } = patchFor([{ type: 'short_session', minutes: 15 }, { type: 'gym_closed' }, { type: 'food_unavailable', food: 'paneer' }], today(book));
  assert.equal(used.length, 3); assert.equal(urgent, false);
  book.setToday(patch);
  const after = plan(book), train = after.items.find((i) => i.id === 'train');
  assert.ok(train.mins <= 15, `${train.mins} min`);
  for (const x of train.session.items) assert.ok(!byId(x.id).equipment.some((g) => ['dumbbells', 'step'].includes(g)), x.id);
  assert.deepEqual(after.items.find((i) => i.id === 'breakfast').foods, before.items.find((i) => i.id === 'breakfast').foods);
  for (const i of after.items.filter((i) => i.kind === 'meal' && !i.logged)) for (const id of i.foods) assert.doesNotMatch(FOODS.find((f) => f.id === id).name.en, /paneer/i);
  assert.equal(book.list('meal').length, 1);
});

test('undo puts the pending plan back and keeps what was logged meanwhile', () => {
  const book = openBook(store()), before = plan(book);
  const token = book.setToday(patchFor([{ type: 'slept_badly' }, { type: 'move', item: 'dinner', to: '21:00' }], today(book)).patch);
  book.add('water', { ml: 250 }, { id: 'w1' });
  assert.ok(diffPlan(before, plan(book)).length);
  book.undoToday(token);
  assert.equal(plan(book).items.find((i) => i.id === 'dinner').at, profile.dinner);
  assert.equal(book.list('water').length, 1);
});

test('the same entry id counts once, and two real taps count twice', () => {
  const book = openBook(store());
  book.add('water', { ml: 250 }, { id: 'a' }); book.add('water', { ml: 250 }, { id: 'a' });
  assert.equal(book.list('water').length, 1);
  const b = book.add('water', { ml: 250 }, { id: 'b' });
  book.remove(b.id);
  assert.equal(book.list('water').reduce((n, e) => n + e.data.ml, 0), 250);
});

test('suggestions keep to diet, allergies and whole words', () => {
  const vegan = { ...PROFILE, diet: 'vegan', allergies: ['peanut'] };
  for (let d = 0; d < 20; d++) for (const meal of ['breakfast', 'lunch', 'dinner']) for (const id of suggestMeal(FOODS, meal, { profile: vegan, constraints: NOTHING, dayNumber: d })) {
    const f = FOODS.find((x) => x.id === id);
    assert.ok(f.tags.includes('vegan') && !f.contains.includes('peanut'), id);
  }
  const some = [{ id: 'a', name: { en: 'Price list' }, tags: ['veg'], contains: [], meals: ['lunch'], role: 'main' }];
  assert.deepEqual(suggestMeal(some, 'lunch', { profile: PROFILE, constraints: { ...NOTHING, unavailable: ['rice'] } }), ['a']);
});

test('a bad night or soreness makes the session lighter, never harder', () => {
  const base = buildSession(EXERCISES, { profile: { ...profile, experience: 'advanced' }, constraints: NOTHING });
  const light = buildSession(EXERCISES, { profile: { ...profile, experience: 'advanced' }, constraints: { ...NOTHING, sore: true } });
  assert.ok(light.gentle && !base.gentle);
  for (const x of light.items) assert.ok(byId(x.id).level === 1 && byId(x.id).impact !== 'high', x.id);
});
