// WEFIT's own food pictures: every dish is modelled in code, lit once and kept as a transparent image.
// One hidden renderer draws them one at a time and is given back when the queue is empty, so lists and
// plates are ordinary <img> elements that cost nothing while they move.
//
//   dishImage(id, 'portrait' | 'bare')  -> Promise<url>   portrait = on its own plate, bare = ready for the thali
//   thaliImage()                        -> Promise<url>
//   hydrate(root)                       fills <img data-dish="idli" data-look="bare"> and <img data-thali>
//   layout(n)                           where n dishes sit on a 4:3 thali box, in percent
import { THREE, webgl } from './stage3d.js';
import { byFood } from '../data/foods.js';

const TAU = Math.PI * 2, ELEV = (46 * Math.PI) / 180, SIN = Math.sin(ELEV), COS = Math.cos(ELEV);
const THALI = { w: 5, h: 3.75, look: 0.05 }, SPRITE = { w: 2.4, look: 0.25 };

// ---------- where dishes sit on the thali ----------
const PLACES = [
  [],
  [[0, 0.15, 1.72]],
  [[-0.66, 0.3, 1.42], [1.08, -0.34, 1.16]],
  [[-0.72, 0.42, 1.22], [0.38, -0.82, 0.98], [1.24, 0.4, 0.98]],
  [[-0.22, 0.66, 1.08], [-1.24, -0.42, 0.9], [0.06, -1.02, 0.9], [1.3, -0.3, 0.9]],
  [[0, 0.82, 0.86], [-1.4, 0.08, 0.72], [-0.68, -1.04, 0.72], [0.68, -1.04, 0.72], [1.4, 0.08, 0.72]],
];
/** Percent boxes for square dish images on a 4:3 thali box. More than five dishes: the first five are drawn. */
export function layout(n) {
  return PLACES[Math.min(5, Math.max(0, n))].map(([x, z, s]) => {
    const w = (SPRITE.w * s * 100) / THALI.w;
    const cx = (x / THALI.w + 0.5) * 100, cy = (0.5 - (-THALI.look * COS - z * SIN) / THALI.h) * 100;
    const foot = 0.5 + (SPRITE.look * COS) / SPRITE.w;
    return { left: cx - w / 2, top: cy - foot * w * (THALI.w / THALI.h), width: w, depth: Math.round((z + 2) * 10) };
  });
}

// ---------- tools ----------
const seeded = (text) => { let a = [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const bump = (x, y, z) => Math.sin(x * 1.7 + y * 2.3) * Math.sin(y * 1.9 + z * 2.9) * Math.sin(z * 2.1 + x * 3.1);
/** Makes a smooth shape a little uneven, like something cooked. */
function rough(geo, amp, freq = 4, seed = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = amp * (bump(x * freq + seed, y * freq, z * freq) + 0.5 * bump(x * freq * 2.3, y * freq * 2.3 + seed, z * freq * 2.3));
    p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
}
const mat = (color, { rough: r = 0.7, metal = 0, ...more } = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: metal, ...more });
function put(g, geo, material, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
/** Many of one small thing. `each(i, dummy)` places it and may return a colour. */
function many(g, geo, material, n, each) {
  const m = new THREE.InstancedMesh(geo, material, n), d = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(1);
    const colour = each(i, d);
    d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    if (colour !== undefined) m.setColorAt(i, c.set(colour));
  }
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
const ball = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const lathe = (points, seg = 64) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
/** A point inside a circle, evenly spread. */
const spot = (r, radius) => { const a = r() * TAU, d = Math.sqrt(r()) * radius; return [Math.cos(a) * d, Math.sin(a) * d]; };

function paint(draw, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** A base colour with soft blotches: browned bread, golden crust, ceramic glaze. */
const mottled = (r, base, layers, round = false) => paint((g, s) => {
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (const [colour, n, min, max, alpha] of layers) {
    for (let i = 0; i < n; i++) {
      const x = r() * s, y = r() * s, rad = min + r() * (max - min);
      for (const at of round ? [x - s, x, x + s] : [x]) { // a fruit's skin meets itself: no blotch may be cut at the join
        const grad = g.createRadialGradient(at, y, 0, at, y, rad);
        grad.addColorStop(0, colour); grad.addColorStop(1, 'transparent');
        g.globalAlpha = alpha; g.fillStyle = grad; g.beginPath(); g.arc(at, y, rad, 0, TAU); g.fill();
      }
    }
  }
  g.globalAlpha = 1;
});

// ---------- leaves, seeds and other finishing touches ----------
function leaves(g, r, n, radius, y, colour = '#3f7a2c', size = 0.075) {
  const shape = new THREE.Shape();
  shape.moveTo(-1, 0); shape.quadraticCurveTo(-0.3, 0.62, 1, 0); shape.quadraticCurveTo(-0.3, -0.62, -1, 0);
  const geo = new THREE.ShapeGeometry(shape, 8), m = mat(colour, { rough: 0.55, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) { const [x, z] = spot(r, radius); put(g, geo, m, [x, y + r() * 0.03, z], [-Math.PI / 2 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.5, r() * TAU], size * (0.7 + r() * 0.7)); }
}
const seeds = (g, r, n, radius, y, colour = '#2a1d12', size = 0.018) => many(g, ball(size, 8, 6), mat(colour, { rough: 0.4 }), n, (i, d) => { const [x, z] = spot(r, radius); d.position.set(x, y + r() * 0.02, z); });
/** Small chips of something: onion, tomato, carrot, chilli. */
const dice = (g, r, n, radius, y, colours, size = 0.06, lift = 0.02) => many(g, new THREE.BoxGeometry(size, size * 0.7, size), mat('#ffffff', { rough: 0.5 }), n, (i, d) => {
  const [x, z] = spot(r, radius); d.position.set(x, y + r() * lift, z); d.rotation.set(r(), r() * TAU, r()); d.scale.setScalar(0.6 + r() * 0.8);
  return colours[i % colours.length];
});

// ---------- vessels ----------
let brushed = null;
function steel(tone = '#c3c6c9') {
  brushed ??= (() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 512;
    const x = c.getContext('2d'), r = seeded('steel');
    for (let i = 0; i < 512; i++) { const v = 108 + r() * 26; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i, 4, 1); }
    return new THREE.CanvasTexture(c);
  })();
  return mat(tone, { metal: 0.92, rough: 0.55, roughnessMap: brushed, side: THREE.DoubleSide });
}
function katori(g, s = 1) {
  put(g, lathe([[0, 0], [0.42, 0], [0.54, 0.06], [0.63, 0.2], [0.67, 0.41], [0.71, 0.435], [0.695, 0.46], [0.64, 0.45], [0.6, 0.3], [0.5, 0.13], [0, 0.1]]), steel(), [], [], s);
  return 0.34 * s; // where the food's surface sits
}
function smallPlate(g, r) {
  const glaze = mat('#ffffff', { rough: 0.28, map: mottled(r, '#e6dfd0', [['#b9ad94', 320, 1, 2.4, 0.8]]), side: THREE.DoubleSide });
  const dish = lathe([[0, 0.035], [0.86, 0.04], [1.02, 0.1], [1.1, 0.12], [1.11, 0.1], [0.98, 0.03], [0.7, 0], [0, 0]]), p = dish.attributes.position, uv = dish.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.3 + 0.5, p.getZ(i) / 2.3 + 0.5); // speckles seen from above, so no seam
  put(g, dish, glaze);
}
function thali(g, light) {
  // In daylight steel is mostly bright: less mirror, more of its own pale colour, so it does not read as a black disc.
  const metal = light ? Object.assign(steel('#cfd4da'), { metalness: 0.8, roughness: 0.52 }) : steel('#9da2a9');
  put(g, lathe([[0, 0.02], [2.05, 0.02], [2.14, 0.035], [2.26, 0.17], [2.36, 0.19], [2.4, 0.165], [2.34, 0.13], [2.22, 0], [0, 0]], 128), metal);
}
function tumbler(g, liquid, froth) {
  put(g, lathe([[0, 0], [0.34, 0], [0.37, 0.05], [0.43, 0.78], [0.5, 0.86], [0.47, 0.885], [0.4, 0.8], [0.35, 0.1], [0, 0.08]]), steel());
  put(g, new THREE.CircleGeometry(0.4, 48), mat(liquid, { rough: 0.3 }), [0, 0.76, 0], [-Math.PI / 2]);
  if (froth) put(g, rough(new THREE.TorusGeometry(0.28, 0.09, 10, 48), 0.03, 18), mat(froth, { rough: 0.85 }), [0, 0.75, 0], [-Math.PI / 2]);
}
function glass(g, r, liquid, height, extra) {
  const inner = mat(liquid, { rough: 0.35 });
  put(g, new THREE.CylinderGeometry(0.385, 0.3, height, 48), inner, [0, height / 2 + 0.06, 0]);
  const clear = new THREE.MeshPhysicalMaterial({ color: '#dfeef0', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  put(g, lathe([[0, 0.02], [0.31, 0.02], [0.335, 0.08], [0.46, 1.16]]), clear).castShadow = false;
  put(g, new THREE.TorusGeometry(0.46, 0.014, 8, 64), mat('#e8f4f5', { rough: 0.08, metal: 0.4 }), [0, 1.16, 0], [Math.PI / 2]);
  extra?.(height + 0.065);
}

// ---------- kinds of food ----------
/** A gravy or thick liquid in a katori, with whatever floats in it. */
function gravy(g, r, y, colour, { gloss = 0.22, lumps = 0.02, oil = null, garnish = true } = {}) {
  const geo = new THREE.CircleGeometry(0.6, 64, 0, TAU);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, bump(p.getX(i) * 9, p.getZ(i) * 7, 1.3) * lumps);
  // A flat circle has only a centre and a rim, so a second, slightly domed skin carries the texture of a cooked surface.
  put(g, geo, mat(colour, { rough: gloss }), [0, y, 0]);
  const dome = ball(0.55, 48, 24); dome.scale(1, 0.1, 1);
  put(g, rough(dome, lumps, 9, r() * 9), mat(colour, { rough: gloss }), [0, y - 0.015, 0]);
  if (oil) many(g, ball(0.03, 10, 8), mat(oil, { rough: 0.08 }), 16, (i, d) => { const [x, z] = spot(r, 0.44); d.position.set(x, y + 0.038, z); d.scale.set(0.6 + r() * 1.4, 0.12, 0.6 + r() * 1.4); });
  if (garnish) leaves(g, r, 6, 0.34, y + 0.085);
}
/** Beans and pulses heaped in their gravy. */
function beans(g, r, y, colour, n, [sx, sy, sz], size = 0.075) {
  many(g, ball(size, 12, 10), mat('#ffffff', { rough: 0.32 }), n, (i, d) => {
    const [x, z] = spot(r, 0.48); d.position.set(x, y + (1 - (x * x + z * z) / 0.3) * 0.08 + r() * 0.035, z); d.rotation.set(r() * 0.8, r() * TAU, r() * 0.8); d.scale.set(sx, sy, sz);
    return colour[i % colour.length];
  });
}
/** Cooked grain: a soft dome with hundreds of single grains on it. */
function mound(g, r, colours, { radius = 0.82, tall = 0.5, n = 1300, long = 2.4, size = 0.025 } = {}) {
  const base = ball(radius * 0.93, 40, 24); base.scale(1, tall / radius, 1);
  put(g, rough(base, 0.035, 7, r() * 5), mat(colours[0], { rough: 0.75 }), [0, -0.03, 0]);
  many(g, ball(size, 7, 5), mat('#ffffff', { rough: 0.45 }), n, (i, d) => {
    const u = r(), a = r() * TAU, ring = Math.sqrt(u) * radius, height = tall * Math.sqrt(Math.max(0, 1 - (ring / radius) ** 2));
    d.position.set(Math.cos(a) * ring * (0.95 + r() * 0.12), Math.max(0.02, height * (0.92 + r() * 0.14) - 0.03), Math.sin(a) * ring * (0.95 + r() * 0.12));
    d.rotation.set((r() - 0.5) * 1.2, r() * TAU, (r() - 0.5) * 1.2); d.scale.set(long, 1, 1);
    return colours[Math.floor(r() ** 1.6 * colours.length)];
  });
  return (x, z) => tall * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / (radius * radius)));
}
/** Things scattered over a mound, sitting on its surface. */
function onTop(g, r, at, geo, colours, n, radius, { lift = 0.02, scale = [1, 1, 1], gloss = 0.45 } = {}) {
  many(g, geo, mat('#ffffff', { rough: gloss }), n, (i, d) => {
    const [x, z] = spot(r, radius); d.position.set(x, at(x, z) + lift, z); d.rotation.set((r() - 0.5) * 0.9, r() * TAU, (r() - 0.5) * 0.9); d.scale.set(...scale);
    return colours[i % colours.length];
  });
}
/** A flat bread or pancake with browned patches. */
function disc(g, r, { base, spots, radius = 0.9, thick = 0.05, y = 0, x = 0, z = 0, turn = 0, wave = 0.025 }) {
  const geo = new THREE.CylinderGeometry(radius, radius * 0.97, thick, 72, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), edge = Math.hypot(p.getX(i), p.getZ(i)) / radius;
    const k = 1 + edge * (0.025 * Math.sin(a * 5 + turn) + 0.018 * Math.sin(a * 11));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + wave * edge * Math.sin(a * 3 + turn), p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const top = mat('#ffffff', { rough: 0.62, map: mottled(r, base, spots) });
  return put(g, geo, [mat(base, { rough: 0.7 }), top, top], [x, y + thick / 2, z], [0, turn, 0]);
}
/** A rounded irregular piece: meat, potato, cauliflower. */
function piece(g, r, colour, size, pos, squash = [1, 0.75, 0.9], gloss = 0.35, craggy = 0.16) {
  return put(g, rough(ball(size, 36, 26), size * craggy, 1.6 / size, r() * 20), mat(colour, { rough: gloss }), pos, [r() * 0.8, r() * TAU, r() * 0.8], squash);
}
const cube = (size) => rough(new THREE.BoxGeometry(size, size * 0.8, size, 6, 6, 6), size * 0.035, 5 / size);
function cubes(g, r, colour, size, n, radius, y, gloss = 0.45) {
  const geo = cube(size), m = mat(colour, { rough: gloss });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r(), d = i < 3 ? r() * radius * 0.35 : radius * (0.62 + r() * 0.3);
    put(g, geo, m, [Math.cos(a) * d, y + (i < 3 ? size * 0.55 : 0) + r() * 0.04, Math.sin(a) * d], [(r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5]);
  }
}
/** Crumbly food: upma, scrambled egg. */
const crumble = (g, r, colour, shades) => { const at = mound(g, r, [colour, ...shades], { radius: 0.78, tall: 0.38, n: 800, long: 1.15, size: 0.04 }); return at; };
function egg(g, r, [x, y, z], turn, s = 1) {
  const half = new THREE.SphereGeometry(0.3, 40, 24, 0, TAU, Math.PI / 2, Math.PI / 2); half.scale(1.32, 0.8, 1);
  const group = new THREE.Group(); group.position.set(x, y + 0.24 * s, z); group.rotation.set(0.12, turn, 0); group.scale.setScalar(s); g.add(group);
  put(group, half, mat('#f7f2e6', { rough: 0.3 }));
  const face = new THREE.CircleGeometry(0.3, 48); face.scale(1.32, 1, 1);
  put(group, face, mat('#fbf6ea', { rough: 0.25 }), [0, 0.001, 0], [-Math.PI / 2]);
  const yolk = ball(0.165, 32, 16); yolk.scale(1.08, 0.3, 1);
  put(group, yolk, mat('#f0a114', { rough: 0.38 }), [0.02, 0.008, 0]);
  many(group, ball(0.008, 6, 4), mat('#2b2621'), 14, (i, d) => { const [px, pz] = spot(r, 0.14); d.position.set(px, 0.062, pz); });
}
/** A solid half disc lying flat, its straight edge along z. */
function halfDisc(radius, high) {
  const s = new THREE.Shape(); s.absarc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: high, bevelEnabled: false, curveSegments: 32 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, -high / 2, 0);
  return geo;
}
function wedge(g, [x, y, z], turn, rind = '#e7c22f', flesh = '#f6e27a') {
  const group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = turn; g.add(group);
  put(group, halfDisc(0.22, 0.13), mat(rind, { rough: 0.45 }), [0, 0.07, 0]);
  put(group, halfDisc(0.175, 0.136), mat(flesh, { rough: 0.3 }), [0.012, 0.072, 0]);
  const pith = mat('#fdf6d0', { rough: 0.5 });
  for (const a of [-0.95, -0.32, 0.32, 0.95]) put(group, new THREE.BoxGeometry(0.155, 0.004, 0.011), pith, [0.012 + Math.cos(a) * 0.082, 0.141, -Math.sin(a) * 0.082], [0, a, 0]);
}
/** A cut wedge of apple resting on its skin: a slice of the round fruit, closed by its two pale cut faces. */
function appleWedge(g, [x, y, z], turn, skin) {
  const R = 0.5, OPEN = 0.95, group = new THREE.Group(); group.position.set(x, y, z); group.rotation.y = turn; g.add(group);
  const slice = new THREE.Group(); slice.rotation.x = Math.PI / 2; group.add(slice); // one cut face looks up
  slice.scale.set(0.95, 1.08, 1);
  put(slice, new THREE.SphereGeometry(R, 24, 40, 0, OPEN, 0, Math.PI), skin);
  const flesh = mat('#f7edc4', { rough: 0.55, side: THREE.DoubleSide }), core = mat('#e6d597', { rough: 0.6, side: THREE.DoubleSide }), pip = mat('#4a2c12', { rough: 0.35 });
  const face = new THREE.CircleGeometry(R * 0.945, 48, Math.PI / 2, Math.PI); // the skin shows past it as a red edge
  put(slice, face, flesh);
  put(slice, face, flesh, [0, 0, 0], [0, OPEN, 0]);
  put(slice, new THREE.CircleGeometry(0.14, 32, Math.PI / 2, Math.PI), core, [0.001, 0, -0.004], [], [0.85, 1.5, 1]);
  for (const [py, tilt] of [[0.07, 0.5], [-0.07, -0.5]]) put(slice, ball(0.028, 10, 8), pip, [-0.055, py, -0.014], [0, 0, tilt], [0.75, 1.5, 0.5]);
}

// ---------- the menu: how each dish looks. `v` is the vessel: flat foods sit straight on a plate. ----------
const flat = (make) => ({ v: 'flat', make });
const bowl = (make, size = 1) => ({ v: 'katori', size, make });
const cup = (make) => ({ v: 'own', make });

const chutney = (colour, extra) => bowl((g, r, y) => { gravy(g, r, y, colour, { gloss: 0.45, lumps: 0.05, garnish: false }); seeds(g, r, 14, 0.26, y + 0.085); leaves(g, r, 3, 0.2, y + 0.09, '#2f5f22', 0.11); extra?.(g, r, y); }, 0.92);
const riceDish = (colours, finish) => flat((g, r) => { const at = mound(g, r, colours); finish?.(g, r, at); });

const LOOKS = {
  idli: flat((g, r) => {
    const dome = () => lathe([[0, 0], [0.34, 0], [0.43, 0.03], [0.45, 0.08], [0.4, 0.15], [0.29, 0.215], [0.15, 0.248], [0.001, 0.256]], 56);
    const m = mat('#f4efe2', { rough: 0.82 });
    for (const [x, z, y] of [[-0.42, -0.2, 0], [0.45, -0.14, 0], [0.02, 0.38, 0.06]]) put(g, rough(dome(), 0.012, 16, x * 9), m, [x, y, z], [z > 0 ? 0.12 : 0, r() * TAU, 0]);
    leaves(g, r, 2, 0.12, 0.32, '#3f7a2c', 0.09);
  }),
  dosa: flat((g, r) => { folded(g, r, '#e3a847', '#b96d1f', '#8a4a12'); }),
  'masala-dosa': flat((g, r) => {
    folded(g, r, '#dc9a38', '#a85c16', '#733a0c');
    for (let i = 0; i < 9; i++) piece(g, r, ['#e8b12e', '#f0c448', '#d99a20'][i % 3], 0.1, [0.42 + r() * 0.42, 0.09 + r() * 0.07, 0.4 + r() * 0.2]);
    leaves(g, r, 2, 0.1, 0.22);
  }),
  pesarattu: flat((g, r) => { folded(g, r, '#a3ab45', '#6f7a2a', '#6d4a17'); }),
  uttapam: flat((g, r) => {
    disc(g, r, { base: '#e6bd72', spots: [['#b26f26', 80, 5, 22, 0.65], ['#f4dca8', 50, 4, 16, 0.8]], radius: 0.86, thick: 0.13 });
    dice(g, r, 34, 0.68, 0.14, ['#c8402c', '#efe0ea', '#5c8f33', '#d8502f'], 0.085);
    leaves(g, r, 6, 0.55, 0.19);
  }),
  vada: flat((g, r) => {
    const skin = mat('#ffffff', { rough: 0.62, map: mottled(r, '#b9742a', [['#7a3f10', 130, 3, 14, 0.6], ['#e0a552', 90, 3, 12, 0.7]]) });
    for (const [x, z, y, t] of [[-0.4, 0.05, 0.16, 0], [0.46, -0.18, 0.16, 0.1], [0.14, 0.34, 0.3, 0.3]]) put(g, rough(new THREE.TorusGeometry(0.3, 0.165, 24, 48), 0.022, 13, x * 7), skin, [x, y, z], [-Math.PI / 2 + t, 0, r() * TAU]);
  }),
  pongal: bowl((g, r, y) => { const dome = ball(0.55, 48, 24); dome.scale(1, 0.34, 1); put(g, rough(dome, 0.03, 8, 2), mat('#e9d9a0', { rough: 0.45 }), [0, y - 0.04, 0]); seeds(g, r, 22, 0.4, y + 0.14, '#33261a', 0.022); for (let i = 0; i < 5; i++) { const [x, z] = spot(r, 0.34); piece(g, r, '#dfb876', 0.075, [x, y + 0.15, z], [1.4, 0.7, 0.8], 0.4, 0.05); } leaves(g, r, 4, 0.3, y + 0.18, '#2f5f22', 0.1); }),
  upma: flat((g, r) => { const at = crumble(g, r, '#ead9ab', ['#f4e8c6', '#dcc58a']); onTop(g, r, at, ball(0.055, 12, 10), ['#5f9a36'], 14, 0.62); onTop(g, r, at, new THREE.BoxGeometry(0.08, 0.07, 0.08), ['#dc6a24'], 14, 0.62); onTop(g, r, at, ball(0.02, 8, 6), ['#2c2013'], 24, 0.66); leaves(g, r, 7, 0.45, 0.4, '#2f5f22', 0.11); }),
  poha: flat((g, r) => {
    const at = mound(g, r, ['#e8bd3a', '#f2ce55', '#dfae2c', '#f6dd84'], { radius: 0.84, tall: 0.36, n: 520, long: 1.5, size: 0.062 });
    onTop(g, r, at, ball(0.065, 12, 10), ['#b0662e', '#9a5424'], 16, 0.62, { scale: [1.35, 0.85, 0.9], lift: 0.045 });
    onTop(g, r, at, new THREE.BoxGeometry(0.075, 0.035, 0.06), ['#4f8a2c', '#efe6da', '#c8402c'], 26, 0.66, { lift: 0.05 });
    leaves(g, r, 6, 0.45, 0.42); wedge(g, [0.62, 0.02, 0.56], -0.9);
  }),
  paratha: flat((g, r) => { const spots = [['#8a4c14', 70, 5, 24, 0.7], ['#e8c27e', 50, 6, 28, 0.6], ['#6b3a0e', 120, 2, 6, 0.55]]; disc(g, r, { base: '#d29c52', spots, radius: 0.88, turn: 0.5 }); disc(g, r, { base: '#d8a45a', spots, radius: 0.85, y: 0.07, x: 0.09, z: -0.07, turn: 2.2 }); }),
  'aloo-paratha': flat((g, r) => { disc(g, r, { base: '#d59a47', spots: [['#86460f', 90, 6, 26, 0.75], ['#eec47a', 40, 6, 26, 0.6], ['#557a26', 60, 1, 4, 0.8]], radius: 0.9, thick: 0.11 }); put(g, cube(0.26), mat('#fbefc8', { rough: 0.2 }), [0.06, 0.19, -0.05], [0, 0.6, 0], [1, 0.45, 1]); }),
  chilla: flat((g, r) => { const spots = [['#a8600f', 60, 8, 30, 0.6], ['#f3c64e', 50, 8, 26, 0.6], ['#4c7a22', 80, 2, 6, 0.85], ['#b8392a', 40, 2, 5, 0.8]]; disc(g, r, { base: '#e0a832', spots, radius: 0.86, turn: 1 }); disc(g, r, { base: '#e6b13a', spots, radius: 0.82, y: 0.07, x: -0.08, z: 0.08, turn: 2.9, wave: 0.05 }); leaves(g, r, 4, 0.5, 0.16); }),
  oats: bowl((g, r, y) => {
    gravy(g, r, y, '#dbc7a0', { gloss: 0.5, lumps: 0.06, garnish: false });
    many(g, ball(0.035, 8, 6), mat('#cbb184', { rough: 0.7 }), 90, (i, d) => { const [x, z] = spot(r, 0.46); d.position.set(x, y + 0.04, z); d.scale.set(1.3, 0.4, 1); });
    for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.42; put(g, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 32), mat('#f5e6b0', { rough: 0.4 }), [Math.cos(a) * 0.26, y + 0.09 + i * 0.006, Math.sin(a) * 0.26 - 0.05], [0.14, 0, 0.1]); }
  }, 1.18),
  bread: flat((g, r) => {
    const s = new THREE.Shape(); s.moveTo(-0.5, -0.55); s.lineTo(0.5, -0.55); s.lineTo(0.52, 0.2); s.bezierCurveTo(0.8, 0.55, 0.35, 0.72, 0, 0.62); s.bezierCurveTo(-0.35, 0.72, -0.8, 0.55, -0.52, 0.2); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 24 });
    const crumb = mat('#ffffff', { rough: 0.85, map: (() => { const t = mottled(r, '#d9b77c', [['#b88c4e', 400, 1, 5, 0.8], ['#eed9ac', 200, 1, 5, 0.8], ['#7d5a2a', 90, 1, 3, 0.8]]); t.repeat.set(0.8, 0.8); t.offset.set(0.5, 0.5); return t; })() }), crust = mat('#8d5a24', { rough: 0.55 });
    put(g, geo, [crumb, crust], [-0.14, 0.03, 0.02], [-Math.PI / 2, 0, 0.18], 0.95);
    put(g, geo, [crumb, crust], [0.2, 0.2, 0.06], [-Math.PI / 2, 0.06, -0.28], 0.95);
  }),
  roti: flat((g, r) => {
    const spots = [['#6e451a', 38, 4, 17, 0.8], ['#4f2f10', 60, 1, 5, 0.7], ['#e8d0a0', 60, 6, 30, 0.6]];
    disc(g, r, { base: '#d6b27a', spots, radius: 0.9, turn: 0.3 }); disc(g, r, { base: '#dab780', spots, radius: 0.88, y: 0.065, x: 0.07, z: -0.05, turn: 1.9 }); disc(g, r, { base: '#dcba84', spots, radius: 0.86, y: 0.13, x: -0.05, z: 0.02, turn: 4, wave: 0.045 });
  }),
  puri: flat((g, r) => {
    const skin = () => mat('#ffffff', { rough: 0.42, map: mottled(r, '#dc9f3f', [['#a7601a', 50, 8, 36, 0.6], ['#f6cd74', 50, 8, 32, 0.8]]) });
    for (const [x, z, y] of [[-0.42, -0.1, 0.17], [0.44, -0.2, 0.17], [0.08, 0.32, 0.3]]) { const b = ball(0.45, 40, 24); b.scale(1, 0.42, 1); put(g, rough(b, 0.014, 9, x * 5), skin(), [x, y, z], [(r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3]); }
  }),
  rice: riceDish(['#f6f1e4', '#efe8d6', '#fbf8ee'], (g, r) => leaves(g, r, 2, 0.14, 0.53)),
  'brown-rice': riceDish(['#bd9d6c', '#ab8857', '#d2b585', '#8f6c40']),
  'jeera-rice': riceDish(['#efe3c0', '#e7d6a6', '#f7efd8'], (g, r, at) => { onTop(g, r, at, ball(0.016, 8, 6), ['#5a3a14'], 110, 0.7, { scale: [3, 1, 1], lift: 0.035 }); leaves(g, r, 3, 0.2, 0.53); }),
  'lemon-rice': riceDish(['#efc73b', '#f4d352', '#e3b52a'], (g, r, at) => { onTop(g, r, at, ball(0.065, 12, 10), ['#a9601f', '#8e4d17'], 18, 0.64, { scale: [1.35, 0.85, 0.9], lift: 0.03 }); onTop(g, r, at, ball(0.018, 8, 6), ['#2c2013'], 40, 0.66, { lift: 0.035 }); leaves(g, r, 7, 0.45, 0.54, '#2f5f22', 0.11); wedge(g, [0.66, 0.02, 0.52], -0.9); }),
  'curd-rice': bowl((g, r, y) => { const at = mound(g, r, ['#f7f4ea', '#eeeade'], { radius: 0.56, tall: 0.22, n: 420, long: 1.9, size: 0.03 }); g.children.slice(-2).forEach((m) => { m.position.y += y - 0.02; }); const up = (x, z) => at(x, z) + y - 0.02; onTop(g, r, up, ball(0.018, 8, 6), ['#241a10'], 30, 0.42, { lift: 0.035 }); onTop(g, r, up, ball(0.035, 10, 8), ['#b8243c'], 7, 0.4, { lift: 0.04 }); leaves(g, r, 5, 0.3, y + 0.25, '#2f5f22', 0.1); }, 1.12),
  pulao: riceDish(['#efdfae', '#f5ead0', '#e4c98a'], (g, r, at) => { onTop(g, r, at, ball(0.06, 12, 10), ['#5f9a36'], 20, 0.68, { lift: 0.03 }); onTop(g, r, at, new THREE.BoxGeometry(0.09, 0.09, 0.09), ['#dc6a24'], 18, 0.68, { lift: 0.03 }); leaves(g, r, 5, 0.4, 0.55); }),
  'veg-biryani': riceDish(['#f4ead0', '#e8a52a', '#d9781f', '#f9f4e4'], (g, r, at) => { onTop(g, r, at, ball(0.06, 12, 10), ['#5f9a36'], 14, 0.66, { lift: 0.03 }); onTop(g, r, at, new THREE.BoxGeometry(0.11, 0.09, 0.1), ['#dc6a24', '#f0e2b4'], 18, 0.66, { lift: 0.03 }); onTop(g, r, at, ball(0.03, 8, 6), ['#7a3b10'], 40, 0.6, { scale: [2.4, 0.5, 1], lift: 0.045 }); leaves(g, r, 7, 0.45, 0.56); }),
  'chicken-biryani': riceDish(['#f4ead0', '#e8a52a', '#d46a1c', '#f9f4e4'], (g, r, at) => { for (const [x, z] of [[-0.34, 0.14], [0.3, -0.12], [0.16, 0.42]]) piece(g, r, '#8f4319', 0.2, [x, at(x, z) + 0.05, z], [1.2, 0.75, 0.9]); onTop(g, r, at, ball(0.03, 8, 6), ['#6f300c'], 40, 0.6, { scale: [2.4, 0.5, 1], lift: 0.045 }); leaves(g, r, 8, 0.45, 0.6); egg(g, r, [0.56, 0, 0.5], -0.6); }),
  khichdi: bowl((g, r, y) => { gravy(g, r, y, '#d8a52c', { gloss: 0.3, lumps: 0.09, garnish: false }); many(g, ball(0.028, 8, 6), mat('#efca62', { rough: 0.4 }), 150, (i, d) => { const [x, z] = spot(r, 0.46); d.position.set(x, y + 0.04 + r() * 0.02, z); d.scale.set(1.5, 0.7, 1); }); seeds(g, r, 26, 0.38, y + 0.08); put(g, ball(0.11, 24, 12), mat('#f6d05a', { rough: 0.05 }), [0.08, y + 0.05, -0.04], [], [1.3, 0.16, 1]); leaves(g, r, 6, 0.32, y + 0.1); }, 1.15),
  dal: bowl((g, r, y) => { gravy(g, r, y, '#dc9b1c', { oil: '#e2601a' }); seeds(g, r, 16, 0.3, y + 0.075); put(g, rough(new THREE.CapsuleGeometry(0.028, 0.2, 6, 12), 0.008, 30), mat('#a32613', { rough: 0.35 }), [-0.14, y + 0.09, 0.1], [0, 0.5, Math.PI / 2]); }),
  sambar: bowl((g, r, y) => { gravy(g, r, y, '#b85a17', { oil: '#d8350f', garnish: false }); for (const [c, x, z] of [['#e3762a', -0.22, 0.08], ['#7d8f2c', 0.18, -0.14], ['#f0e3cf', 0.12, 0.22]]) piece(g, r, c, 0.12, [x, y + 0.03, z], [1.1, 0.7, 0.9], 0.3, 0.06); put(g, new THREE.CylinderGeometry(0.055, 0.055, 0.42, 16), mat('#6e8a2a', { rough: 0.35 }), [-0.04, y + 0.06, -0.24], [0, 0.4, Math.PI / 2]); seeds(g, r, 18, 0.38, y + 0.07); leaves(g, r, 5, 0.34, y + 0.1, '#2f5f22', 0.1); }),
  rasam: bowl((g, r, y) => { gravy(g, r, y, '#a43512', { gloss: 0.06, lumps: 0.006, garnish: false }); seeds(g, r, 30, 0.42, y + 0.055); leaves(g, r, 7, 0.4, y + 0.07); piece(g, r, '#c8331c', 0.09, [0.16, y + 0.03, -0.1], [1.2, 0.5, 0.8], 0.2); }),
  rajma: bowl((g, r, y) => { gravy(g, r, y - 0.04, '#9a2f14', { oil: '#c0400f', garnish: false }); beans(g, r, y - 0.01, ['#6e1f14', '#82281a', '#5c170f'], 60, [1.45, 0.85, 0.9]); dice(g, r, 8, 0.3, y + 0.12, ['#efe6da', '#5c8f33'], 0.05); leaves(g, r, 5, 0.28, y + 0.14); }),
  chole: bowl((g, r, y) => { gravy(g, r, y - 0.04, '#8a4113', { oil: '#b8520f', garnish: false }); beans(g, r, y - 0.01, ['#c9903f', '#d9a452', '#b57b2f'], 62, [1, 0.92, 1], 0.078); dice(g, r, 7, 0.3, y + 0.13, ['#efdbe4', '#5c8f33'], 0.055); put(g, rough(new THREE.CapsuleGeometry(0.03, 0.26, 6, 12), 0.006, 30), mat('#4f7a1f', { rough: 0.3 }), [0.08, y + 0.15, 0.06], [0, -0.7, Math.PI / 2]); leaves(g, r, 4, 0.28, y + 0.14); }),
  'kala-chana': bowl((g, r, y) => { beans(g, r, y - 0.02, ['#5a3418', '#6b4020', '#48280f'], 80, [1.05, 0.95, 1], 0.08); dice(g, r, 16, 0.4, y + 0.14, ['#efe6da', '#c8402c', '#5c8f33'], 0.055); seeds(g, r, 16, 0.34, y + 0.13); leaves(g, r, 4, 0.3, y + 0.16); }),
  sprouts: bowl((g, r, y) => {
    beans(g, r, y - 0.02, ['#8c9b3f', '#a3ae52', '#76862f', '#c9c77a'], 64, [1.35, 0.85, 0.9], 0.066);
    const tail = new THREE.TorusGeometry(0.075, 0.014, 6, 18, Math.PI * 1.1), m = mat('#f4f0da', { rough: 0.35 });
    for (let i = 0; i < 40; i++) { const [x, z] = spot(r, 0.46); put(g, tail, m, [x, y + 0.1 + r() * 0.08, z], [r() * TAU, r() * TAU, r() * TAU]); }
    dice(g, r, 10, 0.36, y + 0.15, ['#c8402c', '#dc6a24'], 0.06);
  }),
  'soya-curry': bowl((g, r, y) => { gravy(g, r, y, '#a4480f', { oil: '#c8350c', garnish: false }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, d = i < 2 ? 0.08 : 0.32; piece(g, r, i % 2 ? '#7d431a' : '#90501f', 0.14, [Math.cos(a) * d, y + 0.05 + (i < 2 ? 0.05 : 0), Math.sin(a) * d], [1.05, 0.8, 1], 0.5, 0.28); } leaves(g, r, 5, 0.3, y + 0.18); }),
  tofu: bowl((g, r, y) => { cubes(g, r, '#f3ecd6', 0.24, 10, 0.4, y - 0.02, 0.5); seeds(g, r, 24, 0.36, y + 0.24, '#1f1810', 0.012); leaves(g, r, 4, 0.3, y + 0.26); }),
  paneer: bowl((g, r, y) => { cubes(g, r, '#fbf6e6', 0.25, 10, 0.4, y - 0.02, 0.6); leaves(g, r, 3, 0.25, y + 0.28); }),
  'paneer-curry': bowl((g, r, y) => { gravy(g, r, y, '#d65a18', { oil: '#e8871c', garnish: false }); cubes(g, r, '#f6e3bc', 0.21, 8, 0.38, y + 0.02, 0.35); const swirl = new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.5) * (0.08 + i * 0.011), y + 0.075, Math.sin(i * 0.5) * (0.08 + i * 0.011)))); put(g, new THREE.TubeGeometry(swirl, 90, 0.017, 8), mat('#fbf1dd', { rough: 0.2 })); leaves(g, r, 4, 0.2, y + 0.26); }),
  'palak-paneer': bowl((g, r, y) => { gravy(g, r, y, '#46671c', { gloss: 0.35, lumps: 0.05, garnish: false }); cubes(g, r, '#f7f0da', 0.2, 8, 0.38, y + 0.02); const swirl = new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.45 + 2) * 0.2, y + 0.08, Math.sin(i * 0.45 + 2) * 0.2))); put(g, new THREE.TubeGeometry(swirl, 50, 0.016, 8), mat('#f4ecd8', { rough: 0.2 })); }),
  'boiled-egg': flat((g, r) => { egg(g, r, [-0.38, 0, -0.05], 0.5); egg(g, r, [0.4, 0, 0.1], -0.7); leaves(g, r, 3, 0.12, 0.03); }),
  omelette: flat((g, r) => {
    const s = new THREE.Shape(); s.moveTo(-0.95, 0); s.absarc(0, 0, 0.95, Math.PI, 0, true); s.quadraticCurveTo(0, -0.12, -0.95, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 5, curveSegments: 48 });
    const tex = mottled(r, '#efbb2c', [['#b9741a', 50, 8, 34, 0.55], ['#f8da6a', 50, 8, 30, 0.8], ['#4c7a22', 60, 2, 6, 0.9], ['#b8392a', 34, 2, 5, 0.9]]); tex.repeat.set(0.55, 0.55); tex.offset.set(0.5, 0.2);
    put(g, geo, [mat('#ffffff', { rough: 0.45, map: tex }), mat('#e4a924', { rough: 0.5 })], [0, 0.07, 0.4], [-Math.PI / 2, 0, 0.14]);
    leaves(g, r, 4, 0.34, 0.25);
  }),
  'egg-bhurji': bowl((g, r, y) => { const dome = ball(0.54, 40, 20); dome.scale(1, 0.25, 1); put(g, rough(dome, 0.05, 9, 4), mat('#eab530', { rough: 0.5 }), [0, y - 0.05, 0]); for (let i = 0; i < 34; i++) { const [x, z] = spot(r, 0.44); piece(g, r, ['#f4c93c', '#f9dc6a', '#e9a922', '#fbeaa6'][i % 4], 0.085, [x, y + 0.04 + r() * 0.08, z], [1.2, 0.65, 1], 0.45, 0.3); } dice(g, r, 22, 0.42, y + 0.17, ['#4c7a22', '#c8402c', '#efdbe4'], 0.045); }),
  'egg-curry': bowl((g, r, y) => { gravy(g, r, y, '#a93c10', { oil: '#cf5a0e' }); egg(g, r, [-0.2, y - 0.08, 0.1], 0.5, 0.66); egg(g, r, [0.22, y - 0.08, -0.06], -0.9, 0.66); egg(g, r, [0.0, y - 0.1, 0.3], 2.2, 0.6); }),
  'chicken-curry': bowl((g, r, y) => { gravy(g, r, y, '#96300d', { oil: '#c9500c', garnish: false }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, d = i ? 0.3 : 0.02; piece(g, r, ['#a4521d', '#8c3f12', '#b4602a'][i % 3], i ? 0.17 : 0.21, [Math.cos(a) * d, y + 0.05 + (i ? 0 : 0.06), Math.sin(a) * d], [1.25, 0.8, 0.9]); } leaves(g, r, 7, 0.34, y + 0.22); }, 1.05),
  'grilled-chicken': flat((g, r) => {
    const skin = mat('#ffffff', { rough: 0.4, map: (() => paint((c, s) => { c.fillStyle = '#c57a33'; c.fillRect(0, 0, s, s); c.strokeStyle = '#5c2c0c'; c.lineWidth = 13; c.globalAlpha = 0.85; for (let i = -s; i < s * 2; i += 52) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + s * 0.5, s); c.stroke(); } c.globalAlpha = 0.4; c.fillStyle = '#e8a552'; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(r() * s, r() * s, 3 + r() * 12, 0, TAU); c.fill(); } }))() });
    for (const [x, z, t] of [[-0.2, -0.16, 0.3], [0.18, 0.3, -0.1]]) { const b = ball(0.45, 40, 24); b.scale(1.45, 0.42, 0.78); put(g, rough(b, 0.028, 5, x * 9), skin, [x, 0.19, z], [0, t, 0]); }
    wedge(g, [0.66, 0.02, -0.34], 0.7); leaves(g, r, 4, 0.14, 0.42);
  }),
  'fish-curry': bowl((g, r, y) => {
    gravy(g, r, y, '#a8300a', { oil: '#e0700f', garnish: false });
    for (const [x, z, t] of [[-0.21, 0.08, 0.5], [0.23, -0.1, -0.7], [0.08, 0.28, 2.4]]) {
      const steak = new THREE.Group(); steak.position.set(x, y + 0.07, z); steak.rotation.set(0.06, t, 0.05); g.add(steak);
      put(steak, rough(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 40, 3, false, 0.5, TAU - 1), 0.012, 12, x * 8), mat('#d8955c', { rough: 0.3 }), [0, 0, 0], [], [1.25, 1, 0.9]);
      put(steak, new THREE.CylinderGeometry(0.206, 0.206, 0.124, 40, 1, true, 0.5, TAU - 1), mat('#7f858a', { rough: 0.25, metal: 0.55, side: THREE.DoubleSide }), [0, 0, 0], [], [1.25, 1, 0.9]);
      put(steak, ball(0.028), mat('#f4e9d6'), [0, 0.062, 0]);
      for (const a of [0.7, 2.44, -0.9]) put(steak, new THREE.BoxGeometry(0.15, 0.006, 0.012), mat('#b4713e'), [Math.cos(a) * 0.09, 0.062, Math.sin(a) * 0.07], [0, -a, 0]);
    }
    put(g, rough(new THREE.CapsuleGeometry(0.028, 0.3, 6, 12), 0.006, 30), mat('#4f7a1f', { rough: 0.3 }), [-0.08, y + 0.13, -0.24], [0, 0.3, Math.PI / 2]);
    leaves(g, r, 5, 0.34, y + 0.15, '#2f5f22', 0.09);
  }, 1.05),
  'fish-fry': flat((g, r) => {
    const crust = mat('#ffffff', { rough: 0.45, map: mottled(r, '#b9461a', [['#6d2208', 90, 4, 22, 0.7], ['#e58a2a', 60, 4, 18, 0.8], ['#f1c25a', 70, 1, 4, 0.8]]) });
    for (const [x, z, t] of [[-0.2, -0.2, 0.25], [0.12, 0.28, -0.12]]) { const b = ball(0.5, 40, 24); b.scale(1.45, 0.24, 0.6); put(g, rough(b, 0.016, 12, x * 9), crust, [x, 0.12, z], [0, t, 0]); }
    wedge(g, [0.66, 0.02, -0.36], 0.7); for (let i = 0; i < 3; i++) put(g, new THREE.TorusGeometry(0.17 - i * 0.02, 0.014, 8, 40), mat('#d99ab8', { rough: 0.3 }), [-0.5 + i * 0.1, 0.04 + i * 0.02, 0.44], [Math.PI / 2 + i * 0.15, 0.1 * i, 0]);
    leaves(g, r, 3, 0.2, 0.28);
  }),
  'mutton-curry': bowl((g, r, y) => { gravy(g, r, y, '#6f2408', { oil: '#a8340a', garnish: false }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.4, d = i ? 0.3 : 0; piece(g, r, ['#5f2a12', '#4c1f0c', '#733418'][i % 3], 0.18, [Math.cos(a) * d, y + 0.06 + (i ? 0 : 0.05), Math.sin(a) * d], [1.2, 0.85, 0.95], 0.3, 0.22); } leaves(g, r, 6, 0.34, y + 0.24); }, 1.05),
  'mixed-sabzi': bowl((g, r, y) => { gravy(g, r, y - 0.05, '#c97a1c', { garnish: false }); dice(g, r, 46, 0.45, y + 0.02, ['#dc6a24', '#5f9a36', '#ead9a2', '#7aa83c'], 0.13, 0.12); beans(g, r, y + 0.02, ['#5f9a36'], 14, [1, 1, 1], 0.058); leaves(g, r, 5, 0.3, y + 0.21); }),
  'aloo-gobi': bowl((g, r, y) => { gravy(g, r, y - 0.07, '#c88515', { garnish: false }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, d = i < 3 ? 0.1 : 0.34; if (i % 2) piece(g, r, '#e9a921', 0.15, [Math.cos(a) * d, y + 0.03 + (i < 3 ? 0.09 : 0), Math.sin(a) * d], [1.15, 0.8, 1], 0.45, 0.08); else piece(g, r, '#f1dfa3', 0.15, [Math.cos(a) * d, y + 0.03 + (i < 3 ? 0.09 : 0), Math.sin(a) * d], [1, 0.95, 1], 0.6, 0.4); } leaves(g, r, 7, 0.34, y + 0.24); }),
  'aloo-sabzi': bowl((g, r, y) => { gravy(g, r, y - 0.07, '#c07a10', { garnish: false }); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, d = i < 3 ? 0.11 : 0.34; piece(g, r, i % 2 ? '#e5a81f' : '#efbc36', 0.155, [Math.cos(a) * d, y + 0.02 + (i < 3 ? 0.1 : 0), Math.sin(a) * d], [1.15, 0.8, 1], 0.4, 0.07); } seeds(g, r, 24, 0.34, y + 0.2); leaves(g, r, 6, 0.32, y + 0.22); }),
  bhindi: bowl((g, r, y) => {
    const ring = new THREE.CylinderGeometry(0.095, 0.095, 0.09, 5), eye = new THREE.CylinderGeometry(0.052, 0.052, 0.094, 5), green = mat('#557a1e', { rough: 0.45 }), pale = mat('#c6cd7e', { rough: 0.5 });
    for (let i = 0; i < 40; i++) { const [x, z] = spot(r, 0.46), at = [x, y + (1 - (x * x + z * z) * 3) * 0.12 + r() * 0.05, z], rot = [(r() - 0.5) * 1.2, r() * TAU, (r() - 0.5) * 1.2]; put(g, ring, green, at, rot); put(g, eye, pale, at, rot); }
    dice(g, r, 10, 0.36, y + 0.15, ['#dc9a9a', '#c8782a'], 0.06);
  }),
  'cabbage-poriyal': bowl((g, r, y) => { const dome = ball(0.54, 40, 20); dome.scale(1, 0.24, 1); put(g, dome, mat('#b9c47c', { rough: 0.6 }), [0, y - 0.05, 0]); many(g, new THREE.TorusGeometry(0.11, 0.018, 5, 14, Math.PI * 0.8), mat('#ffffff', { rough: 0.45 }), 150, (i, d) => { const [x, z] = spot(r, 0.42); d.position.set(x, y + (1 - (x * x + z * z) * 3.4) * 0.1 + r() * 0.05, z); d.rotation.set(-Math.PI / 2 + (r() - 0.5), r() - 0.5, r() * TAU); return ['#dfe5a8', '#c4d27f', '#f0f0c8', '#a9bd5a'][i % 4]; }); seeds(g, r, 28, 0.38, y + 0.17); onTop(g, r, () => y + 0.13, new THREE.BoxGeometry(0.06, 0.05, 0.05), ['#dc6a24', '#f6f2e6'], 30, 0.4); leaves(g, r, 4, 0.3, y + 0.2, '#2f5f22', 0.1); }),
  avial: bowl((g, r, y) => { gravy(g, r, y - 0.05, '#e3d9a4', { gloss: 0.4, lumps: 0.06, garnish: false }); const rod = new THREE.BoxGeometry(0.075, 0.075, 0.33), tones = ['#5c8230', '#e07a2c', '#eee3c0', '#86a83a', '#d9c36a'].map((c) => mat(c, { rough: 0.45 })); for (let i = 0; i < 26; i++) { const [x, z] = spot(r, 0.34); put(g, rod, tones[i % 5], [x, y + 0.03 + r() * 0.1, z], [(r() - 0.5) * 0.4, r() * TAU, (r() - 0.5) * 0.4]); } leaves(g, r, 6, 0.3, y + 0.19, '#2f5f22', 0.11); }),
  salad: flat((g, r) => {
    const slice = (x, z, y, radius, rind, flesh, pips) => { put(g, new THREE.CylinderGeometry(radius, radius, 0.075, 40), mat(rind, { rough: 0.35 }), [x, y, z], [(r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25]); put(g, new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, 0.082, 40), mat(flesh, { rough: 0.25 }), [x, y, z]); if (pips) for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; put(g, ball(0.022, 8, 6), mat(pips), [x + Math.cos(a) * radius * 0.4, y + 0.042, z + Math.sin(a) * radius * 0.4], [0, -a, 0], [1.6, 0.4, 1]); } };
    for (let i = 0; i < 4; i++) slice(-0.6 + i * 0.22, -0.32 + i * 0.06, 0.06 + i * 0.03, 0.3, '#3f6b26', '#d6e8b4', '#f2f0d0');
    for (let i = 0; i < 4; i++) slice(0.1 + i * 0.2, 0.1 + i * 0.1, 0.06 + i * 0.035, 0.27, '#b3231a', '#e6492f', '#f6d27a');
    for (let i = 0; i < 4; i++) put(g, new THREE.TorusGeometry(0.2 - (i % 2) * 0.05, 0.022, 10, 48), mat('#b35a8a', { rough: 0.3 }), [-0.36 + i * 0.11, 0.08 + i * 0.02, 0.4 - i * 0.04], [Math.PI / 2 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, 0]);
    dice(g, r, 22, 0.3, 0.06, ['#e07a2c'], 0.085, 0.1); leaves(g, r, 8, 0.6, 0.2);
  }),
  'coconut-chutney': chutney('#e9e4cc', (g, r, y) => put(g, rough(new THREE.CapsuleGeometry(0.025, 0.17, 6, 12), 0.008, 30), mat('#9c2412', { rough: 0.35 }), [0.1, y + 0.1, -0.08], [0, 1, Math.PI / 2])),
  'tomato-chutney': chutney('#b42e12'),
  'mint-chutney': chutney('#4f7d1c'),
  ghee: bowl((g, r, y) => { gravy(g, r, y, '#f0b92a', { gloss: 0.02, lumps: 0.004, garnish: false }); }, 0.8),
  curd: bowl((g, r, y) => { gravy(g, r, y, '#f8f5ec', { gloss: 0.3, lumps: 0.03, garnish: false }); const swirl = new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.42) * (0.04 + i * 0.01), y + 0.07, Math.sin(i * 0.42) * (0.04 + i * 0.01)))); put(g, new THREE.TubeGeometry(swirl, 90, 0.024, 8), mat('#fdfbf4', { rough: 0.3 })); leaves(g, r, 1, 0.05, y + 0.11, '#3f7a2c', 0.12); }),
  buttermilk: cup((g, r) => glass(g, r, '#eeead8', 0.86, (y) => { leaves(g, r, 5, 0.24, y + 0.02); seeds(g, r, 22, 0.3, y + 0.01, '#4a3a1c', 0.012); })),
  lassi: cup((g, r) => glass(g, r, '#f3e2b4', 0.96, (y) => { put(g, rough(new THREE.TorusGeometry(0.22, 0.12, 12, 48), 0.03, 14), mat('#fbf1d2', { rough: 0.8 }), [0, y - 0.02, 0], [-Math.PI / 2]); dice(g, r, 12, 0.2, y + 0.11, ['#8aa843', '#c98a3a'], 0.045); })),
  milk: cup((g, r) => glass(g, r, '#f6f3ea', 0.92)),
  chai: cup((g, r) => glass(g, r, '#a9642a', 0.82, (y) => put(g, new THREE.TorusGeometry(0.3, 0.045, 10, 48), mat('#d29a5a', { rough: 0.7 }), [0, y - 0.01, 0], [-Math.PI / 2]))),
  coffee: cup((g) => { put(g, lathe([[0, 0.02], [0.5, 0.02], [0.66, 0.06], [0.74, 0.26], [0.79, 0.27], [0.75, 0.29], [0.68, 0.22], [0.62, 0.08], [0, 0.07]]), steel()); const t = new THREE.Group(); t.position.y = 0.07; g.add(t); tumbler(t, '#8a5426', '#c99458'); }),
  banana: flat((g, r) => {
    const skin = () => mat('#ffffff', { rough: 0.45, map: mottled(r, '#eec12c', [['#b98a12', 40, 8, 30, 0.5], ['#f7da5c', 40, 8, 30, 0.7], ['#5f3d0d', 60, 1, 3, 0.8]], true) });
    for (const [off, lift, turn] of [[-0.12, 0.17, 0], [0.34, 0.19, 0.12]]) {
      const curve = new THREE.CatmullRomCurve3([[-0.95, 0.05, -0.28], [-0.45, 0, 0.08], [0.1, 0, 0.18], [0.6, 0, 0.02], [0.92, 0.1, -0.32]].map((p) => new THREE.Vector3(...p)));
      const geo = new THREE.TubeGeometry(curve, 80, 0.19, 7, false), p = geo.attributes.position, mid = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 8) / 80, k = Math.min(1, 0.22 + Math.sin(Math.PI * u) ** 0.42 * 0.9); curve.getPointAt(u, mid); p.setXYZ(i, mid.x + (p.getX(i) - mid.x) * k, mid.y + (p.getY(i) - mid.y) * k, mid.z + (p.getZ(i) - mid.z) * k); }
      geo.computeVertexNormals();
      put(g, geo, skin(), [0, lift, off], [0, turn, 0]);
      for (const t of [0, 1]) { const at = curve.getPointAt(t); put(g, new THREE.CylinderGeometry(0.035, 0.05, 0.14, 8), mat('#4a3210', { rough: 0.7 }), [at.x * Math.cos(turn) + at.z * Math.sin(turn), at.y + lift, off - at.x * Math.sin(turn) + at.z * Math.cos(turn)], [0, turn, t ? -1.1 : 1.1]); }
    }
  }),
  apple: flat((g, r) => {
    const skin = mat('#ffffff', { rough: 0.3, side: THREE.DoubleSide, map: mottled(r, '#b92a20', [['#7d1210', 40, 12, 50, 0.6], ['#e7a43a', 24, 10, 40, 0.45], ['#f3c99a', 200, 1, 2, 0.6]], true) });
    // turned so that the join of the skin is at the back
    put(g, lathe([[0, 0.12], [0.2, 0.02], [0.42, 0.07], [0.58, 0.34], [0.58, 0.62], [0.46, 0.86], [0.26, 0.95], [0.08, 0.9], [0.001, 0.84]], 80), skin, [-0.2, 0, -0.1], [0, Math.PI, 0]);
    put(g, new THREE.CylinderGeometry(0.022, 0.028, 0.26, 10), mat('#54381a'), [-0.18, 0.96, -0.1], [0, 0, -0.25]);
    leaves(g, r, 1, 0, 1.0, '#4c8a2c', 0.2);
    appleWedge(g, [0.72, 0.36, 0.34], -0.45, skin);
  }),
  guava: flat((g, r) => {
    const skin = mat('#ffffff', { rough: 0.5, map: mottled(r, '#9dbb3c', [['#c8d668', 40, 10, 44, 0.7], ['#6f8c22', 180, 1, 4, 0.7]], true) });
    put(g, rough(ball(0.5, 48, 32), 0.012, 9), skin, [-0.3, 0.48, -0.12], [0.2, 0, 0.3]);
    put(g, new THREE.CylinderGeometry(0.04, 0.02, 0.09, 8), mat('#54381a'), [-0.45, 0.97, -0.12], [0, 0, 0.3]);
    put(g, new THREE.SphereGeometry(0.46, 40, 20, 0, TAU, Math.PI / 2, Math.PI / 2), skin, [0.46, 0.45, 0.3], [-0.2, 0, -0.12]);
    const cut = new THREE.Group(); cut.position.set(0.46, 0.45, 0.3); cut.rotation.set(-0.2, 0, -0.12); g.add(cut);
    put(cut, new THREE.CircleGeometry(0.46, 48), mat('#eef0d4', { rough: 0.45 }), [0, 0.001, 0], [-Math.PI / 2]);
    put(cut, new THREE.CircleGeometry(0.28, 48), mat('#ee8f98', { rough: 0.4 }), [0, 0.004, 0], [-Math.PI / 2]);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; put(cut, ball(0.02, 8, 6), mat('#f6e2b8'), [Math.cos(a) * 0.17, 0.01, Math.sin(a) * 0.17]); }
  }),
  orange: flat((g, r) => {
    const peel = mat('#e8820f', { rough: 0.42 });
    put(g, rough(ball(0.5, 64, 48), 0.009, 22), peel, [-0.34, 0.49, -0.16]);
    put(g, new THREE.CylinderGeometry(0.04, 0.05, 0.05, 10), mat('#4f6a1c'), [-0.34, 0.99, -0.16]);
    leaves(g, r, 1, 0, 1.01, '#4c8a2c', 0.22);
    for (const [x, z, t] of [[0.42, 0.3, 0.2], [0.7, -0.16, -0.3]]) {
      put(g, new THREE.CylinderGeometry(0.34, 0.34, 0.09, 40), peel, [x, 0.06, z], [0.08, 0, t * 0.3]);
      put(g, new THREE.CylinderGeometry(0.29, 0.29, 0.096, 40), mat('#fbb53a', { rough: 0.2 }), [x, 0.061, z], [0.08, 0, t * 0.3]);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; put(g, new THREE.BoxGeometry(0.27, 0.006, 0.014), mat('#fdeecb'), [x + Math.cos(a) * 0.135, 0.113 - Math.sin(a) * 0.011, z + Math.sin(a) * 0.135], [0.08, -a, t * 0.3]); }
    }
  }),
  mango: bowl((g, r, y) => { cubes(g, r, '#f5a80f', 0.25, 12, 0.4, y - 0.03, 0.22); leaves(g, r, 2, 0.1, y + 0.3, '#3f7a2c', 0.12); }),
  papaya: bowl((g, r, y) => { cubes(g, r, '#ee6a1c', 0.25, 12, 0.4, y - 0.03, 0.25); seeds(g, r, 8, 0.2, y + 0.32, '#1d1a14', 0.024); }),
  dates: flat((g, r) => { const skin = mat('#4a1d0c', { rough: 0.24 }); for (const [x, z, t, y] of [[-0.4, -0.1, 0.4, 0.17], [0.12, -0.24, -0.5, 0.17], [0.46, 0.18, 1.1, 0.17], [-0.12, 0.3, -0.2, 0.17], [0.02, 0.02, 0.7, 0.4]]) { const b = new THREE.CapsuleGeometry(0.17, 0.3, 12, 24); put(g, rough(b, 0.024, 14, x * 11), skin, [x, y, z], [0, t, Math.PI / 2], [0.92, 1, 1]); } }),
  peanuts: bowl((g, r, y) => { beans(g, r, y - 0.02, ['#b6652c', '#9d4f1f', '#c98443', '#e3bd85'], 74, [1.5, 0.95, 1], 0.07); }, 0.92),
  'roasted-chana': bowl((g, r, y) => { beans(g, r, y - 0.02, ['#d9a54a', '#c48c33', '#e8c06a', '#a9702a'], 78, [1.1, 0.95, 1], 0.074); }, 0.92),
  almonds: flat((g, r) => {
    const nut = ball(0.15, 24, 16); const p = nut.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setX(i, x * 1.55); p.setZ(i, p.getZ(i) * (1 - Math.max(0, x / 0.15) * 0.45)); p.setY(i, p.getY(i) * 0.55); }
    nut.computeVertexNormals();
    const skin = mat('#ffffff', { rough: 0.55, map: mottled(r, '#a5601f', [['#7a3f10', 90, 3, 12, 0.7], ['#c8873c', 60, 3, 12, 0.7]]) });
    for (let i = 0; i < 11; i++) { const [x, z] = i < 8 ? [Math.cos(i * 0.82) * 0.46 + (r() - 0.5) * 0.2, Math.sin(i * 0.82) * 0.42] : [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3]; put(g, rough(nut.clone(), 0.004, 40, i), skin, [x, i < 8 ? 0.09 : 0.2, z], [(r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.4]); }
  }),
};

/** A surface from a function of (u, v) in 0..1, for shapes that are folded or curled. */
function sheet(fn, nu = 48, nv = 24) {
  const pos = [], uv = [], idx = [], out = [0, 0, 0, 0, 0];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { fn(i / nu, j / nv, out); pos.push(out[0], out[1], out[2]); uv.push(out[3], out[4]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}
/** A dosa folded over: a thin golden half circle, airy along the fold, with the spiral left by the ladle. */
function folded(g, r, base, ring, dark) {
  const tex = paint((c, s) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 70; i++) { const x = r() * s, y = r() * s, rad = 8 + r() * 44, grad = c.createRadialGradient(x, y, 0, x, y, rad); grad.addColorStop(0, i % 3 ? ring : dark); grad.addColorStop(1, 'transparent'); c.globalAlpha = 0.4; c.fillStyle = grad; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    c.lineCap = 'round';
    for (let i = 0; i < 13; i++) { c.globalAlpha = 0.38 + r() * 0.25; c.strokeStyle = i % 2 ? ring : '#f7d58a'; c.lineWidth = 5 + r() * 9; c.beginPath(); c.ellipse(s / 2, s * 0.98, s * (0.05 + i * 0.042), s * (0.08 + i * 0.075), 0, Math.PI * (1.02 + r() * 0.1), Math.PI * (1.98 - r() * 0.1)); c.stroke(); }
    for (let i = 0; i < 900; i++) { c.globalAlpha = 0.35 + r() * 0.4; c.fillStyle = i % 2 ? dark : '#fbe3a8'; c.beginPath(); c.arc(r() * s, r() * s, 0.6 + r() * 1.8, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }, 512);
  const skin = mat('#ffffff', { rough: 0.36, map: tex, side: THREE.DoubleSide });
  const body = new THREE.Group(); body.position.set(0, 0, 0.36); body.rotation.y = 0.3; g.add(body);
  const R = 1.06, ripple = (x, d) => 0.016 * Math.sin(x * 9 + d * 7) + 0.012 * Math.sin(d * 17);
  const half = (top) => sheet((u, v, o) => {
    const a = u * Math.PI, x = Math.cos(a) * R * (top ? v * 0.98 : v), d = Math.sin(a) * R * v * (top ? 0.9 : 0.98);
    o[0] = x; o[1] = (top ? 0.05 + 0.25 * Math.sqrt(Math.max(0, 1 - d / (R * 0.92))) * (1 - (x / R) ** 4) : 0.025) + ripple(x, d) * (top ? 1.6 : 0.6); o[2] = -d; o[3] = x / (2 * R) + 0.5; o[4] = d / R;
  });
  put(body, half(false), skin); put(body, half(true), skin);
  put(body, sheet((u, v, o) => { const x = (u * 2 - 1) * R * 0.99, t = v * Math.PI, high = 0.05 + 0.25 * (1 - (x / R) ** 4), mid = (high + 0.025) / 2; o[0] = x; o[1] = mid - Math.cos(t) * (high - mid) + ripple(x, 0) * 1.3; o[2] = Math.sin(t) * 0.11 * (1 - (x / R) ** 6); o[3] = u; o[4] = v * 0.12; }, 48, 10), skin);
  return body;
}

// ---------- the studio ----------
let kit = null, idle = 0;
function studio() {
  if (kit) return kit;
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // A small room with soft lamps, so steel has something to reflect.
  const room = new THREE.Scene();
  room.background = new THREE.Color('#2b2d31');
  const lamp = (colour, power, w, h, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m); };
  lamp('#fff2dc', 5, 6, 4, [-4, 6, 2]); lamp('#e8f0ff', 2.2, 2, 6, [6, 2, 1]); lamp('#ffffff', 1.6, 9, 2, [0, 3, -6]); lamp('#83868e', 1, 14, 14, [0, -5, 0]); lamp('#f4ead8', 1.2, 4, 3, [1, 2, 7]);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.035).texture;
  pm.dispose();
  room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  // Materials are kept until the studio closes: throwing one away also throws away its compiled shader.
  return (kit = { renderer, canvas, env, materials: [] });
}
function close() {
  if (!kit) return;
  for (const m of kit.materials) m.dispose();
  kit.env.dispose(); kit.renderer.dispose(); kit.renderer.forceContextLoss();
  brushed?.dispose(); brushed = null; kit = null;
}

function shot({ width, height, frameW, frameH, look, shadow, build }) {
  const { renderer, canvas, env, materials } = studio();
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.75;
  const camera = new THREE.OrthographicCamera(-frameW / 2, frameW / 2, frameH / 2, -frameH / 2, 0.1, 60);
  camera.position.set(0, look + SIN * 12, COS * 12);
  camera.lookAt(0, look, 0);
  scene.add(new THREE.HemisphereLight('#fff4e2', '#2a241f', 0.55));
  const key = new THREE.DirectionalLight('#fff0da', 2.1);
  key.position.set(-3.2, 6, 2.6); key.castShadow = true; key.shadow.mapSize.set(768, 768); key.shadow.radius = 5; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 16 });
  const fill = new THREE.DirectionalLight('#dce6ff', 0.55);
  fill.position.set(4, 2.5, 1);
  scene.add(key, fill);
  build(scene);
  renderer.render(scene, camera);
  // toBlob takes its copy now and packs it away from the main thread.
  const picture = new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(URL.createObjectURL(b)) : no(new Error('no picture'))), 'image/webp', 0.92));
  scene.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat().filter(Boolean)) { if (m.map) m.map.dispose(); materials.push(m); }
    if (o.isInstancedMesh) o.dispose();
  });
  key.shadow.dispose?.();
  return picture;
}

/** A soft dark pool under things, so they sit on the surface and do not float. */
function pool(scene, radius, strength) {
  const tex = paint((g, s) => { const a = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); a.addColorStop(0, `rgba(0,0,0,${strength})`); a.addColorStop(0.62, `rgba(0,0,0,${strength * 0.6})`); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, 0, s, s); }, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(0.08, -0.004, 0.05); scene.add(m);
}

function dishShot(id, variant) {
  const look = LOOKS[id] ?? bowl((g, r, y) => gravy(g, r, y, '#b98a3c', {}));
  const portrait = variant === 'portrait';
  const size = look.size ?? 1;
  const onPlate = portrait && look.v === 'flat';
  // Portraits are framed closely to their vessel; bare dishes all share one scale so they sit true on the thali.
  const tall = id === 'lassi' || id === 'buttermilk' || id === 'milk' || id === 'chai';
  const frame = !portrait ? SPRITE.w : look.v === 'katori' ? 1.62 * size : look.v === 'own' ? 1.75 : 2.34;
  const lookAt = !portrait ? SPRITE.look : look.v === 'katori' ? 0.2 * size : look.v === 'own' ? (tall ? 0.55 : 0.34) : 0.12;
  return shot({
    width: 420, height: 420, frameW: frame, frameH: frame, look: lookAt, shadow: 2,
    build(scene) {
      const r = seeded(id);
      // The shadow must fade out inside the picture, or a light page shows the picture's square edge.
      pool(scene, Math.min(frame / 2 - 0.12, onPlate ? 1.35 : look.v === 'katori' ? 0.95 * size : look.v === 'own' ? 0.7 : 1.05), 0.42);
      const g = new THREE.Group(); scene.add(g);
      if (onPlate) smallPlate(g, seeded('plate'));
      const food = new THREE.Group(); g.add(food);
      if (look.v === 'katori') {
        const y = katori(food, size);
        const inner = new THREE.Group(); inner.scale.set(size, 1, size); food.add(inner);
        look.make(inner, r, y);
      } else {
        look.make(food, r, 0);
        if (onPlate) food.position.y = 0.04;
        if (look.v === 'flat' && !portrait) food.scale.setScalar(0.92);
        if (look.v === 'own' && !portrait) food.scale.setScalar(0.95);
      }
    },
  });
}
const thaliShot = (light) => shot({
  width: 1000, height: 750, frameW: THALI.w, frameH: THALI.h, look: THALI.look, shadow: 3.2,
  build(scene) {
    pool(scene, 2.4, light ? 0.34 : 0.55); thali(scene, light);
    if (light) { scene.environmentIntensity = 1.25; scene.add(new THREE.AmbientLight('#fffaf0', 0.28)); }
  },
});

// ---------- the queue ----------
const done = new Map(), asked = new Map(), queue = [];
let working = false, can = null;

/** Drawn without WebGL: a quiet bowl, so nothing is ever a broken picture. */
const FALLBACK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><ellipse cx="60" cy="62" rx="46" ry="20" fill="#c9ccd0"/><path d="M14 62c2 26 22 38 46 38s44-12 46-38c-8 12-26 18-46 18s-38-6-46-18Z" fill="#8d9196"/><ellipse cx="60" cy="61" rx="38" ry="14" fill="#c98f36"/><path d="M50 40c-6-8 6-12 0-20M68 42c-6-8 6-12 0-20" fill="none" stroke="#aca89d" stroke-width="3" stroke-linecap="round"/></svg>')}`;
const EMPTY_PLATE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><ellipse cx="200" cy="160" rx="188" ry="132" fill="#8d9196"/><ellipse cx="200" cy="152" rx="188" ry="132" fill="#c3c6c9"/><ellipse cx="200" cy="154" rx="164" ry="112" fill="#aeb2b7"/></svg>')}`;

function next() {
  if (working) return;
  working = true;
  clearTimeout(idle);
  const step = async () => {
    const job = queue.shift();
    if (!job) { working = false; idle = setTimeout(close, 6000); return; }
    let url = job.key.startsWith('thali') ? EMPTY_PLATE : FALLBACK;
    can ??= webgl();
    if (can) { try { url = await (job.key.startsWith('thali') ? thaliShot(job.light) : dishShot(job.id, job.variant)); } catch (e) { console.warn('dish picture', job.key, e?.message); close(); } }
    done.set(job.key, url);
    asked.delete(job.key);
    job.resolve(url);
    // One picture per turn of the event loop keeps taps and scrolling alive.
    setTimeout(step, 0);
  };
  setTimeout(step, 30);
}
function order(key, job, urgent) {
  if (done.has(key)) return Promise.resolve(done.get(key));
  let p = asked.get(key);
  if (!p) {
    let resolve;
    p = new Promise((r) => { resolve = r; });
    asked.set(key, p);
    queue[urgent ? 'unshift' : 'push']({ ...job, key, resolve });
    next();
  }
  return p;
}
export const dishImage = (id, variant = 'portrait', { urgent = false } = {}) => order(`${byFood(id) ? id : '?'}:${variant}`, { id, variant }, urgent);
export const thaliImage = (light = false) => order(light ? 'thali:light' : 'thali', { light }, true);
/** Already drawn pictures, for markup that should not blink. */
export const ready = (id, variant = 'portrait') => done.get(`${byFood(id) ? id : '?'}:${variant}`) ?? null;

/** `<img data-dish="id" data-look="bare">` markup that hydrate() fills; ready pictures are written in at once. */
export function imgTag(id, variant = 'portrait', cls = '') {
  const have = ready(id, variant);
  return `<img class="fd-art ${cls}" alt="" draggable="false" data-dish="${id}" data-look="${variant}"${have ? ` src="${have}"` : ''}>`;
}
export const thaliTag = () => `<img class="fd-thali-base" alt="" draggable="false" data-thali${done.has('thali') ? ` src="${done.get('thali')}"` : ''}>`;

/** Fills every empty picture under `root`, those in view first. `onShow(img)` lets the screen bring it in. */
export function hydrate(root, onShow = null) {
  const fill = (img, urgent) => {
    const get = img.hasAttribute('data-thali') ? thaliImage() : dishImage(img.dataset.dish, img.dataset.look, { urgent });
    get.then((url) => { if (img.isConnected && !img.getAttribute('src')) { img.src = url; onShow?.(img); } });
  };
  const todo = [...root.querySelectorAll('img[data-thali]:not([src]), img[data-dish]:not([src])')];
  if (!globalThis.IntersectionObserver) { todo.forEach((img) => fill(img, false)); return () => {}; }
  const eyes = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { eyes.unobserve(e.target); fill(e.target, false); } }, { rootMargin: '200px' });
  for (const img of todo) eyes.observe(img);
  return () => eyes.disconnect();
}
