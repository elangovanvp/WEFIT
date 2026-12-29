// The mannequin's skeleton. Pure maths, no DOM: the viewer draws what this returns and the node tests check it.
// Metres. +Y up, +Z is where a standing body faces, +X is the body's LEFT.
// Planted hands and feet are given as targets and the joints between are solved, so a contact cannot slide.
import * as THREE from '../../vendor/three.module.js';
const { Vector3, Quaternion, Matrix4 } = THREE;

export const B = { hipX: 0.095, thigh: 0.43, shin: 0.42, upper: 0.29, fore: 0.255, shoulderS: 0.45, shoulderX: 0.19, neckS: 0.52 };
export const PIVOT = { ankle: [0, 0, 0], heel: [0, -0.075, -0.045], ball: [0, -0.075, 0.11] };
export const TOE = 0.065; // ball to toe tip

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
export const v = (a) => new Vector3(a[0], a[1], a[2]);
const about = (axis, deg) => new Quaternion().setFromAxisAngle(axis, (deg * Math.PI) / 180);
/** Orientation from degrees: turn about the body's own long axis, then roll, pitch (forward lean), yaw. */
export const orient = (pitch = 0, yaw = 0, roll = 0, turn = 0) => about(Y, yaw).multiply(about(X, pitch)).multiply(about(Z, roll)).multiply(about(Y, turn));
const bend = ([flex = 0, side = 0, twist = 0] = []) => about(X, flex).multiply(about(Z, side)).multiply(about(Y, twist));
export const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };

// The spine is a smooth curve: rigid pelvis, a bend at the waist, a bend at the ribs.
function spine(root, qp, lumbar, thorax) {
  const qw = qp.clone().multiply(bend(lumbar)), qc = qw.clone().multiply(bend(thorax));
  const quat = (s) => (s <= 0.175 ? qp.clone().slerp(qw, smooth(0.01, 0.17, s)) : qw.clone().slerp(qc, smooth(0.18, 0.36, s)));
  const STEP = 0.01, N = 56, pts = [root.clone()];
  for (let i = 1; i <= N; i++) pts.push(new Vector3(0, STEP, 0).applyQuaternion(quat((i - 0.5) * STEP)).add(pts[i - 1]));
  return (s) => {
    if (s <= 0) return { p: new Vector3(0, s, 0).applyQuaternion(qp).add(root), q: qp.clone() };
    const f = Math.min(N - 1e-6, s / STEP), i = Math.floor(f);
    return { p: pts[i].clone().lerp(pts[i + 1], f - i), q: quat(s) };
  };
}

// Two bones from A to the target. The middle joint bulges toward `pole`.
function twoBone(A, target, a, b, pole) {
  const dir = target.clone().sub(A), d = Math.min((a + b) * 0.9995, Math.max(Math.abs(a - b) + 0.02, dir.length()));
  dir.normalize();
  let perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (perp.lengthSq() < 1e-6) perp = Math.abs(dir.y) < 0.9 ? Y.clone().addScaledVector(dir, -dir.y) : Z.clone().addScaledVector(dir, -dir.z);
  perp.normalize();
  const cos = (a * a + d * d - b * b) / (2 * a * d), h = a * Math.sqrt(Math.max(0, 1 - cos * cos));
  return { mid: A.clone().addScaledVector(dir, a * cos).addScaledVector(perp, h), end: A.clone().addScaledVector(dir, d), perp, dir };
}
// The middle joint is planted (a knee or elbow on the floor): the bones point at the given places.
function planted(A, midAt, endAt, a, b, pole) {
  const mid = midAt.clone().sub(A).setLength(a).add(A), end = endAt.clone().sub(mid).setLength(b).add(mid);
  const dir = end.clone().sub(A).normalize(), off = mid.clone().sub(A);
  let perp = off.addScaledVector(dir, -off.dot(dir));
  if (perp.length() < 0.01) perp = pole.clone().addScaledVector(dir, -pole.dot(dir));
  perp.normalize();
  return { mid, end, perp, dir };
}
const basis = (x, y, z) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
/** A limb bone's frame: -Y runs down the bone, +Z is the body's front side of the limb. */
function boneFrame(from, to, normal, frontSign) {
  const e = to.clone().sub(from).normalize(), z = e.clone().cross(normal).multiplyScalar(frontSign).normalize(), y = e.negate();
  return basis(y.clone().cross(z), y, z);
}

/** spec -> every joint, bone orientation and contact point. */
export function solve(spec) {
  const root = v(spec.root), qp = orient(...(spec.pr ?? [])), at = spine(root, qp, spec.lumbar, spec.thorax), chest = at(B.shoulderS);
  const neck = at(B.neckS), nq = neck.q.clone().multiply(bend(spec.neck)), base = new Vector3(0, 0.075, 0).applyQuaternion(nq).add(neck.p);
  const hq = nq.clone().multiply(bend(spec.head)), head = new Vector3(0, 0.07, 0.012).applyQuaternion(hq).add(base);
  const out = { root, qp, at, neck: neck.p, neckQ: nq, headBase: base, head, headQ: hq, chestQ: chest.q, sides: [] };
  const m = (out.markers = { pelvis: root, head });
  const surface = (s, z) => { const f = at(s); return new Vector3(0, 0, z).applyQuaternion(f.q).add(f.p); };
  m.back = at(B.shoulderS).p.clone(); m.back.y -= 0.108; // underside, for lying on the back
  m.seat = root.clone(); m.seat.y -= 0.09; // underside, for sitting
  m.sacrum = root.clone(); m.sacrum.y -= 0.11; // underside of the pelvis, for lying
  m.belly = surface(0, 0.092);

  for (const [i, sign, n] of [[0, 1, 'L'], [1, -1, 'R']]) {
    const s = {}, leg = spec.legs[i], arm = spec.arms[i];
    // leg
    s.hip = new Vector3(sign * B.hipX, 0, 0).applyQuaternion(qp).add(root);
    const foot = leg.foot, fq = orient(foot.pitch, foot.yaw, foot.roll, foot.turn);
    const ankleAt = v(foot.at).sub(v(PIVOT[foot.pivot ?? 'ankle']).applyQuaternion(fq));
    const kneePole = v(leg.pole ?? [0, 0, 1]);
    const l = leg.knee ? planted(s.hip, v(leg.knee), ankleAt, B.thigh, B.shin, kneePole) : twoBone(s.hip, ankleAt, B.thigh, B.shin, kneePole);
    s.knee = l.mid; s.ankle = l.end; s.kneeOut = l.perp;
    const ln = l.perp.clone().cross(l.dir).normalize();
    s.thighQ = boneFrame(s.hip, s.knee, ln, 1); s.shinQ = boneFrame(s.knee, s.ankle, ln, 1);
    s.footQ = fq; s.footMiss = l.end.distanceTo(ankleAt);
    s.toeQ = foot.pivot === 'ball' ? orient(0, foot.yaw, 0, foot.turn) : fq; // toes stay flat when the heel lifts
    s.heel = v(PIVOT.heel).applyQuaternion(fq).add(s.ankle);
    s.ball = v(PIVOT.ball).applyQuaternion(fq).add(s.ankle);
    s.toe = new Vector3(0, 0, TOE).applyQuaternion(s.toeQ).add(s.ball);
    // arm
    s.shoulder = new Vector3(sign * B.shoulderX, 0, -0.005).applyQuaternion(chest.q).add(chest.p);
    const from = arm.from ?? 'world';
    const o = from === 'world' ? new Vector3() : from === 'pelvis' ? root : s.shoulder;
    const q = from === 'chest' ? chest.q : from === 'pelvis' ? qp : new Quaternion();
    const place = (a) => v(a).applyQuaternion(q).add(o), turnd = (a) => v(a).applyQuaternion(q);
    const target = place(arm.at), elbowPole = turnd(arm.pole ?? [sign * 0.4, 0, -1]);
    const a = arm.elbow ? planted(s.shoulder, place(arm.elbow), target, B.upper, B.fore, elbowPole) : twoBone(s.shoulder, target, B.upper, B.fore, elbowPole);
    s.elbow = a.mid; s.wrist = a.end; s.elbowOut = a.perp; s.handMiss = a.end.distanceTo(target);
    const an = a.perp.clone().cross(a.dir).normalize();
    s.upperQ = boneFrame(s.shoulder, s.elbow, an, -1); s.foreQ = boneFrame(s.elbow, s.wrist, an, -1);
    // hand: +Z runs along the fingers, +Y is the back of the hand
    const fingers = arm.dir ? turnd(arm.dir).normalize() : s.wrist.clone().sub(s.elbow).normalize();
    const back = arm.back ? turnd(arm.back) : new Vector3(sign, 0, 0).applyQuaternion(chest.q);
    back.addScaledVector(fingers, -back.dot(fingers));
    if (back.lengthSq() < 1e-4) back.copy(Z).addScaledVector(fingers, -fingers.z);
    back.normalize();
    s.handQ = basis(back.clone().cross(fingers), back, fingers);
    s.palm = s.wrist.clone().addScaledVector(fingers, 0.06).addScaledVector(back, -0.03);
    for (const k of ['hip', 'knee', 'ankle', 'heel', 'ball', 'toe', 'shoulder', 'elbow', 'wrist', 'palm']) m[k + n] = s[k];
    out.sides.push(s);
  }
  return out;
}
