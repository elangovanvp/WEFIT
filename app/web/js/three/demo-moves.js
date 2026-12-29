// Every exercise as a loop of phases and a pose for each moment. No DOM: tests/exercises.test.mjs runs this.
// seq = [phase index, seconds, k from, k to, side]. pose(k, side) says where the body is.
// contacts(seg) names what rests on something during that part of the loop: [marker, height or { z }, tolerance, give].
import { B, solve } from './demo-rig.js';

const RAD = Math.PI / 180, sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD);
const mix = (a, b, k) => a + (b - a) * k;
const mix3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
/** Smooth curve through equally spaced key values, for moves with more than two key poses. */
function keys(list, k) {
  const n = list.length - 1, f = Math.min(n - 1e-9, Math.max(0, k * n)), i = Math.floor(f), u = f - i;
  const p = (j) => list[Math.max(0, Math.min(n, j))], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
}
const pair = (f) => [f(1, 0), f(-1, 1)]; // left, right

// Feet and arms used by many moves.
const flat = (s, x, z = 0, yaw = 7) => ({ foot: { at: [s * x, 0.075, z], yaw: s * yaw }, pole: [s * 0.15, 0, 1] });
const hips = (s) => ({ from: 'pelvis', at: [s * 0.2, 0.13, 0.02], pole: [s, 0, -0.45], dir: [-s * 0.35, -0.55, 0.65], back: [s, 0.3, 0.2] });
const hang = (s, out = 0.045, fwd = 0.02) => ({ from: 'drop', at: [s * out, -0.535, fwd], pole: [s * 0.3, 0, -1] });
/** Straight arm swung forward from hanging (0) to level (90). */
const reach = (s, deg, out = 0.02) => ({ from: 'drop', at: [s * out, -0.535 * cos(deg), 0.535 * sin(deg)], pole: [s * 0.7, -0.6, -0.5] });

const STAND = [[0, 0.5, 0, 0], [1, 1.7, 0, 1], [2, 0.8, 1, 1], [3, 1.7, 1, 0]];
const PLANTED = [['heelL', 0], ['ballL', 0], ['heelR', 0], ['ballR', 0]];
const feet = () => PLANTED;
const alternate = (part) => [1, -1].flatMap((side) => part.map((p) => [...p, side]));

// ---- floor helpers ----
const tucked = (x, z) => ({ foot: { at: [x, 0, z], pivot: 'ball', pitch: 75 }, pole: [0, -1, 0] }); // on the toes
const kneeling = (s) => ({ foot: { at: [s * B.hipX, 0.047, -0.415], pitch: 170 }, knee: [s * B.hipX, 0.057, 0], pole: [0, -1, 0] });
const onHand = (s, x, y, z) => ({ at: [s * x, y, z], pole: [s * 0.55, 0.35, -1], dir: [0, 0, 1], back: [0, 1, 0] });
const HIP4 = 0.057 + B.thigh; // hip height on hands and knees
const ON_ALL_FOURS = [['kneeL', 0.057], ['kneeR', 0.057], ['ankleL', 0.047], ['ankleR', 0.047], ['palmL', 0], ['palmR', 0]];
/** A straight body from the toes to the shoulders, `deg` above the floor. */
function plankBody(toeZ, deg) {
  const ankle = [0.0, 0.075 * cos(75) + 0.11 * sin(75), toeZ + 0.075 * sin(75) - 0.11 * cos(75)];
  return { root: [0, ankle[1] + 0.849 * sin(deg), ankle[2] + 0.849 * cos(deg)], pr: [90 - deg], neck: [-8], head: [-6] };
}

function lunge(k, side) {
  const front = side > 0 ? 1 : -1, moving = -front; // side +1: the right foot steps back, the left stays
  const step = Math.min(1, k), low = Math.max(0, k - 1);
  const fixed = flat(front, 0.11, 0, 3);
  const free = step < 1
    ? { foot: { at: [moving * 0.11, 0.12 * Math.sin(Math.PI * step), mix(0.11, -0.74, step)], pivot: 'ball', pitch: 45 * step }, pole: [0, -0.2, 1] }
    : { foot: { at: [moving * 0.11, 0, -0.74], pivot: 'ball', pitch: mix(45, 56, low) }, pole: [0, -0.3, 1] };
  return {
    root: [0, k <= 1 ? mix(0.918, 0.83, step) : mix(0.83, 0.55, low), k <= 1 ? mix(0, -0.34, step) : mix(-0.34, -0.37, low)],
    pr: [mix(2, 4, step) + 6 * low], neck: [-3 - 3 * low],
    legs: front > 0 ? [fixed, free] : [free, fixed], arms: pair(hips),
  };
}

function seatedArms(k) {
  return pair((s) => ({ from: 'drop', at: mix3([s * 0.11, -0.005, 0.12], [s * 0.01, 0.537, 0.035], k), pole: [s, -0.75, 0.15], dir: [0, 1, 0], back: [0, 0, -1] }));
}

// ---- side plank: the right elbow stays put, the hips rise ----
function sidePlank(k) {
  const hy = mix(0.152, 0.382, k), deg = Math.asin((0.335 - hy) / Math.hypot(0.45, 0.19)) / RAD + Math.atan(0.19 / 0.45) / RAD;
  return {
    root: [0, hy, -0.45 * cos(deg) - 0.19 * sin(deg) - 0.05 * (1 - k)], pr: [90 - deg, 0, 0, 90], neck: [0, -4 * (1 - k)],
    legs: [
      { foot: { at: [0, 0.14, -1.222], pitch: 90, turn: 90 }, pole: [1, 0, 0] },
      { foot: { at: [0, 0.047, -1.268], pitch: 90, turn: 90 }, pole: [1, 0, 0] },
    ],
    arms: [
      { from: 'pelvis', at: [0.175, 0.09, 0.05], pole: [1, 0, -0.6], dir: [-0.3, -0.5, 0.7], back: [1, 0.3, 0] },
      { elbow: [0, 0.045, 0], at: [0.255, 0.035, 0], pole: [0, -1, 0], dir: [1, 0, 0], back: [0, 1, 0] },
    ],
  };
}

export const MOVES = {
  squat: {
    seq: STAND, contacts: feet,
    pose: (k) => ({
      root: [0, mix(0.918, 0.5, k), mix(0, -0.235, k)], pr: [mix(2, 36, k)], thorax: [-3 * k], neck: [-15 * k], head: [-10 * k],
      legs: pair((s) => flat(s, 0.17, 0, 13)), arms: pair((s) => reach(s, mix(4, 86, k))),
    }),
  },
  chair: {
    seq: [[0, 0.7, 0, 0], [1, 0.8, 0, 0.33], [2, 1.2, 0.33, 1], [3, 0.8, 1, 1], [4, 2.0, 1, 0]],
    props: [{ type: 'chair', at: [0, 0, 0] }], elev: 12,
    contacts: (seg) => (seg[2] === 0 && seg[3] === 0 ? [...PLANTED, ['seat', 0.45]] : PLANTED),
    pose: (k) => {
      const pitch = keys([3, 40, 30, 2], k);
      return {
        root: [0, keys([0.538, 0.555, 0.75, 0.918], k), keys([-0.06, 0.02, 0.24, 0.36], k)], pr: [pitch],
        neck: [-pitch * 0.4], head: [-pitch * 0.2],
        legs: pair((s) => flat(s, 0.14, 0.37, 6)), arms: pair((s) => reach(s, keys([52, 82, 72, 5], k))),
      };
    },
  },
  split: {
    seq: STAND,
    contacts: () => [['heelL', 0], ['ballL', 0], ['ballR', 0]],
    pose: (k) => ({
      root: [0, mix(0.832, 0.55, k), mix(-0.02, -0.04, k)], pr: [mix(3, 8, k)], neck: [-4 - 3 * k],
      legs: [flat(1, 0.11, 0.32, 2), { foot: { at: [-0.11, 0, -0.42], pivot: 'ball', pitch: mix(44, 54, k) }, pole: [0, -0.3, 1] }],
      arms: pair(hips),
    }),
  },
  'reverse-lunge': {
    seq: alternate([[0, 0.8, 0, 1], [1, 1.2, 1, 2], [2, 0.4, 2, 2], [3, 1.0, 2, 1], [4, 0.9, 1, 0]]),
    contacts: ([, , a, b, side]) => {
      const front = side > 0 ? 'L' : 'R', back = side > 0 ? 'R' : 'L';
      const list = [['heel' + front, 0], ['ball' + front, 0]];
      if (a >= 1 && b >= 1) list.push(['ball' + back, 0]);
      return list;
    },
    pose: lunge,
  },
  'hip-hinge': {
    seq: STAND, contacts: feet,
    pose: (k) => ({
      root: [0, mix(0.918, 0.842, k), mix(0, -0.225, k)], pr: [mix(2, 72, k)], thorax: [-3 * k], neck: [-8 * k], head: [-6 * k],
      legs: pair((s) => flat(s, 0.12, 0, 6)), arms: pair(hips),
    }),
  },
  'glute-bridge': {
    seq: [[0, 0.5, 0, 0], [1, 1.4, 0, 1], [2, 1.2, 1, 1], [3, 1.5, 1, 0]],
    elev: 14, props: [{ type: 'mat', z: 0.05, len: 1.75 }],
    contacts: () => [...PLANTED, ['back', 0], ['head', 0.11, 0.035, 0.025], ['palmL', 0], ['palmR', 0]],
    pose: (k) => {
      const lift = 29 * k, zs = -0.3, chin = Math.asin((0.015 + 0.07 * sin(lift)) / 0.145) / RAD; // the head stays down
      return {
        root: [0, 0.115 + 0.45 * sin(lift), zs + 0.45 * cos(lift)], pr: [-90 - lift], neck: [lift + chin], head: [0],
        legs: pair((s) => ({ ...flat(s, 0.13, zs + 0.8, 4), pole: [s * 0.05, 1, 0] })),
        arms: pair((s) => ({ at: [s * 0.27, 0.031, zs + 0.53], pole: [s, 0.1, 0], dir: [0, 0, 1], back: [0, 1, 0] })),
      };
    },
  },
  'wall-pushup': {
    seq: STAND, props: [{ type: 'wall', z: 0.792 }],
    views: { front: 180, side: -90, 'three-quarter': -128 },
    contacts: () => [...PLANTED, ['palmL', { z: 0.79 }], ['palmR', { z: 0.79 }]],
    pose: (k) => {
      const deg = mix(80, 67, k);
      return {
        root: [0, 0.075 + 0.849 * sin(deg), 0.849 * cos(deg)], pr: [90 - deg], neck: [-4], head: [-3],
        legs: pair((s) => flat(s, 0.11, 0, 4)),
        arms: pair((s) => ({ at: [s * 0.25, 1.3, 0.76], pole: [s * 0.7, -1, -0.3], dir: [0, 1, 0], back: [0, 0, -1] })),
      };
    },
  },
  'incline-pushup': {
    seq: STAND, props: [{ type: 'chair', at: [0, 0, 0.03], yaw: 180, low: true }],
    contacts: () => [['ballL', 0], ['ballR', 0], ['palmL', 0.45], ['palmR', 0.45]],
    pose: (k) => ({
      ...plankBody(-1.19, mix(40, 28, k)),
      legs: pair((s) => tucked(s * 0.1, -1.19)),
      arms: pair((s) => ({ ...onHand(s, 0.22, 0.48, -0.18), pole: [s * 0.55, 0.1, -1] })),
    }),
  },
  pushup: {
    seq: STAND, elev: 14, props: [{ type: 'mat', z: -0.55, len: 1.75 }],
    contacts: () => [['ballL', 0], ['ballR', 0], ['palmL', 0], ['palmR', 0]],
    pose: (k) => ({
      ...plankBody(-1.25, mix(19.8, 4, k)),
      legs: pair((s) => tucked(s * 0.1, -1.25)),
      arms: pair((s) => onHand(s, 0.25, 0.031, 0.02)),
    }),
  },
  seated: {
    seq: [[0, 0.6, 0, 0], [1, 1.5, 0, 1], [2, 0.7, 1, 1], [3, 1.6, 1, 0]],
    props: [{ type: 'chair', at: [0, 0, 0] }], elev: 12,
    contacts: () => [...PLANTED, ['seat', 0.45]],
    pose: (k) => ({
      root: [0, 0.54, -0.055], pr: [1], thorax: [-3 * k], neck: [-2],
      legs: pair((s) => flat(s, 0.15, 0.37, 7)), arms: seatedArms(k),
    }),
  },
  'bottle-press': {
    seq: [[0, 0.5, 0, 0], [1, 1.5, 0, 1], [2, 0.6, 1, 1], [3, 1.6, 1, 0]],
    props: [{ type: 'bottles' }],
    contacts: feet,
    pose: (k) => ({
      root: [0, 0.915, 0], pr: [1], thorax: [-2 * k], neck: [-2],
      legs: pair((s) => flat(s, 0.13, 0, 8)), arms: seatedArms(k),
    }),
  },
  'bottle-row': {
    seq: [[0, 0.5, 0, 0], [1, 1.2, 0, 1], [2, 0.7, 1, 1], [3, 1.5, 1, 0]],
    props: [{ type: 'bottles' }],
    contacts: feet,
    pose: (k) => ({
      root: [0, 0.846, -0.19], pr: [56], thorax: [-5 * k], neck: [-14], head: [-8],
      legs: pair((s) => flat(s, 0.13, 0, 7)),
      arms: pair((s) => ({ from: 'chest', at: mix3([s * 0.04, -0.3, 0.44], [s * 0.07, -0.31, 0.04], k), pole: [s * 0.35, 0.1, -1] })),
    }),
  },
  'band-row': {
    seq: [[0, 0.5, 0, 0], [1, 1.3, 0, 1], [2, 0.8, 1, 1], [3, 1.6, 1, 0]],
    elev: 16, props: [{ type: 'mat', z: 0.35, len: 1.35 }, { type: 'band', at: [[0.13, 0.11, 0.888], [-0.13, 0.11, 0.888]] }],
    contacts: () => [['seat', 0], ['ankleL', 0.085], ['ankleR', 0.085]],
    pose: (k) => ({
      root: [0, 0.1, 0], pr: [mix(3, -4, k)], thorax: [mix(3, -5, k)], neck: [-2],
      legs: pair((s) => ({ foot: { at: [s * 0.1, 0.085, 0.8], pitch: -78 }, pole: [0, 1, 0] })),
      arms: pair((s) => ({ from: 'chest', at: mix3([s * 0.03, -0.14, 0.51], [s * 0.07, -0.27, 0.07], k), pole: [s * 0.45, -0.1, -1], back: [s, 0, 0] })),
    }),
  },
  'back-extension': {
    seq: [[0, 0.7, 0, 0], [1, 1.4, 0, 1], [2, 1.0, 1, 1], [3, 1.6, 1, 0]],
    elev: 16, props: [{ type: 'mat', z: -0.1, len: 1.9 }],
    contacts: () => [['belly', 0, 0.035], ['ankleL', 0.047], ['ankleR', 0.047]],
    pose: (k) => ({
      root: [0, 0.11, 0], pr: [90], lumbar: [-11 * k], thorax: [-15 * k], neck: [-9 - 2 * k], head: [-3],
      legs: pair((s) => ({ foot: { at: [s * 0.1, 0.047, -0.843], pitch: 170 }, pole: [0, -1, 0] })),
      arms: pair((s) => ({ from: 'chest', at: [s * mix(0.08, 0.06, k), -0.525, mix(0.03, -0.08, k)], pole: [s, 0, -0.4], dir: [0, -1, 0], back: [s * 0.3, 0, -1] })),
    }),
  },
  'calf-raise': {
    seq: [[0, 0.5, 0, 0], [1, 1.1, 0, 1], [2, 0.8, 1, 1], [3, 1.4, 1, 0]],
    contacts: () => [['ballL', 0], ['ballR', 0]],
    pose: (k) => {
      const pitch = 47 * k, ay = 0.075 * cos(pitch) + 0.11 * sin(pitch), az = 0.11 + 0.075 * sin(pitch) - 0.11 * cos(pitch);
      return {
        root: [0, ay + 0.846, az - 0.004], pr: [1], neck: [-2],
        legs: pair((s) => ({ foot: { at: [s * 0.09, 0, 0.11], pivot: 'ball', pitch }, pole: [s * 0.05, 0, 1] })),
        arms: pair(hips),
      };
    },
  },
  'front-plank': {
    seq: [[0, 0.8, 0, 0], [1, 1.3, 0, 1], [2, 3.0, 1, 1], [3, 1.3, 1, 0]],
    elev: 14, props: [{ type: 'mat', z: -0.55, len: 1.75 }],
    contacts: (seg) => {
      const list = [['ballL', 0], ['ballR', 0], ['elbowL', 0.046, 0.012], ['elbowR', 0.046, 0.012], ['wristL', 0.035, 0.012], ['wristR', 0.035, 0.012]];
      if (seg[2] === 0 && seg[3] === 0) list.push(['kneeL', 0.06, 0.012], ['kneeR', 0.06, 0.012]);
      return list;
    },
    pose: (k) => {
      const za = -1.327 + 0.044, deg = mix(18.2, 9.3, k), knee = [0, mix(0.06, 0.194, k), za + 0.415];
      return {
        root: [0, knee[1] + B.thigh * sin(deg), knee[2] + B.thigh * cos(deg)], pr: [90 - deg], neck: [-7], head: [-5],
        legs: pair((s) => ({ ...tucked(s * 0.1, -1.327), knee: [s * 0.098, knee[1], knee[2]] })),
        arms: pair((s) => ({ elbow: [s * 0.19, 0.046, 0], at: [s * 0.15, 0.035, 0.252], pole: [0, -1, 0], dir: [0, 0, 1], back: [0, 1, 0] })),
      };
    },
  },
  'side-plank': {
    seq: [[0, 0.8, 0, 0], [1, 1.3, 0, 1], [2, 2.6, 1, 1], [3, 1.3, 1, 0]],
    elev: 12, yaw: 180, props: [{ type: 'mat', z: -0.62, len: 1.75 }],
    contacts: () => [['elbowR', 0.046, 0.012], ['wristR', 0.035, 0.012], ['ankleR', 0.047]],
    pose: sidePlank,
  },
  'bird-dog': {
    seq: alternate([[0, 1.4, 0, 1], [1, 1.0, 1, 1], [2, 1.3, 1, 0]]),
    elev: 16, props: [{ type: 'mat', z: 0.05, len: 1.4 }],
    contacts: ([, , , , side]) => (side > 0 ? [['kneeR', 0.057], ['ankleR', 0.047], ['palmL', 0]] : [['kneeL', 0.057], ['ankleL', 0.047], ['palmR', 0]]),
    pose: (k, side) => {
      // side +1: right arm and left leg reach
      const legs = [kneeling(1), kneeling(-1)], arms = pair((s) => onHand(s, 0.19, 0.031, 0.445));
      const l = side > 0 ? 0 : 1, a = 1 - l, s = l === 0 ? 1 : -1;
      const hip = 90 * k, knee = 90 * (1 - k), x = s * B.hipX;
      const kp = [x, HIP4 - B.thigh * cos(hip), -B.thigh * sin(hip)];
      legs[l] = { knee: kp, foot: { at: [x, kp[1] - B.shin * cos(hip + knee) - 0.01 * (1 - k), kp[2] - B.shin * sin(hip + knee)], pitch: mix(170, 98, k) }, pole: [0, -1, 0] };
      const deg = 92 * k;
      if (k > 0) arms[a] = { from: 'drop', at: [0, -0.538 * cos(deg), 0.538 * sin(deg)], pole: [-s, 0.2, -0.6], dir: [0, 0, 1], back: [-s * k, 1 - k, 0] };
      return { root: [0, HIP4, 0], pr: [79.4], neck: [-6], head: [-4], legs, arms };
    },
  },
  'dead-bug': {
    seq: alternate([[0, 1.5, 0, 1], [1, 0.7, 1, 1], [2, 1.3, 1, 0]]),
    elev: 24, props: [{ type: 'mat', z: -0.15, len: 1.9 }],
    contacts: () => [['sacrum', 0], ['back', 0], ['head', 0.11, 0.035]],
    pose: (k, side) => {
      const table = (s) => ({ foot: { at: [s * 0.1, 0.55, 0.42], pitch: -72 }, pole: [0, 1, -1] });
      const up = (s) => ({ from: 'drop', at: [s * 0.01, 0.538, 0], pole: [s, 0, -0.3], dir: [0, 1, 0], back: [0, 0, -1] });
      const legs = [table(1), table(-1)], arms = [up(1), up(-1)];
      const l = side > 0 ? 0 : 1, a = 1 - l, s = l === 0 ? 1 : -1, deg = 82 * k;
      legs[l] = { foot: { at: mix3([s * 0.1, 0.55, 0.42], [s * 0.1, 0.19, 0.82], k), pitch: mix(-72, -55, k) }, pole: [0, 1, -1] };
      arms[a] = { from: 'drop', at: [-s * 0.01, 0.538 * cos(deg), -0.538 * sin(deg)], pole: [-s, 0, -0.3], dir: [0, cos(deg), -sin(deg)], back: [0, -sin(deg), -cos(deg)] };
      return { root: [0, 0.11, 0], pr: [-90], neck: [7], legs, arms };
    },
  },
  march: {
    seq: alternate([[0, 0.55, 0, 1], [1, 0.55, 1, 0], [1, 0.08, 0, 0]]),
    contacts: ([, , a, b, side]) => {
      const stay = side > 0 ? 'R' : 'L', list = [['heel' + stay, 0], ['ball' + stay, 0]];
      return a === 0 && b === 0 ? PLANTED : list;
    },
    pose: (k, side) => {
      const lift = side > 0 ? 0 : 1; // side +1: the left knee comes up
      const legs = pair((s, i) => (i === lift && k > 0
        ? { foot: { at: [s * 0.11, 0.075 + 0.34 * k, 0.17 * k], yaw: s * 5, pitch: 28 * k }, pole: [0, 0, 1] }
        : flat(s, 0.11, 0, 5)));
      const arms = pair((s, i) => (i !== lift
        ? { from: 'drop', at: [s * 0.04, mix(-0.525, -0.34, k), mix(0.04, 0.27, k)], pole: [s * 0.3, -0.2, -1] }
        : { from: 'drop', at: [s * 0.05, mix(-0.525, -0.47, k), mix(0.04, -0.17, k)], pole: [s * 0.3, 0, -1] }));
      return { root: [(side > 0 ? -1 : 1) * 0.018 * k, 0.918 + 0.004 * k, 0], pr: [2], thorax: [0, 0, side * 5 * k], neck: [0, 0, -side * 5 * k], legs, arms };
    },
  },
  'step-jack': {
    seq: alternate([[0, 1.0, 0, 1], [0, 0.12, 1, 1], [1, 1.0, 1, 0], [1, 0.08, 0, 0]]),
    contacts: ([, , a, b, side]) => {
      const stay = side > 0 ? 'R' : 'L', go = side > 0 ? 'L' : 'R', list = [['heel' + stay, 0], ['ball' + stay, 0]];
      if (a === b) list.push(['heel' + go, 0], ['ball' + go, 0]);
      return list;
    },
    pose: (k, side) => {
      const out = side > 0 ? 0 : 1, deg = 6 + 156 * k;
      const legs = pair((s, i) => (i === out
        ? { foot: { at: [s * mix(0.11, 0.42, k), 0.075 + 0.07 * Math.sin(Math.PI * k), 0], yaw: s * mix(7, 14, k) }, pole: [s * 0.2, 0, 1] }
        : flat(s, 0.11, 0, 7)));
      const arms = pair((s) => ({ from: 'drop', at: [s * 0.535 * sin(deg), -0.535 * cos(deg), 0.03], pole: [s * 0.2, 0, -1] }));
      return { root: [side * 0.145 * k, 0.918 - 0.035 * k, 0], pr: [2], legs, arms };
    },
  },
  'cat-cow': {
    seq: [[0, 2.2, -1, 1], [1, 0.8, 1, 1], [2, 2.2, 1, -1], [3, 0.8, -1, -1]],
    elev: 14, props: [{ type: 'mat', z: 0.05, len: 1.4 }],
    contacts: () => ON_ALL_FOURS,
    pose: (k) => {
      const cat = Math.max(0, k), cow = Math.max(0, -k);
      const spec = {
        root: [0, HIP4, 0], lumbar: [23 * cat - 15 * cow], thorax: [27 * cat - 12 * cow], neck: [24 * cat - 22 * cow - 4], head: [14 * cat - 12 * cow],
        legs: [kneeling(1), kneeling(-1)],
        arms: pair((s) => ({ ...onHand(s, 0.19, 0.031, 0.43), pole: [s * 0.6, 0, -1] })),
      };
      // tilt the pelvis until the shoulders sit one arm above the floor, however the back is curved
      let lo = 25, hi = 150;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;
        if (solve({ ...spec, pr: [mid] }).sides[0].shoulder.y > 0.562) lo = mid; else hi = mid;
      }
      return { ...spec, pr: [(lo + hi) / 2] };
    },
  },
};

// ---- where to look from ----
// "Front", "Side" and "Angle" follow the standing figure unless a move says otherwise: a lying body seen from
// "the front" is a pair of soles. `az` turns round the figure (0 looks along -Z), `el` looks down, both in degrees.
// `thumb` is the angle of the small still picture (tools/render_moves.mjs).
export const PRESETS = { front: 0, side: -90, 'three-quarter': -42 };
const see = (az, el) => ({ az, el });
const CAMERA = {
  squat: { thumb: see(-55, 10) },
  chair: { thumb: see(-60, 12) },
  split: { thumb: see(-66, 10) },
  'reverse-lunge': { thumb: see(-66, 10) },
  'hip-hinge': { thumb: see(-70, 10) },
  'glute-bridge': { views: { front: see(145, 30), 'three-quarter': see(-62, 24) }, thumb: see(-70, 20) },
  'wall-pushup': { thumb: see(-102, 10) },
  'incline-pushup': { views: { front: see(55, 20) }, thumb: see(-70, 14) },
  pushup: { views: { front: see(45, 34) }, thumb: see(-66, 22) },
  seated: { thumb: see(-34, 12) },
  'bottle-press': { thumb: see(-28, 9) },
  'bottle-row': { thumb: see(-66, 12) },
  'band-row': { views: { front: see(18, 22) }, thumb: see(-60, 22) },
  'back-extension': { views: { front: see(45, 34) }, thumb: see(-66, 26) },
  'calf-raise': { thumb: see(-70, 8) },
  'front-plank': { views: { front: see(45, 34) }, thumb: see(-66, 22) },
  // chest on; down the line of the body from the head; and in between, a little from above
  'side-plank': { views: { front: see(90, 8), side: see(25, 30), 'three-quarter': see(115, 28) }, thumb: see(112, 20) },
  'bird-dog': { views: { front: see(45, 34) }, thumb: see(-70, 22) },
  'dead-bug': { views: { front: see(135, 38) }, thumb: see(-55, 32) },
  march: { thumb: see(-52, 8) },
  'step-jack': { thumb: see(-18, 10) },
  'cat-cow': { views: { front: see(55, 24) }, thumb: see(-68, 20) },
};
for (const [id, camera] of Object.entries(CAMERA)) Object.assign(MOVES[id], camera);
/** The camera of one preset for one move. */
export function viewOf(id, name) {
  const m = MOVES[id], own = m.views?.[name];
  return { az: (typeof own === 'number' ? own : own?.az) ?? PRESETS[name] + (m.yaw ?? 0), el: own?.el ?? m.elev ?? 9 };
}

// ---- time ----
const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10); // still at both ends
export const duration = (id) => MOVES[id].seq.reduce((n, s) => n + s[1], 0);
/** t in 0..1 of one loop -> which part, and how far the body is (k). */
export function moment(id, t) {
  const { seq } = MOVES[id], total = duration(id);
  let left = (((t % 1) + 1) % 1) * total, i = 0;
  while (i < seq.length - 1 && left >= seq[i][1]) left -= seq[i++][1];
  const seg = seq[i], [phase, secs, a, b, side = 1] = seg;
  return { seg, index: phase, k: a + (b - a) * ease(Math.min(1, left / secs)), side };
}
/** The solved body at one moment of the loop. */
export function poseAt(id, t) {
  const m = moment(id, t), spec = MOVES[id].pose(m.k, m.side);
  return { ...m, body: solve(spec), t };
}
/** Three telling moments of a move: the start, half way, and the far end. For stills. */
export function stills(id) {
  const N = 600, ks = Array.from({ length: N }, (_, i) => moment(id, i / N).k);
  const top = Math.max(...ks), low = ks[0];
  const first = ks.findIndex((k) => k > top - 1e-3);
  let last = first;
  while (last + 1 < N && ks[last + 1] > top - 1e-3) last++;
  const mid = ks.findIndex((k) => k >= (low + top) / 2);
  return [0, mid / N, (first + last) / 2 / N];
}
