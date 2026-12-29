// Tara's body: every shape is built here, lit by one small studio shader and wrapped in an ink outline.
import { THREE } from './stage3d.js';
import { SKIN, FACE_SPAN } from './companion-face.js';

const { Vector3, Color, BufferGeometry, BufferAttribute, Mesh, Group, ShaderMaterial } = THREE;
const PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const PALETTE = {
  skin: SKIN, hair: '#382128', lilac: '#b7a8e3', jade: '#7fd1ae', ivory: '#f1ece1', coral: '#ff7a66', legs: '#3a3350',
};

/* ---------------------------------------------------------------- materials */

const VERT = /* glsl */`
#ifdef USE_TINT
attribute vec3 tint; varying vec3 vTint;
#endif
#ifdef SWAY
attribute float along; uniform vec2 uSway;
#endif
varying vec3 vN, vV, vObj; varying vec2 vUv;
void main() {
  vec3 p = position;
#ifdef SWAY
  p.xy += uSway * along * along;
#endif
#ifdef USE_TINT
  vTint = tint;
#endif
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vN = normalMatrix * normal; vV = -mv.xyz; vObj = p; vUv = uv;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform vec3 uColor, uShade, uRimA, uRimB, uHalo;
uniform float uSpec, uGloss, uRim;
#ifdef FACE
uniform sampler2D uMap;
#endif
#ifdef USE_TINT
varying vec3 vTint;
#endif
varying vec3 vN, vV, vObj; varying vec2 vUv;
void main() {
  vec3 N = normalize(vN), V = normalize(vV);
  vec3 base = uColor;
#ifdef USE_TINT
  base = vTint;
#endif
#ifdef FACE
  base = mix(uColor, texture2D(uMap, vUv).rgb, smoothstep(0.12, 0.32, vObj.z));
#endif
  vec3 L = normalize(vec3(-0.42, 0.58, 0.70));                 // key: high, front left
  float lit = smoothstep(-0.20, 0.50, dot(N, L));              // one soft terminator
  vec3 col = base * mix(uShade, vec3(1.0), lit);
  col *= 0.93 + 0.09 * smoothstep(-0.7, 0.9, N.y);             // a little sky, a little floor
  col += base * 0.10 * smoothstep(0.72, 1.0, dot(N, L));
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);
  col += uRim * fres * (uRimA * smoothstep(-0.1, 0.8, dot(N, vec3(0.92, 0.38, -0.05)))
                      + uRimB * smoothstep(0.15, 0.95, dot(N, vec3(-0.97, 0.05, -0.1))));
  col += vec3(1.0, 0.92, 0.84) * uSpec * pow(max(dot(N, normalize(L + V)), 0.0), uGloss);
#ifdef HALO
  float band = (N.y - 0.56 + 0.045 * sin(vUv.x * 150.0) + 0.02 * sin(vUv.x * 61.0)) / 0.075;
  col += uHalo * exp(-band * band) * smoothstep(-0.15, 0.55, N.z);
#endif
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const LINE_VERT = /* glsl */`
#ifdef SWAY
attribute float along; uniform vec2 uSway;
#endif
uniform float uPx; uniform vec2 uRes;
void main() {
  vec3 p = position;
#ifdef SWAY
  p.xy += uSway * along * along;
#endif
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  vec2 d = (normalMatrix * normal).xy;
  float l = length(d);
  if (l > 1e-5) clip.xy += d / l * uPx * 2.0 / uRes * clip.w;
  clip.z += 0.00015 * clip.w;
  gl_Position = clip;
}`;

const LINE_FRAG = /* glsl */`
uniform vec3 uColor;
void main() {
  gl_FragColor = vec4(uColor, 1.0);
  #include <colorspace_fragment>
}`;

/** One set of materials per companion, sharing the outline width and the ponytail swing. */
export function makeMaterials(faceTexture) {
  const sway = { value: new THREE.Vector2() }, px = { value: 2 }, res = { value: new THREE.Vector2(1, 1) };
  const studio = (color, o = {}) => {
    const defines = {};
    if (o.tint) defines.USE_TINT = '';
    if (o.sway) defines.SWAY = '';
    if (o.face) defines.FACE = '';
    if (o.halo) defines.HALO = '';
    return new ShaderMaterial({
      defines, vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {
        uColor: { value: new Color(color) },
        uShade: { value: new Color().setRGB(...(o.shade || [0.62, 0.50, 0.66])) },
        uRimA: { value: new Color(PALETTE.lilac) },
        uRimB: { value: new Color('#ffc9a3') },
        uHalo: { value: new Color(o.halo || '#000000') },
        uSpec: { value: o.spec ?? 0 }, uGloss: { value: o.gloss ?? 30 }, uRim: { value: o.rim ?? 0.55 },
        ...(o.face && { uMap: { value: faceTexture } }),
        ...(o.sway && { uSway: sway }),
      },
    });
  };
  const line = (color, o = {}) => new ShaderMaterial({
    defines: o.sway ? { SWAY: '' } : {}, vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, side: THREE.BackSide,
    uniforms: { uColor: { value: new Color(color) }, uPx: px, uRes: res, ...(o.sway && { uSway: sway }) },
  });
  const skinShade = [0.68, 0.46, 0.45];
  const hairOpts = { shade: [0.42, 0.33, 0.52], halo: '#6d4152', rim: 0.75, spec: 0.03 };
  return {
    sway, px, res,
    skin: studio(PALETTE.skin, { shade: skinShade, rim: 0.3 }),
    face: studio(PALETTE.skin, { face: true, shade: skinShade, rim: 0.3 }),
    hair: studio(PALETTE.hair, { ...hairOpts, halo: '#5d3645' }),
    lock: studio(PALETTE.hair, hairOpts),
    tail: studio(PALETTE.hair, { ...hairOpts, sway: true }),
    cloth: studio(PALETTE.lilac, { tint: true, rim: 0.4 }),
    lilac: studio(PALETTE.lilac, { rim: 0.4 }),
    jade: studio(PALETTE.jade, { shade: [0.5, 0.58, 0.7], spec: 0.18, gloss: 24 }),
    ivory: studio(PALETTE.ivory, { spec: 0.3 }),
    coral: studio(PALETTE.coral, { spec: 0.2 }),
    line: line('#241219'),
    tailLine: line('#241219', { sway: true }),
  };
}

/* ---------------------------------------------------------------- geometry */

const P = new Vector3(), Q = new Vector3();

/** A sheet of quads from fn(u, v, out); `wrap` joins the two u edges without a seam. */
function sheet(nu, nv, fn, wrap = true) {
  const cols = wrap ? nu : nu + 1;
  const pos = new Float32Array(cols * (nv + 1) * 3), uv = new Float32Array(cols * (nv + 1) * 2), idx = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      fn(i / nu, j / nv, P, j);
      pos.set([P.x, P.y, P.z], k * 3); uv.set([i / nu, j / nv], k * 2);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = j * cols + ((i + 1) % cols), d = a + cols, e = b + cols;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The head's surface: a ball with full cheeks, a small chin and a flatter face. */
export function headPoint(theta, phi, s, out) {
  const sp = Math.sin(phi), dx = sp * Math.sin(theta), dy = Math.cos(phi), dz = sp * Math.cos(theta);
  let x = dx * 1.1, y = dy, z = dz * 0.97;
  const cheek = Math.exp(-(((dy + 0.4) / 0.3) ** 2));
  x *= 1 + 0.055 * cheek; z *= 1 + 0.02 * cheek;
  const chin = smooth(-0.55, -1, dy);
  x *= 1 - 0.17 * chin; y *= 1 - 0.08 * chin;
  if (dz > 0) z *= 1 - 0.07 * dz * dz;
  return out.set(x * s, y * s, z * s);
}

function headGeometry() {
  const g = sheet(64, 48, (u, v, out) => headPoint(u * TAU, v * PI, 1, out));
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / FACE_SPAN + 0.5, pos.getY(i) / FACE_SPAN + 0.5);
  return g;
}

function curve1(keys, x) { // eased lookup in [[x, y], ...]
  if (x <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (x <= keys[i][0]) {
      const [a, b] = [keys[i - 1], keys[i]], t = (x - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * (t * 0.5 + 0.5 * t * t * (3 - 2 * t));
    }
  }
  return keys[keys.length - 1][1];
}

// how far down the head the hair reaches (degrees from the crown), by direction; the fringe is swept to one side
const HAIRLINE = [[-180, 138], [-130, 122], [-100, 99], [-80, 95], [-58, 78], [-30, 63], [0, 53], [22, 45],
  [40, 56], [62, 75], [80, 93], [100, 98], [130, 122], [180, 138]];

function capGeometry() {
  const rows = 26;
  return sheet(120, rows, (u, v, out, j) => {
    const theta = u * TAU, deg = ((theta / RAD + 180) % 360) - 180;
    const max = curve1(HAIRLINE, deg) * RAD;
    const s = Math.min(1, j / (rows - 1));
    const tucked = j === rows; // the last ring dips under the skin so the edge can never gap
    let r = 1.095 - 0.05 * s ** 5 + 0.011 * Math.sin(theta * 24 + s * 5) * Math.sin(PI * Math.min(1, s * 1.1));
    r += 0.035 * Math.max(0, Math.cos(theta - 2.6)) * Math.sin(PI * s); // fuller at the back
    headPoint(theta, tucked ? max + 0.012 : max * s, tucked ? 0.975 : r, out);
  });
}

/** A tapered, flattened strand following a path given as [theta, phi, radius] on the head. */
function lockGeometry(path, width, thick) {
  const c = new THREE.CatmullRomCurve3(path.map(([t, p, r]) => new Vector3(t, p, r)));
  const C = new Vector3(), D = new Vector3(), T = new Vector3(), N = new Vector3(), B = new Vector3();
  const at = (t, out) => { c.getPoint(t, Q); return headPoint(Q.x * RAD, Q.y * RAD, Q.z, out); };
  return sheet(14, 28, (u, v, out) => {
    at(v, C);
    at(Math.min(1, v + 0.02), D); at(Math.max(0, v - 0.02), T);
    T.subVectors(D, T).normalize();
    N.copy(C).normalize();
    B.crossVectors(N, T).normalize();
    N.crossVectors(T, B);
    const k = Math.sin(PI * (0.14 + 0.86 * v)) ** 0.75 * (v > 0.999 ? 0 : 1);
    const a = -u * TAU, groove = 1 + 0.1 * Math.cos(a * 5);
    out.copy(C).addScaledVector(B, Math.cos(a) * width * k * groove).addScaledVector(N, Math.sin(a) * thick * k * groove);
  });
}

/** A tube along a path in space with its own thickness profile: the ponytail. */
function tailGeometry(points, profile, flat, phase) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const frames = c.computeFrenetFrames(40, false);
  const C = new Vector3();
  const g = sheet(20, 40, (u, v, out, j) => {
    c.getPointAt(v, C);
    const a = -u * TAU, r = curve1(profile, v) * (1 + 0.075 * Math.cos(a * 6 + v * 7 + phase));
    out.copy(C).addScaledVector(frames.normals[j], Math.cos(a) * r).addScaledVector(frames.binormals[j], Math.sin(a) * r * flat);
  });
  const along = new Float32Array(g.attributes.position.count);
  for (let i = 0; i < along.length; i++) along[i] = g.attributes.uv.getY(i);
  g.setAttribute('along', new BufferAttribute(along, 1));
  return g;
}

/** Torso, from rings of [y, halfWidth, halfDepth, colour]; twin rings give crisp colour edges. */
function torsoGeometry() {
  const { lilac, jade, legs, ivory, skin } = PALETTE;
  const rings = [
    [-0.9, 0.22, 0.2, skin], [-1.1, 0.27, 0.24, skin], [-1.13, 0.32, 0.27, jade], [-1.17, 0.39, 0.3, jade], [-1.17, 0.39, 0.3, lilac],
    [-1.25, 0.55, 0.38, lilac], [-1.36, 0.65, 0.43, lilac], [-1.52, 0.67, 0.45, lilac], [-1.8, 0.58, 0.43, lilac], [-2.1, 0.5, 0.39, lilac],
    [-2.33, 0.49, 0.38, lilac], [-2.33, 0.53, 0.42, jade], [-2.5, 0.54, 0.42, jade], [-2.5, 0.52, 0.4, legs], [-2.8, 0.62, 0.46, legs],
    [-3.2, 0.66, 0.48, legs], [-3.9, 0.6, 0.44, legs], [-4.6, 0.5, 0.4, legs], [-4.8, 0.05, 0.05, legs],
  ];
  const n = 48, colors = [], c = new Color();
  const g = sheet(n, rings.length - 1, (u, v, out, j) => {
    const [y, w, d] = rings[j], a = u * TAU;
    out.set(Math.sin(a) * w, y, Math.cos(a) * d);
  });
  for (const [, , , hex] of rings) { c.set(hex); for (let i = 0; i < n; i++) colors.push(c.r, c.g, c.b); }
  g.setAttribute('tint', new BufferAttribute(new Float32Array(colors), 3));
  // twin rings share a position: give each side the normal of its own neighbour so the seam stays smooth
  const nor = g.attributes.normal;
  for (let j = 1; j < rings.length; j++) {
    if (rings[j][0] !== rings[j - 1][0] || rings[j][1] !== rings[j - 1][1]) continue;
    for (let i = 0; i < n; i++) {
      const a = (j - 1) * n + i, b = j * n + i;
      P.set(nor.getX(a) + nor.getX(b), nor.getY(a) + nor.getY(b), nor.getZ(a) + nor.getZ(b)).normalize();
      nor.setXYZ(a, P.x, P.y, P.z); nor.setXYZ(b, P.x, P.y, P.z);
    }
  }
  return g;
}

/** A four-pointed star ("tara"), her mark. */
function starGeometry(r, depth, points = 4, waist = 0.36) {
  const s = new THREE.Shape(), n = points * 2;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU + PI / 2, k = i % 2 ? r * waist : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * 0.09, bevelThickness: r * 0.12, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function zedGeometry(s) {
  const shape = new THREE.Shape();
  [[-1, 1], [1, 1], [1, 0.55], [-0.2, -0.55], [1, -0.55], [1, -1], [-1, -1], [-1, -0.55], [0.2, 0.55], [-1, 0.55]]
    .forEach(([x, y], i) => shape[i ? 'lineTo' : 'moveTo'](x * s, y * s));
  return new THREE.ExtrudeGeometry(shape, { depth: s * 0.5, bevelEnabled: false });
}

/** A mesh with its ink outline (which shares the geometry). */
function inked(geometry, material, line) {
  const m = new Mesh(geometry, material);
  if (line) { const o = new Mesh(geometry, line); o.frustumCulled = false; m.add(o); }
  m.frustumCulled = false;
  return m;
}

/* ---------------------------------------------------------------- arms */

const RINGS = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.34, 0.34, 0.36, 0.36, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8,
  0.84, 0.84, 0.89, 0.89, 0.94, 1];
function armStyle(j, band) { // radius and colour of ring j
  const t = RINGS[j];
  if (j <= 7) return [0.19 - t * 0.06, PALETTE.lilac];
  if (j <= 9) return [0.176, PALETTE.jade];
  if (band && j >= 20 && j <= 21) return [0.142, PALETTE.jade]; // her fitness band
  return [0.138 - (t - 0.36) * 0.045, PALETTE.skin];
}

/** One seamless sleeve-to-wrist tube, reshaped in place so elbows never show a joint. */
function makeArm(mats, band) {
  const n = 14, m = RINGS.length, c = new Color();
  const pos = new Float32Array(n * m * 3), nor = new Float32Array(n * m * 3), col = new Float32Array(n * m * 3);
  const uv = new Float32Array(n * m * 2), radius = new Float32Array(m), idx = [];
  for (let j = 0; j < m; j++) {
    const [r, hex] = armStyle(j, band);
    radius[j] = r; c.set(hex);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], (j * n + i) * 3);
    if (j < m - 1) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n);
      idx.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const g = new BufferGeometry();
  const attr = (name, data, size) => g.setAttribute(name, new BufferAttribute(data, size).setUsage(THREE.DynamicDrawUsage));
  attr('position', pos, 3); attr('normal', nor, 3); attr('tint', col, 3); attr('uv', uv, 2);
  g.setIndex(idx);
  const mesh = inked(g, mats.cloth, mats.line);
  const c1 = new Vector3(), C = new Vector3(), T = new Vector3(), N = new Vector3(), B = new Vector3();

  return {
    mesh,
    /** shoulder, elbow, wrist in body space */
    shape(s, e, w) {
      c1.copy(e).multiplyScalar(1.7).addScaledVector(s, -0.35).addScaledVector(w, -0.35);
      N.set(0, 0, 1);
      for (let j = 0; j < m; j++) {
        const t = RINGS[j], u = 1 - t;
        C.set(0, 0, 0).addScaledVector(s, u * u).addScaledVector(c1, 2 * u * t).addScaledVector(w, t * t);
        T.set(0, 0, 0).addScaledVector(s, -u).addScaledVector(c1, u - t).addScaledVector(w, t).normalize();
        N.addScaledVector(T, -N.dot(T)).normalize();
        B.crossVectors(T, N);
        for (let i = 0; i < n; i++) {
          const a = (-i / n) * TAU, ca = Math.cos(a), sa = Math.sin(a), k = (j * n + i) * 3;
          const x = N.x * ca + B.x * sa, y = N.y * ca + B.y * sa, z = N.z * ca + B.z * sa;
          nor[k] = x; nor[k + 1] = y; nor[k + 2] = z;
          pos[k] = C.x + x * radius[j]; pos[k + 1] = C.y + y * radius[j]; pos[k + 2] = C.z + z * radius[j];
        }
      }
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    },
  };
}

/** A rounded mitten with four short fingers that can curl, and a thumb on `side`. */
function makeHand(mats, side) {
  const hand = new Group(), fingers = new Group();
  const palm = new THREE.SphereGeometry(1, 20, 14); palm.scale(0.155, 0.165, 0.092); palm.translate(0, 0.13, 0);
  hand.add(inked(palm, mats.skin, mats.line));
  fingers.position.set(0, 0.215, 0);
  [[-0.105, 0.085, 0.13], [-0.036, 0.115, 0.04], [0.036, 0.11, -0.04], [0.103, 0.08, -0.13]].forEach(([x, len, lean]) => {
    const g = new THREE.CapsuleGeometry(0.047, len, 4, 10); g.translate(0, len / 2 + 0.005, 0);
    const f = inked(g, mats.skin, mats.line);
    f.position.x = x * side; f.rotation.z = lean * side;
    fingers.add(f);
  });
  const tg = new THREE.CapsuleGeometry(0.056, 0.09, 4, 10); tg.translate(0, 0.06, 0);
  const thumb = inked(tg, mats.skin, mats.line);
  thumb.position.set(0.11 * side, 0.08, 0.02); thumb.rotation.z = -0.82 * side;
  hand.add(fingers, thumb);
  hand.scale.setScalar(1.12);
  return { group: hand, curl(k) { fingers.rotation.x = k * 1.45; fingers.position.z = k * 0.012; } };
}

/* ---------------------------------------------------------------- assembly */

export const NECK_Y = -0.86;

export function buildTara(mats) {
  const root = new Group(), body = new Group(), head = new Group(), skull = new Group();
  root.add(body);

  body.add(inked(torsoGeometry(), mats.cloth, mats.line));
  const chestStar = inked(starGeometry(0.15, 0.03), mats.ivory);
  chestStar.position.set(0, -1.72, 0.455); chestStar.rotation.x = -0.1;
  body.add(chestStar);

  head.position.set(0, NECK_Y - 0.155, 0); skull.position.set(0, -NECK_Y, 0);
  head.add(skull); body.add(head);

  skull.add(inked(headGeometry(), mats.face, mats.line));
  skull.add(inked(capGeometry(), mats.hair, mats.line));

  const locks = [
    // the swept fringe
    [[[34, 29, 1.05], [12, 43, 1.12], [-18, 54, 1.13], [-46, 68, 1.12], [-64, 84, 1.1], [-70, 96, 1.085]], 0.255, 0.075],
    [[[30, 22, 1.07], [4, 32, 1.12], [-28, 42, 1.14], [-60, 58, 1.135], [-82, 76, 1.11]], 0.185, 0.065],
    [[[28, 28, 1.07], [42, 46, 1.12], [58, 65, 1.11], [69, 83, 1.085], [69, 96, 1.065]], 0.185, 0.065],
    // the two wisps that frame her face
    [[[-66, 70, 1.05], [-70, 92, 1.095], [-66, 110, 1.095], [-55, 120, 1.075]], 0.09, 0.055],
    [[[66, 70, 1.05], [70, 92, 1.095], [66, 110, 1.095], [55, 120, 1.075]], 0.09, 0.055],
  ];
  for (const [path, w, t] of locks) skull.add(inked(lockGeometry(path, w, t), mats.lock));

  for (const s of [-1, 1]) {
    const ear = new THREE.SphereGeometry(1, 18, 14); ear.scale(0.13, 0.19, 0.1);
    const e = inked(ear, mats.skin, mats.line); e.position.set(s * 1.155, -0.24, 0.04);
    const stud = inked(new THREE.SphereGeometry(0.062, 12, 10), mats.jade, mats.line); stud.position.set(s * 1.23, -0.41, 0.11);
    skull.add(e, stud);
  }

  // the high ponytail, tied with a jade scrunchie
  const tail = tailGeometry(
    [[0.5, 0.78, -0.42], [0.98, 1.24, -0.48], [1.52, 1.0, -0.45], [1.68, 0.3, -0.38], [1.45, -0.34, -0.28], [1.66, -0.72, -0.2]],
    [[0, 0.12], [0.14, 0.25], [0.4, 0.34], [0.66, 0.24], [0.86, 0.13], [1, 0.008]], 0.78, 0);
  const wisp = tailGeometry(
    [[0.62, 0.86, -0.4], [1.06, 1.1, -0.32], [1.38, 0.7, -0.26], [1.34, 0.12, -0.2], [1.08, -0.2, -0.18]],
    [[0, 0.07], [0.3, 0.16], [0.7, 0.1], [1, 0.006]], 0.7, 2);
  for (const g of [tail, wisp]) skull.add(inked(g, mats.tail, mats.tailLine));
  const tie = inked(new THREE.TorusGeometry(0.155, 0.088, 12, 24), mats.jade, mats.line);
  tie.position.set(0.66, 0.95, -0.44);
  tie.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(0.72, 0.68, -0.08).normalize());
  skull.add(tie);

  const clip = inked(starGeometry(0.19, 0.05), mats.coral, mats.line);
  headPoint(-52 * RAD, 56 * RAD, 1.215, clip.position);
  clip.lookAt(clip.position.x * 1.25, clip.position.y * 1.15, clip.position.z + 2); // turned toward us, not edge-on
  skull.add(clip);

  const arms = [-1, 1].map((side) => {
    const arm = makeArm(mats, side > 0), hand = makeHand(mats, -side);
    const cap = new THREE.SphereGeometry(0.19, 18, 14);
    const colors = new Float32Array(cap.attributes.position.count * 3), c = new Color(PALETTE.lilac);
    for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
    cap.setAttribute('tint', new BufferAttribute(colors, 3));
    const shoulder = inked(cap, mats.cloth, mats.line);
    shoulder.position.set(side * 0.53, -1.39, 0);
    body.add(shoulder, arm.mesh, hand.group);
    return { side, arm, hand, shoulder: shoulder.position };
  });

  // little effects that make a mood readable at thumbnail size
  const stars = [[-1.45, 0.82, 0.17, mats.coral], [-0.86, 1.5, 0.12, mats.ivory], [0.18, 1.73, 0.17, mats.jade],
    [1.12, 1.66, 0.11, mats.coral], [1.78, 1.2, 0.15, mats.ivory], [-1.6, -0.02, 0.1, mats.jade]].map(([x, y, r, mat]) => {
    const s = inked(starGeometry(r, 0.04), mat, mats.line); s.position.set(x, y, 0.2); root.add(s); return s;
  });
  const zeds = [0.09, 0.12, 0.155].map((size) => { const z = inked(zedGeometry(size), mats.lilac, mats.line); root.add(z); return z; });
  const dots = [[-0.98, 1.06, 0.075], [-1.2, 1.28, 0.108], [-1.44, 1.52, 0.15]].map(([x, y, r]) => {
    const d = inked(new THREE.SphereGeometry(r, 14, 12), mats.lilac, mats.line); d.position.set(x, y, 0.2); root.add(d); return d;
  });
  const waves = [0.17, 0.31, 0.45].map((r) => {
    const w = inked(new THREE.TorusGeometry(r, 0.042, 8, 20, 1.5), mats.jade, mats.line);
    w.position.set(-1.3, 0.42, 0.3); w.rotation.z = 2.3 - 0.75; root.add(w); return w;
  });
  for (const o of [...stars, ...zeds, ...dots, ...waves]) o.visible = false;

  return { root, body, head, arms, fx: { stars, zeds, dots, waves } };
}
