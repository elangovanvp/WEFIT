// The exercise library and the maths behind the 3D demonstrations. The pose checks are geometry only:
// they show the figure's feet stay put and its joints bend the right way, not that a real body does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { EXERCISES, byId } from '../web/js/data/exercises.js';
import { MOVES, PRESETS, duration, moment, poseAt, stills, viewOf } from '../web/js/three/demo-moves.js';
import { v } from '../web/js/three/demo-rig.js';

const PATTERNS = ['squat', 'hinge', 'push', 'pull', 'single', 'core', 'mobility', 'cardio'];
const MUSCLES = ['quads', 'glutes', 'hamstrings', 'calves', 'chest', 'shoulders', 'triceps', 'biceps', 'back', 'core', 'hips'];
const GEAR = ['chair', 'wall', 'band', 'bottles', 'dumbbells', 'step'];
const SCRIPT = { en: /[A-Za-z]/, hi: /[\u0900-\u097F]/, ta: /[\u0B80-\u0BFF]/ };
const said = (value, where) => {
  for (const [lang, script] of Object.entries(SCRIPT)) assert.match(value?.[lang] ?? '', script, `${where}.${lang}`);
};
const STEPS = 480;
const loop = (id) => Array.from({ length: STEPS }, (_, i) => poseAt(id, i / STEPS));
const poses = new Map(EXERCISES.map((e) => [e.id, MOVES[e.id] ? loop(e.id) : []]));

test('the library covers every pattern and keeps the four moves the app already has', () => {
  assert.ok(EXERCISES.length >= 16);
  assert.equal(new Set(EXERCISES.map((e) => e.id)).size, EXERCISES.length, 'ids are unique');
  for (const p of PATTERNS) assert.ok(EXERCISES.some((e) => e.pattern === p), p);
  for (const id of ['squat', 'split', 'chair', 'seated']) assert.equal(byId(id)?.id, id);
  assert.equal(byId('no-such-move'), null);
});

test('every entry has every field, in all three languages', () => {
  for (const e of EXERCISES) {
    assert.match(e.id, /^[a-z]+(-[a-z]+)*$/);
    said(e.name, `${e.id}.name`);
    assert.ok(PATTERNS.includes(e.pattern), `${e.id}.pattern`);
    assert.ok(e.muscles.length && e.muscles.every((m) => MUSCLES.includes(m)), `${e.id}.muscles`);
    assert.ok(e.equipment.every((g) => GEAR.includes(g)), `${e.id}.equipment`);
    assert.ok([1, 2, 3].includes(e.level) && ['low', 'high'].includes(e.impact), `${e.id}.level/impact`);
    for (const k of ['quiet', 'floor', 'seated']) assert.equal(typeof e[k], 'boolean', `${e.id}.${k}`);
    assert.ok(e.dose.sets > 0 && e.dose.rest > 0 && Boolean(e.dose.reps) !== Boolean(e.dose.secs), `${e.id}.dose`);
    for (const [i, p] of e.phases.entries()) { said(p.name, `${e.id}.phases[${i}].name`); said(p.cue, `${e.id}.phases[${i}].cue`); }
    for (const k of ['setup', 'mistakes']) {
      const n = e[k].en.length;
      assert.ok(n >= 2 && n <= 3, `${e.id}.${k}`);
      for (const lang of ['hi', 'ta']) assert.equal(e[k][lang].length, n, `${e.id}.${k}.${lang}`);
      for (let i = 0; i < n; i++) said({ en: e[k].en[i], hi: e[k].hi[i], ta: e[k].ta[i] }, `${e.id}.${k}[${i}]`);
    }
    for (const k of ['easier', 'harder']) assert.ok(e[k] === null || (e[k] !== e.id && byId(e[k])), `${e.id}.${k} -> ${e[k]}`);
  }
});

test('every exercise has an animation whose phases match its words', () => {
  assert.deepEqual(Object.keys(MOVES).sort(), EXERCISES.map((e) => e.id).sort());
  for (const e of EXERCISES) {
    const used = [...new Set(MOVES[e.id].seq.map((s) => s[0]))].sort((a, b) => a - b);
    assert.deepEqual(used, e.phases.map((_, i) => i), `${e.id}: phase numbers`);
    assert.ok(duration(e.id) >= 1 && duration(e.id) <= 14, `${e.id}: one loop lasts ${duration(e.id)} s`);
    const [a, b, c] = stills(e.id);
    assert.ok(a === 0 && b > 0 && c > b && c < 1, `${e.id}: stills ${[a, b, c]}`);
    assert.notEqual(moment(e.id, c).k, moment(e.id, a).k, `${e.id}: the far end differs from the start`);
  }
});

test('what rests on the floor, seat or wall stays there and does not slide', () => {
  for (const e of EXERCISES) {
    const held = new Map();
    for (const { seg, body, t } of poses.get(e.id)) {
      const list = MOVES[e.id].contacts(seg), names = new Set(list.map((c) => c[0]));
      for (const k of held.keys()) if (!names.has(k)) held.delete(k);
      for (const [name, at, tolerance = 0.02, give = 0.012] of list) {
        const q = body.markers[name], where = `${e.id} ${name} at t=${t.toFixed(3)}`;
        assert.ok(q, where);
        const off = typeof at === 'number' ? q.y - at : q.z - at.z;
        assert.ok(Math.abs(off) <= tolerance, `${where} is ${off.toFixed(3)} m away`);
        if (!held.has(name)) held.set(name, q.clone());
        assert.ok(held.get(name).distanceTo(q) <= give, `${where} slid ${held.get(name).distanceTo(q).toFixed(3)} m`);
      }
    }
  }
});

test('nothing sinks into the floor and no value is broken', () => {
  for (const e of EXERCISES) for (const { body, t } of poses.get(e.id)) {
    for (const [name, q] of Object.entries(body.markers)) {
      assert.ok(Number.isFinite(q.x + q.y + q.z), `${e.id} ${name}`);
      const least = /knee/.test(name) ? 0.03 : /elbow/.test(name) ? 0.02 : /head|pelvis|hip/.test(name) ? 0.07 : -0.012;
      assert.ok(q.y >= least, `${e.id} ${name} at t=${t.toFixed(3)} is at ${q.y.toFixed(3)} m`);
    }
  }
});

/** How far the middle joint sticks out from the straight line between the two ends. */
const bulge = (a, mid, b) => {
  const line = b.clone().sub(a).normalize(), out = mid.clone().sub(a);
  return out.addScaledVector(line, -out.dot(line));
};

test('knees and elbows never bend the wrong way', () => {
  for (const e of EXERCISES) for (const { body, t } of poses.get(e.id)) {
    body.sides.forEach((s, i) => {
      const side = i === 0 ? 1 : -1, where = `${e.id} side ${side} at t=${t.toFixed(3)}`;
      const knee = bulge(s.hip, s.knee, s.ankle);
      if (knee.length() > 0.03) {
        // the front of the thigh turns with the leg: forward when standing, up when sitting
        const line = s.ankle.clone().sub(s.hip).normalize(), along = line.clone().applyQuaternion(body.qp.clone().invert());
        const front = v([0, along.z, -along.y]).applyQuaternion(body.qp);
        front.addScaledVector(line, -front.dot(line));
        assert.ok(knee.normalize().dot(front.normalize()) > 0.2, `${where}: knee bends backwards`);
      }
      const elbow = bulge(s.shoulder, s.elbow, s.wrist);
      if (elbow.length() > 0.03) {
        // an elbow may point back, out or down from the chest, never forward and inward
        const local = elbow.normalize().applyQuaternion(body.chestQ.clone().invert());
        assert.ok(-local.z + side * local.x - local.y > 0, `${where}: elbow bends backwards (${local.toArray().map((n) => n.toFixed(2))})`);
      }
      assert.ok(Math.abs(s.hip.distanceTo(s.knee) - 0.43) < 0.002 && Math.abs(s.knee.distanceTo(s.ankle) - 0.42) < 0.002, `${where}: leg bones keep their length`);
      assert.ok(Math.abs(s.shoulder.distanceTo(s.elbow) - 0.29) < 0.002 && Math.abs(s.elbow.distanceTo(s.wrist) - 0.255) < 0.002, `${where}: arm bones keep their length`);
    });
  }
});

test('the movement is smooth and the loop closes without a jump', () => {
  for (const e of EXERCISES) {
    const frames = Math.round(duration(e.id) * 60);
    let before = poseAt(e.id, 0).body.markers;
    for (let i = 1; i <= frames; i++) {
      const now = poseAt(e.id, i === frames ? 0 : i / frames).body.markers;
      for (const [name, q] of Object.entries(now)) assert.ok(q.distanceTo(before[name]) < 0.06, `${e.id} ${name} jumps ${q.distanceTo(before[name]).toFixed(3)} m at frame ${i}`);
      before = now;
    }
  }
});

test('the big moves use a full range', () => {
  const span = (id, name, axis) => { const a = poses.get(id).map((p) => p.body.markers[name][axis]); return Math.max(...a) - Math.min(...a); };
  for (const [id, name, axis, least] of [['squat', 'pelvis', 'y', 0.35], ['chair', 'pelvis', 'y', 0.33], ['split', 'pelvis', 'y', 0.25], ['reverse-lunge', 'pelvis', 'y', 0.3], ['pushup', 'shoulderL', 'y', 0.3], ['glute-bridge', 'pelvis', 'y', 0.18], ['seated', 'wristL', 'y', 0.45], ['bottle-row', 'elbowL', 'z', 0.2], ['band-row', 'wristL', 'z', 0.35], ['calf-raise', 'heelL', 'y', 0.06], ['march', 'kneeL', 'y', 0.2], ['bird-dog', 'ankleL', 'z', 0.3], ['dead-bug', 'wristR', 'z', 0.4], ['side-plank', 'pelvis', 'y', 0.18]]) {
    assert.ok(span(id, name, axis) >= least, `${id} ${name}.${axis} moves only ${span(id, name, axis).toFixed(2)} m`);
  }
});

test('no view of a lying move looks up the soles or straight down the head', () => {
  let checked = 0;
  for (const e of EXERCISES) {
    const { body } = poseAt(e.id, stills(e.id)[2]), along = body.head.clone().sub(body.root).normalize();
    if (Math.abs(along.y) > 0.75 || body.root.y > 0.7) continue; // standing or sitting (a hinge too): any side reads
    for (const view of Object.keys(PRESETS)) {
      const { az, el } = viewOf(e.id, view), a = (az * Math.PI) / 180, b = (el * Math.PI) / 180;
      const toCamera = v([Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]), headward = toCamera.dot(v([along.x, 0, along.z]).normalize());
      assert.ok(headward > -0.72 && headward < 0.9, `${e.id} ${view}: ${headward.toFixed(2)}`);
      checked++;
    }
  }
  assert.ok(checked >= 24, `${checked} views of lying moves`);
});

test('every move has its two small pictures (node tools/render_moves.mjs)', () => {
  let total = 0;
  for (const e of EXERCISES) for (const name of [`${e.id}.webp`, `${e.id}-poster.webp`]) {
    const { size } = statSync(new URL(`../web/img/moves/${name}`, import.meta.url));
    assert.ok(size > 500 && size < 30_000, `${name}: ${size} bytes`);
    total += size;
  }
  assert.ok(total < 600_000, `${total} bytes of pictures`);
});
