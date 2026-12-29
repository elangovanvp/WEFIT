// The figure, built here from rings: no model files. A warm ivory athlete in a slate top and shorts.
// Each arm and leg is one skin that bends at the joint, so there are no balls or seams at knees and elbows.
// The head is one smooth egg: hair, a lilac headband and a bun at the back show which way it faces.
// A lilac wristband marks the LEFT side. Working muscles glow jade.
import { THREE } from './stage3d.js';
import { B, smooth } from './demo-rig.js';

const IVORY = 0xf1e7d8, TOP = 0x938cb0, SHORTS = 0x666880, SHOE = 0x9b96b2, HAIR = 0x4a3d46, LILAC = 0xb7a8e3, JADE = 0x7fd1ae;
const lerp = (a, b, k) => a + (b - a) * k;
const V = () => new THREE.Vector3();

export function skin(uniforms, roughness = 0.55) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness, metalness: 0.02 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uJade = uniforms.uJade; shader.uniforms.uPulse = uniforms.uPulse;
    shader.vertexShader = 'attribute float glow;\nvarying float vGlow;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    shader.fragmentShader = 'uniform vec3 uJade;\nuniform float uPulse;\nvarying float vGlow;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uJade * 0.72, clamp(vGlow, 0.0, 1.0) * 0.9);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uJade * vGlow * vGlow * 0.2 * uPulse;');
  };
  m.customProgramCacheKey = () => 'wefit-figure';
  return m;
}

/** One colour, or one per vertex, plus an empty glow channel. */
function paint(g, colour) {
  const n = g.attributes.position.count, out = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) c.set(typeof colour === 'function' ? colour(i) : colour).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  if (!g.attributes.glow) g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}

// ---- lofts: rings joined into a closed skin ----
function ringsGeometry(n, seg, point) {
  const pos = new Float32Array(n * seg * 3), index = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) {
    point(i, (j / seg) * Math.PI * 2).toArray(pos, (i * seg + j) * 3);
    if (i === n - 1) continue;
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    index.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const se = (v, p) => Math.sign(v) * Math.abs(v) ** p;
// Smooth values between control rows [at, a, b, ...]
function sample(rows, x) {
  let i = 0;
  while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
  const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)];
  const u = Math.min(1, Math.max(0, (x - b[0]) / (c[0] - b[0])));
  return b.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u));
}

/** A tapered tube hanging from y=0 to y=-len, both ends rounded. rows = [u 0..1, radius x, radius z, z offset]. */
function tube(len, rows) {
  const full = rows.map(([u, rx, rz, cz = 0]) => [u, rx, rz, cz]);
  const CAP = 6, BODY = 14, SEG = 24, r0 = rows[0][1], r1 = rows.at(-1)[1];
  const profile = [];
  for (let i = 0; i < CAP; i++) { const a = (i / CAP) * (Math.PI / 2); profile.push([0, Math.cos(a) * r0 * 0.7, Math.max(0.02, Math.sin(a))]); }
  for (let i = 0; i <= BODY; i++) profile.push([i / BODY, -(i / BODY) * len, 1]);
  for (let i = CAP - 1; i >= 0; i--) { const a = (i / CAP) * (Math.PI / 2); profile.push([1, -len - Math.cos(a) * r1 * 0.7, Math.max(0.02, Math.sin(a))]); }
  return ringsGeometry(profile.length, SEG, (i, a) => {
    const [u, y, s] = profile[i], [, rx, rz, cz] = sample(full, u);
    return new THREE.Vector3(Math.sin(a) * rx * s, y, cz + Math.cos(a) * rz * s);
  });
}

/**
 * An arm or a leg as ONE skin: two bones and the soft bend between them.
 * `upper` and `lower` are { len, rows, masks, colour(u) }; `edges` are places (metres down the limb) where the colour changes.
 */
function limb(upper, lower, { bend = 0.075, edges = [], cap = 0.75 } = {}) {
  const SEG = 28, CAP = 7, total = upper.len + lower.len, rowsOf = (l) => l.rows.map(([u, rx, rz, cz = 0]) => [u, rx, rz, cz]);
  const A = rowsOf(upper), Bz = rowsOf(lower);
  const at = [];
  for (let i = 0; i <= 40; i++) at.push((i / 40) * total);
  for (let i = -8; i <= 8; i++) at.push(upper.len + (i / 8) * bend); // more rings where it bends
  for (const e of edges) at.push(e - 0.0015, e + 0.0015);
  at.sort((a, b) => a - b);
  // a ring: [distance down the limb, shrink of the rounded end, extra distance beyond the end]
  const rings = [];
  const r0 = A[0][1], r1 = Bz.at(-1)[1];
  for (let i = 0; i < CAP; i++) { const a = (i / CAP) * (Math.PI / 2); rings.push([0, Math.max(0.02, Math.sin(a)), -Math.cos(a) * r0 * cap]); }
  for (const s of at) if (!rings.length || s - rings.at(-1)[0] > 0.0012 || rings.at(-1)[2] !== 0) rings.push([s, 1, 0]);
  for (let i = CAP - 1; i >= 0; i--) { const a = (i / CAP) * (Math.PI / 2); rings.push([total, Math.max(0.02, Math.sin(a)), Math.cos(a) * r1 * cap]); }
  const parts = rings.map(([s]) => (s <= upper.len ? [upper, A, s / upper.len, 0] : [lower, Bz, (s - upper.len) / lower.len, 1]));
  const shape = rings.map(([, shrink], i) => {
    const [, rows, u] = parts[i], [, rx, rz, cz] = sample(rows, u);
    return Array.from({ length: SEG }, (_, j) => { const a = (j / SEG) * Math.PI * 2; return [Math.sin(a) * rx * shrink, cz + Math.cos(a) * rz * shrink, Math.sin(a), Math.cos(a)]; });
  });
  const g = ringsGeometry(rings.length, SEG, () => V());
  paint(g, (i) => { const [part, , u] = parts[Math.floor(i / SEG)]; return part.colour ? part.colour(u) : IVORY; });
  const meta = [];
  shape.forEach((ring, i) => { for (const p of ring) meta.push([parts[i][2], p[2], p[3], parts[i][3]]); });
  g.userData = { meta, masks: join(upper.masks, lower.masks) };

  const pos = g.attributes.position, Q = new THREE.Quaternion(), O = V(), D = V(), E = V(), N = V(), P = V(), C = V(), T = V(), K = V();
  /** `root` and `joint` are where the two bones start; the quaternions are their frames (-Y runs down the bone). */
  g.userData.pose = (root, joint, qa, qb) => {
    D.set(0, -1, 0).applyQuaternion(qa); E.set(0, -1, 0).applyQuaternion(qb);
    N.copy(D).add(E).normalize(); // the plane that halves the joint: neither half passes it on the inside of the bend
    K.copy(E).sub(D); const bent = K.length();
    if (bent > 1e-4) K.multiplyScalar(1 / bent);
    rings.forEach(([s, , beyond], i) => {
      const d = s + beyond - upper.len;
      if (d <= -bend) { C.copy(root).addScaledVector(D, d + upper.len); Q.copy(qa); } else if (d >= bend) { C.copy(joint).addScaledVector(E, d); Q.copy(qb); } else {
        const t = (d + bend) / (2 * bend);
        C.copy(joint).addScaledVector(D, -bend * (1 - t) * (1 - t)).addScaledVector(E, bend * t * t);
        Q.copy(qa).slerp(qb, smooth(0, 1, t));
      }
      for (let j = 0; j < SEG; j++) {
        const [x, z] = shape[i][j];
        P.set(x, 0, z).applyQuaternion(Q);
        const inner = bent > 1e-4 ? P.dot(K) : 0;
        P.add(C);
        if (inner > 0) {
          const past = O.copy(P).sub(joint).dot(N);
          if (parts[i][3] ? past < 0 : past > 0) P.addScaledVector(N, -past);
        }
        pos.setXYZ(i * SEG + j, P.x, P.y, P.z);
      }
    });
    pos.needsUpdate = true; g.computeVertexNormals();
  };
  return g;
}
/** The muscles of both halves in one table. meta = [u, side, front, half]. */
function join(a = {}, b = {}) {
  const out = {};
  for (const name of new Set([...Object.keys(a), ...Object.keys(b)])) out[name] = (u, x, z, half) => (half ? b[name]?.(u, x, z) : a[name]?.(u, x, z)) ?? 0;
  return out;
}

/** A surface of revolution-like shape from a function of direction: the head, its hair and its band. */
const EGG = (dir, grow = 1) => {
  const low = Math.max(0, -dir.y);
  return new THREE.Vector3(dir.x * 0.083 * (1 - 0.2 * low * low), dir.y * 0.112, dir.z * 0.094 * (1 - 0.08 * low * low) + 0.012 * low * low).multiplyScalar(grow);
};
const CROWN = new THREE.Vector3(0, 0.76, -0.65).normalize(); // hair grows from here
/** The part of the egg between two angles from the crown. */
function eggBand(from, to, grow, rows = 14, SEG = 44) {
  const side = new THREE.Vector3(1, 0, 0), over = CROWN.clone().cross(side).normalize(), dir = V();
  const g = ringsGeometry(rows, SEG, (i, a) => {
    const t = lerp(from, to, i / (rows - 1));
    dir.copy(CROWN).multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t) * Math.sin(a)).addScaledVector(over, Math.sin(t) * Math.cos(a)).normalize();
    return EGG(dir, grow);
  });
  g.index.array.reverse(); g.computeVertexNormals(); // face outwards
  return g;
}

// ---- muscles: where each one sits (u along the part, x side, z front) ----
const band = (u, a, b, soft = 0.1) => smooth(a - soft, a + soft, u) * (1 - smooth(b - soft, b + soft, u));
const front = (z, from = -0.1) => smooth(from, from + 0.55, z);
const behind = (z, from = -0.1) => front(-z, from);
const THIGH = { quads: (u, x, z) => band(u, 0.14, 0.86) * front(z), hamstrings: (u, x, z) => band(u, 0.22, 0.86) * behind(z), glutes: (u, x, z) => (1 - smooth(0.08, 0.3, u)) * behind(z), hips: (u, x, z) => (1 - smooth(0.12, 0.34, u)) * smooth(0.4, 0.9, Math.abs(x)) };
const SHIN = { calves: (u, x, z) => band(u, 0.08, 0.55) * behind(z, -0.2) };
const UPPER = { biceps: (u, x, z) => band(u, 0.25, 0.85) * front(z), triceps: (u, x, z) => band(u, 0.2, 0.85) * behind(z), shoulders: (u) => 1 - smooth(0.1, 0.32, u) };
// torso: s is metres up the spine
const TORSO = {
  chest: (s, x, z) => band(s, 0.31, 0.45, 0.03) * front(z, 0.1),
  core: (s, x, z) => band(s, 0.06, 0.28, 0.035) * front(z, -0.45),
  back: (s, x, z) => band(s, 0.17, 0.47, 0.04) * behind(z, 0.05),
  glutes: (s, x, z) => band(s, -0.07, 0.07, 0.025) * behind(z, -0.05),
  hips: (s, x) => band(s, -0.04, 0.09, 0.03) * smooth(0.55, 0.9, Math.abs(x)),
  shoulders: (s, x) => band(s, 0.43, 0.5, 0.02) * smooth(0.6, 0.9, Math.abs(x)),
};
// height s, half width, half depth, forward offset
const TRUNK = [[-0.088, 0.002, 0.002, -0.006], [-0.078, 0.06, 0.046, -0.008], [-0.048, 0.118, 0.08, -0.012], [0, 0.152, 0.095, -0.012], [0.065, 0.138, 0.091, -0.008], [0.14, 0.112, 0.076, 0.002], [0.22, 0.122, 0.084, 0.006], [0.3, 0.147, 0.1, 0.006], [0.38, 0.167, 0.104, 0.006], [0.443, 0.176, 0.092, -0.004], [0.49, 0.148, 0.068, -0.008], [0.522, 0.064, 0.052, -0.002], [0.545, 0.002, 0.002, 0]];
const WAIST = 0.085, NECKLINE = 0.468;

export function createBody() {
  const uniforms = { uJade: { value: new THREE.Color(JADE) }, uPulse: { value: 1 } };
  const matte = skin(uniforms), hair = skin(uniforms, 0.7), soft = skin(uniforms, 0.42);
  const group = new THREE.Group(), tagged = [];
  const add = (geometry, material = matte, parent = group) => {
    if (!geometry.attributes.color) paint(geometry, IVORY);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = false;
    parent.add(mesh);
    if (geometry.userData.masks) tagged.push(geometry);
    return mesh;
  };

  // trunk: one skin that bends with the spine
  const SEG = 40, heights = [];
  for (let i = 0; i < 50; i++) heights.push(lerp(TRUNK[0][0], TRUNK.at(-1)[0], i / 49));
  heights.push(WAIST - 0.0015, WAIST + 0.0015, NECKLINE - 0.0015, NECKLINE + 0.0015);
  heights.sort((a, b) => a - b);
  const NS = heights.length, rows = heights.map((s) => [s, ...sample(TRUNK, s).slice(1)]), meta = [];
  const shape = rows.map(([s, rx, rz, cz]) => Array.from({ length: SEG }, (_, j) => {
    const a = (j / SEG) * Math.PI * 2, sn = Math.sin(a), cs = Math.cos(a);
    meta.push([s, sn, cs]);
    let z = cz + se(cs, 0.85) * rz;
    const lobe = (at, wide) => Math.exp(-(((Math.abs(sn) - at) / wide) ** 2));
    if (cs < 0) z -= 0.009 * Math.exp(-(((s + 0.005) / 0.05) ** 2)) * lobe(0.45, 0.25); // seat
    if (cs < 0 && s > 0.05 && s < 0.48) z += 0.005 * Math.exp(-((sn / 0.12) ** 2)); // the line of the spine
    return [se(sn, 0.85) * rx, z];
  }));
  const trunkGeo = ringsGeometry(NS, SEG, (i, a) => { const j = Math.round((a / (Math.PI * 2)) * SEG) % SEG; return new THREE.Vector3(shape[i][j][0], rows[i][0], shape[i][j][1]); });
  // rings run bottom to top here, limbs top to bottom: flip the winding
  trunkGeo.index.array.reverse();
  paint(trunkGeo, (i) => { const s = rows[Math.floor(i / SEG)][0]; return s < WAIST ? SHORTS : s < NECKLINE ? TOP : IVORY; });
  trunkGeo.userData = { meta, masks: TORSO };
  add(trunkGeo);

  const neck = add(tube(0.1, [[0, 0.056, 0.053], [0.35, 0.043, 0.044], [1, 0.041, 0.043]]));
  const head = new THREE.Group(); group.add(head);
  add(eggBand(0, Math.PI, 1, 40), matte, head); // the head: one egg
  add(paint(eggBand(0, 1.43, 1.035), HAIR), hair, head);
  add(paint(eggBand(1.33, 1.5, 1.062, 5), LILAC), soft, head);
  const bun = new THREE.SphereGeometry(0.04, 24, 18); bun.scale(1.05, 0.98, 0.9);
  add(paint(bun, HAIR), hair, head).position.set(0, 0.028, -0.104);

  const sides = [1, -1].map((sign) => {
    const s = {};
    // leg: shorts to the middle of the thigh, a shoe cuff at the ankle
    s.leg = limb(
      { len: B.thigh, masks: THIGH, colour: (u) => (u < 0.4 ? SHORTS : IVORY), rows: [[0, 0.067, 0.073, -0.006], [0.2, 0.074, 0.077, -0.002], [0.5, 0.062, 0.066], [0.82, 0.049, 0.052], [1, 0.045, 0.047]] },
      { len: B.shin, masks: SHIN, colour: (u) => (u > 0.93 ? SHOE : IVORY), rows: [[0, 0.045, 0.047], [0.24, 0.05, 0.057, -0.008], [0.55, 0.039, 0.042, -0.004], [0.85, 0.029, 0.031], [1, 0.033, 0.036]] },
      { bend: 0.08, edges: [B.thigh * 0.4, B.thigh + B.shin * 0.93] },
    );
    add(s.leg);
    s.arm = limb(
      { len: B.upper, masks: UPPER, rows: [[0, 0.043, 0.047], [0.12, 0.047, 0.05], [0.3, 0.043, 0.046], [0.55, 0.039, 0.043], [0.85, 0.033, 0.035], [1, 0.033, 0.034]] },
      { len: B.fore, colour: sign > 0 ? (u) => (u > 0.8 && u < 0.92 ? LILAC : IVORY) : null, rows: [[0, 0.033, 0.034], [0.22, 0.037, 0.036], [0.7, 0.027, 0.024], [0.86, sign > 0 ? 0.027 : 0.023, sign > 0 ? 0.023 : 0.019], [1, 0.022, 0.018]] },
      { bend: 0.06, edges: sign > 0 ? [B.upper + B.fore * 0.8, B.upper + B.fore * 0.92] : [], cap: 0.95 },
    );
    add(s.arm);
    // hand: fingers along +Z, back of the hand +Y
    s.hand = new THREE.Group(); group.add(s.hand);
    const palm = tube(0.13, [[0, 0.022, 0.016], [0.3, 0.036, 0.017], [0.65, 0.035, 0.013], [1, 0.022, 0.01]]);
    palm.rotateX(-Math.PI / 2); palm.translate(0, 0, 0.012); add(palm, matte, s.hand);
    const thumb = tube(0.045, [[0, 0.015, 0.012], [1, 0.01, 0.01]]);
    thumb.rotateX(-Math.PI / 2); thumb.rotateY(-sign * 0.5); thumb.translate(-sign * 0.022, -0.006, 0.03); add(thumb, matte, s.hand);
    // shoe: rings along z, flat sole 0.075 under the ankle; the toe turns at the ball of the foot
    const shoe = (list) => paint(ringsGeometry(list.length, 28, (i, a) => {
      const [z, rx, top, bot] = list[i], mid = (top + bot) / 2, h = (top - bot) / 2;
      return new THREE.Vector3(se(Math.sin(a), 0.8) * rx, mid + se(Math.cos(a), 0.7) * h, z);
    }), SHOE);
    s.foot = add(shoe([[-0.062, 0.001, -0.049, -0.051], [-0.058, 0.02, -0.032, -0.064], [-0.046, 0.034, -0.006, -0.073], [-0.022, 0.04, 0.01, -0.075], [0.01, 0.042, 0.008, -0.075], [0.045, 0.045, -0.016, -0.075], [0.08, 0.046, -0.031, -0.075], [0.11, 0.046, -0.038, -0.075], [0.128, 0.03, -0.047, -0.074], [0.134, 0.001, -0.059, -0.061]]), matte);
    s.toe = add(shoe([[-0.03, 0.001, 0.022, 0.02], [-0.02, 0.028, 0.033, 0.006], [0, 0.046, 0.036, 0], [0.028, 0.045, 0.03, 0], [0.052, 0.036, 0.022, 0], [0.066, 0.018, 0.015, 0.003], [0.069, 0.001, 0.01, 0.008]]), matte);
    return s;
  });

  const Y = new THREE.Vector3(0, 1, 0), tmp = V();
  const place = (mesh, p, q) => { mesh.position.copy(p); if (q) mesh.quaternion.copy(q); };

  function update(body) {
    const pos = trunkGeo.attributes.position;
    for (let i = 0; i < NS; i++) {
      const f = body.at(rows[i][0]);
      for (let j = 0; j < SEG; j++) { tmp.set(shape[i][j][0], 0, shape[i][j][1]).applyQuaternion(f.q).add(f.p); pos.setXYZ(i * SEG + j, tmp.x, tmp.y, tmp.z); }
    }
    pos.needsUpdate = true; trunkGeo.computeVertexNormals();
    // neck runs from the trunk to the base of the head
    neck.position.copy(body.neck);
    neck.quaternion.setFromUnitVectors(Y, tmp.copy(body.neck).sub(body.headBase).normalize());
    place(head, body.head, body.headQ);
    body.sides.forEach((b, i) => {
      const s = sides[i];
      s.leg.userData.pose(b.hip, b.knee, b.thighQ, b.shinQ);
      s.arm.userData.pose(b.shoulder, b.elbow, b.upperQ, b.foreQ);
      place(s.hand, b.wrist, b.handQ); place(s.foot, b.ankle, b.footQ); place(s.toe, b.ball, b.toeQ);
    });
  }

  /** muscles: primary first; the others glow more softly. */
  function highlight(muscles = []) {
    for (const g of tagged) {
      const { meta: m, masks } = g.userData, out = g.attributes.glow;
      for (let i = 0; i < out.count; i++) {
        let w = 0;
        muscles.forEach((name, n) => { const f = masks[name]; if (f) w = Math.max(w, f(...m[i]) * (n === 0 ? 1 : n === 1 ? 0.62 : 0.4)); });
        out.array[i] = w;
      }
      out.needsUpdate = true;
    }
  }
  return { group, update, highlight, uniforms };
}
