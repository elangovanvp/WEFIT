import test from 'node:test';
import assert from 'node:assert/strict';
import { beatsBest, cleanSet, clock, figureSVG, personalBest, previous, profilePatch, project, readiness, sessionState, suggest, swaps, targetFor, totals, trend } from '../web/js/training.js';

const squat = { id: 'squat', pattern: 'squat', level: 1, equipment: [], dose: { sets: 2, reps: 8, rest: 60 }, easier: 'chair-squat', harder: 'goblet' };
const lib = [
  squat,
  { id: 'chair-squat', pattern: 'squat', level: 1, equipment: ['chair'], dose: { sets: 2, reps: 8, rest: 60 } },
  { id: 'goblet', pattern: 'squat', level: 2, equipment: ['dumbbells'], dose: { sets: 3, reps: 8, rest: 90 } },
  { id: 'tempo', pattern: 'squat', level: 2, equipment: [], dose: { sets: 3, reps: 8, rest: 60 } },
  { id: 'plank', pattern: 'core', level: 1, equipment: [], dose: { sets: 2, secs: 20, rest: 45 } },
];
let n = 0;
const entry = (reps, effort = 'right', { pain = false, kg = null, id = 'squat', day = '2026-12-20' } = {}) => ({ id: `e${n++}`, day, data: { exercise: id, sets: reps.map((r) => ({ reps: r, kg })), effort, pain } });

test('a typed set is cleaned, and an empty one records nothing', () => {
  assert.deepEqual(cleanSet({ reps: '8', kg: '' }), { reps: 8, kg: null });
  assert.deepEqual(cleanSet({ reps: 500, kg: '12.55' }), { reps: 200, kg: 12.6 });
  assert.deepEqual(cleanSet({ secs: '30' }, 'secs'), { secs: 30, kg: null });
  for (const bad of [{ reps: 0 }, { reps: 'x' }, {}]) assert.equal(cleanSet(bad), null);
});

test('previous and best look at this move only, and never hold up a set that hurt', () => {
  const log = [entry([8, 8]), entry([12], 'easy', { pain: true }), entry([10, 9]), entry([20], 'easy', { id: 'tempo' })];
  assert.equal(previous(log, 'squat').data.sets[0].reps, 10);
  assert.equal(personalBest(log, 'squat').amount, 10);
  assert.equal(personalBest([], 'squat'), null);
  assert.equal(beatsBest(null, [{ reps: 30 }]), null, 'a first entry is not a record');
  assert.equal(beatsBest(personalBest(log, 'squat'), [{ reps: 11, kg: null }]).amount, 11);
  assert.equal(beatsBest(personalBest(log, 'squat'), [{ reps: 10, kg: null }]), null);
  assert.equal(beatsBest(personalBest(log, 'squat'), [{ reps: 2, kg: 5 }]).kg, 5);
});

test('no suggestion without effort data, after pain, or before anything is logged', () => {
  assert.equal(suggest(squat, []).reason, 'first');
  assert.equal(suggest(squat, [entry([8, 8], null)]).reason, 'no-effort');
  assert.equal(suggest(squat, [entry([8, 8], 'easy', { pain: true })]).reason, 'pain');
  assert.equal(suggest(squat, [entry([8, 8], 'easy', { pain: true }), entry([8, 8], 'easy')]).reason, 'pain', 'one session is not enough after pain');
  for (const s of [suggest(squat, [entry([8, 8], null)]), suggest(squat, [entry([8, 8], 'easy', { pain: true })])]) assert.equal(s.kind, 'none');
});

test('one small step: a rep when it was easy, or right twice', () => {
  const easy = suggest(squat, [entry([8, 8], 'easy')]);
  assert.deepEqual([easy.kind, easy.from, easy.to, easy.target.sets], ['amount', 8, 9, 2]);
  assert.equal(suggest(squat, [entry([8, 8], 'right')]).reason, 'once-more');
  assert.equal(suggest(squat, [entry([8, 8], 'right'), entry([8, 8], 'right')]).to, 9);
  assert.equal(suggest(squat, [entry([8, 6], 'easy')]).reason, 'not-yet');
  assert.equal(suggest(squat, [entry([8], 'easy')]).reason, 'not-yet', 'a missing set means not yet');
});

test('at the top of the reps the next step is weight, then a set', () => {
  const current = { sets: 2, amount: 12, unit: 'reps', rest: 60, kg: null };
  const heavier = suggest(squat, [entry([12, 12], 'easy', { kg: 8 })], { current });
  assert.deepEqual([heavier.kind, heavier.to, heavier.target.amount], ['weight', 9, 8]);
  assert.deepEqual([suggest(squat, [entry([12, 12], 'easy')], { current }).kind, suggest(squat, [entry([12, 12], 'easy')], { current }).to], ['sets', 3]);
});

test('a hard day never adds; hard twice takes a little away; a tired day adds nothing', () => {
  assert.equal(suggest(squat, [entry([8, 8], 'hard')]).reason, 'hard');
  const ease = suggest(squat, [entry([8, 8], 'hard'), entry([8, 8], 'hard')]);
  assert.deepEqual([ease.kind, ease.to], ['ease', 7]);
  assert.equal(suggest(squat, [entry([8, 8], 'easy')], { gentle: true }).reason, 'gentle');
});

test('timed moves step by five seconds', () => {
  const plank = lib.at(-1), log = [{ id: 'p', day: '2026-12-20', data: { exercise: 'plank', sets: [{ secs: 20 }, { secs: 20 }], effort: 'easy', pain: false } }];
  assert.equal(suggest(plank, log).to, 25);
});

test('accepted targets apply, but never make a tired day bigger', () => {
  const targets = { squat: { sets: 3, amount: 11, kg: null } };
  assert.deepEqual([targetFor(squat, { targets }).sets, targetFor(squat, { targets }).amount], [3, 11]);
  const tired = targetFor(squat, { targets, gentle: true, item: { sets: 1, reps: 8, rest: 60 } });
  assert.deepEqual([tired.sets, tired.amount], [1, 8]);
});

test('swaps offer only what the gear allows, and name what was replaced', () => {
  const bare = swaps(squat, lib, []);
  assert.equal(bare.harder.exercise.id, 'tempo');
  assert.equal(bare.harder.instead.id, 'goblet');
  assert.equal(bare.easier.exercise, null);
  assert.equal(bare.easier.instead.id, 'chair-squat');
  const full = swaps(squat, lib, ['chair', 'dumbbells']);
  assert.deepEqual([full.easier.exercise.id, full.harder.exercise.id, full.easier.instead], ['chair-squat', 'goblet', null]);
});

test('a session knows what is done, skipped and left', () => {
  const items = [{ id: 'squat' }, { id: 'plank' }, { id: 'tempo' }], day = '2026-12-20';
  let s = sessionState(items, [], day);
  assert.deepEqual([s.index, s.left, s.over], [0, 3, false]);
  s = sessionState(items, [entry([8])], day, { skip: ['plank'] });
  assert.deepEqual([s.index, s.left, s.last, s.done], [2, 1, true, 1]);
  s = sessionState(items, [entry([8]), entry([8], 'right', { id: 'goblet' })], day, { skip: ['plank'], swap: { tempo: 'goblet' } });
  assert.deepEqual([s.over, s.done, s.list[2].was], [true, 2, 'tempo']);
  assert.equal(sessionState(items, [entry([8], 'right', { day: '2026-12-19' })], day).index, 0, 'yesterday does not count');
});

test('totals and trend use only what was logged', () => {
  const log = [entry([8, 8], 'right', { kg: 10 }), entry([], null, { pain: true }), entry([9], 'easy', { id: 'tempo' })];
  assert.deepEqual(totals(log), { moves: 2, sets: 3, reps: 25, secs: 0, kg: 160 });
  assert.deepEqual(trend(log, 'squat').map((x) => x.total), [16]);
  assert.equal(clock(75.2), '1:16');
  assert.equal(clock(-3), '0:00');
});

test('any yes to a health question starts at beginner', () => {
  assert.deepEqual(readiness({}), { careful: false, urgent: false, yes: [] });
  assert.equal(readiness({ injury: true }).careful, true);
  assert.equal(readiness({ injury: true }).urgent, false);
  assert.equal(readiness({ heart: true }).urgent, true);
  assert.equal(profilePatch({ experience: 'advanced', health: { urgent: true } }).experience, 'beginner');
  assert.equal(profilePatch({ experience: 'advanced', health: { urgent: false } }).experience, 'advanced');
  assert.equal(profilePatch({ health: { age: true } }).experience, 'beginner');
});

test('the first answers are cleaned before they are saved, and skipped ones change nothing', () => {
  assert.deepEqual(profilePatch({}), {});
  const p = profilePatch({ name: '  ', days: [1, 1, 9, 0], minutes: 500, wake: '7am', bed: '22:15', diet: 'keto', dislikes: 'okra, , tofu' });
  assert.deepEqual(p, { name: 'Chief', days: [0, 1], minutes: 120, bed: '22:15', dislikes: ['okra', 'tofu'] });
});

test('a still is drawn from a solved body, start faint and far end solid', () => {
  const at = (x, y, z) => ({ x, y, z });
  const body = (drop) => ({
    root: at(0, 0.9 - drop, 0), neck: at(0, 1.45 - drop, 0), head: at(0, 1.6 - drop, 0), at: (s) => ({ p: at(0, 0.9 - drop + s, 0) }),
    sides: [1, -1].map((k) => Object.fromEntries(Object.entries({ hip: [0.1, 0.9 - drop], knee: [0.1, 0.5], ankle: [0.1, 0.07], heel: [0.1, 0], toe: [0.1, 0], shoulder: [0.19, 1.35 - drop], elbow: [0.2, 1.05], wrist: [0.2, 0.8], palm: [0.2, 0.75] }).map(([n, [x, y]]) => [n, at(k * x, y, 0)]))),
  });
  const svg = figureSVG([body(0), body(0.4)], { props: [{ type: 'mat', z: 0, len: 1.6 }, { type: 'chair', at: [0, 0, 0] }, { type: 'bottles' }] });
  assert.match(svg, /^<svg class="f-svg" viewBox="-?\d+ -?\d+ \d+ \d+"/);
  assert.ok(svg.includes('f-ghost') && svg.includes('f-near') && svg.includes('f-far') && svg.includes('f-gear'));
  assert.doesNotMatch(svg, /NaN|Infinity/);
  assert.equal(project(at(0, 1, 1), 0, 0).x, 100, 'from the side, forward is to the right');
  assert.equal(Math.round(project(at(1, 0, 0), 90, 0).x), 100, 'from the front, the left hand is on the right');
});
