// How Tara moves: each mood is a pose and a face; springs carry her between them and small
// layers (breath, blink, glance, swing) keep her alive.
import { THREE, createStage } from './stage3d.js';
import { createFace, FACE } from './companion-face.js';
import { makeMaterials, buildTara } from './companion-model.js';

const { Vector3, Matrix4 } = THREE;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* arm: elbow xyz, wrist xyz, finger direction, palm direction, curl */
const REST = [-0.92, -1.86, 0.02, -0.96, -2.27, 0.2, -0.12, -1, 0.12, 0.75, 0, 0.66, 0.38];
const mirror = (a) => a.map((v, i) => (i === 0 || i === 3 || i === 6 || i === 9 ? -v : v));
const ARM = 13;

/* head: tilt down, turn, roll; body: x, y, roll, lean */
const still = [0, 0, 0, 0, 0, 0, 0];
const face = (o) => FACE.map((k) => ({ smile: 0.75, ...o })[k] ?? 0);

const MOODS = {
  idle: { a: REST, b: mirror(REST), body: still, face: face({}) },
  wave: {
    a: [-1.2, -1.5, 0.2, -1.47, -0.72, 0.55, -0.12, 1, 0, 0, 0, 1, 0], b: mirror(REST),
    body: [0, -0.06, 0.1, 0.02, 0, -0.025, 0], face: face({ smile: 1, open: 0.55, brow: 0.5 }),
  },
  celebrate: {
    a: [-1.25, -1.3, 0.15, -1.47, -0.52, 0.5, -0.38, 1, 0, 0, 0, 1, 0], b: mirror([-1.25, -1.3, 0.15, -1.47, -0.52, 0.5, -0.38, 1, 0, 0, 0, 1, 0]),
    body: [-0.08, 0, 0, 0, 0, 0, 0], face: face({ smile: 1, open: 0.95, happy: 1, brow: 1 }),
  },
  listen: {
    a: [-1.5, -1.42, 0.25, -1.36, -0.55, 0.42, 0.04, 1, -0.05, 0.75, 0, 0.66, 0.26], b: mirror(REST),
    body: [0.03, 0.14, 0.15, -0.03, 0, 0.035, 0], face: face({ smile: 0.5, brow: 0.8, gx: -0.35 }),
  },
  think: {
    a: [-1.05, -1.78, 0.48, -0.46, -1.13, 1.05, 0.66, 0.76, -0.04, 0.3, -0.1, -1, 0.6],
    b: [0.92, -1.93, 0.25, 0.08, -1.9, 0.76, -1, 0.05, 0.1, 0, 0.25, -0.97, 0.45],
    body: [-0.07, -0.1, -0.12, 0, 0, -0.02, 0], face: face({ smile: 0.1, smirk: 0.8, skew: 1, brow: 0.25, gx: 0.75, gy: 0.85 }),
  },
  talk: {
    a: [-1.08, -1.82, 0.25, -1.08, -1.66, 0.82, -0.42, 0.55, 0.55, 0.25, 0.45, 0.85, 0.08], b: mirror(REST),
    body: [0, 0, 0.035, 0, 0, 0, 0.01], face: face({ smile: 0.65, brow: 0.3 }),
  },
  calm: {
    a: [-1.22, -1.72, 0.55, -0.93, -1.14, 0.95, -0.2, 1, 0.02, 1, 0.1, 0.12, 0.05],
    b: [-0.1, -2.0, 0.8, -0.71, -1.22, 1.01, -0.34, 1, -0.06, -1, 0.1, 0.12, 0.05],
    body: [0.08, -0.06, 0.24, -0.02, -0.04, 0.02, 0], face: face({ smile: 0.55, lid: 1, brow: -0.1 }),
  },
  concern: {
    a: [-0.96, -1.98, 0.45, -0.21, -1.66, 0.88, 0.75, 0.62, 0, 0.5, 0, -0.85, 0.72],
    b: mirror([-0.96, -1.98, 0.45, -0.19, -1.72, 0.92, 0.75, 0.55, 0.05, 0.5, 0, -0.85, 0.72]),
    body: [0.09, 0, -0.14, 0, -0.03, 0, 0.05], face: face({ smile: -0.55, tilt: 1, brow: 0.45 }),
  },
};
const ONESHOT = { wave: 2600, celebrate: 2800 };
const NAMES = Object.keys(MOODS);
const flat = (m) => Float32Array.from([...m.a, ...m.b, ...m.body]);
const TARGETS = Object.fromEntries(NAMES.map((n) => [n, flat(MOODS[n])]));
const HEAD = ARM * 2, SIZE = HEAD + 7;
const [GX, GY, LID, HAPPY, WINK, OPEN, SMILE, ROUND, BROW] = FACE.map((_, i) => i);

export async function createRig(canvas, { reduced = false } = {}) {
  let step = () => {};
  const stage = createStage(canvas, { fov: 20, maxDpr: 2.5, frame: (dt) => step(dt) });
  if (!stage) return null;
  const { renderer, scene, camera } = stage;

  const paint = createFace();
  const texture = new THREE.CanvasTexture(paint.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const mats = makeMaterials(texture);
  const tara = buildTara(mats);
  scene.add(tara.root);

  // frame her head, chest and hands; the bottom edge of the canvas cuts her at the waist
  const frame = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const aspect = w / h, wide = 3.9, bottom = -2.74, top = 1.95;
    const tall = Math.max(top - bottom, wide / aspect);
    const cy = bottom + tall / 2, cx = 0.07;
    const dist = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(cx, cy + dist * 0.035, dist);
    camera.lookAt(cx, cy, 0);
    camera.aspect = aspect; camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(mats.res.value);
    // an ink line of about 1 CSS px when docked, a touch more when she is large
    mats.px.value = clamp(h / 150, 0.85, 1.6) * (mats.res.value.y / h);
  };

  const pose = Float32Array.from(TARGETS.idle), vel = new Float32Array(SIZE), now = new Float32Array(SIZE);
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const facing = Float32Array.from(MOODS.idle.face), shown = new Float32Array(FACE.length);
  const weight = Object.fromEntries(NAMES.map((n) => [n, n === 'idle' ? 1 : 0]));
  const s = new Vector3(), e = new Vector3(), w = new Vector3(), fx = new Vector3(), fy = new Vector3(), fz = new Vector3(), basis = new Matrix4();

  let mood = 'idle', left = 0, age = 0, clock = 0, timer = 0, gone = false;
  let level = 0, heard = false, gx = 0, gy = 0;
  let blinkIn = 2.4, blink = -1, glanceIn = 3.5, glanceFor = 0, glanceX = 0, glanceY = 0;
  let enterY = reduced ? 0 : -5.2, enterV = 0, swayX = 0, swayY = 0, swayVX = 0, swayVY = 0, lastRoll = 0, lastY = 0;

  /** Writes the current pose, plus the living layers, onto the model. */
  function apply(dt) {
    now.set(pose);
    const live = reduced ? 0 : 1, t = clock;
    const wWave = weight.wave * live, wParty = weight.celebrate * live, wTalk = weight.talk * live, wCalm = weight.calm * live;
    const breath = Math.sin(t * (1.75 - wCalm * 0.75)) * live;

    // wave: the forearm and hand sweep together
    const sweep = Math.sin(age * 10.5) * wWave;
    now[3] += sweep * 0.12; now[4] -= Math.abs(sweep) * 0.02; now[6] += sweep * 0.55;
    // celebrate: two hops and pumping fists
    const hop = Math.abs(Math.sin(age * 6.2)) * wParty * Math.max(0, 1 - age * 0.22);
    now[4] += hop * 0.16; now[ARM + 4] += hop * 0.16;
    // talk: a hand that explains
    now[3] += Math.sin(t * 2.3) * 0.09 * wTalk; now[4] += Math.sin(t * 3.7) * 0.1 * wTalk; now[6] += Math.sin(t * 2.9) * 0.2 * wTalk;
    // arms ride the breath
    now[1] += breath * 0.01; now[4] += breath * 0.016; now[ARM + 1] += breath * 0.01; now[ARM + 4] += breath * 0.016;

    const shift = Math.sin(t * 0.47) * live;
    tara.root.position.y = enterY + hop * 0.24;
    const squash = clamp(enterV * 0.009, -0.06, 0.08) * live + (hop - 0.5) * 0.045 * wParty;
    tara.root.scale.set(1 - squash * 0.55, 1 + squash, 1);
    tara.body.position.set(now[HEAD + 3] + shift * 0.016, now[HEAD + 4] + breath * 0.014, 0);
    tara.body.rotation.set(now[HEAD + 6], 0, now[HEAD + 5] + shift * 0.012);
    const roll = now[HEAD + 2] - shift * 0.022 + Math.sin(age * 5.2) * 0.035 * wWave;
    tara.head.rotation.set(
      now[HEAD] - look.y * 0.14 + Math.sin(t * 5.1) * 0.03 * wTalk - breath * 0.008,
      now[HEAD + 1] + look.x * 0.26 + glanceX * 0.09,
      roll,
    );

    for (let i = 0; i < 2; i++) {
      const a = tara.arms[i], o = i * ARM;
      s.copy(a.shoulder);
      e.set(now[o], now[o + 1], now[o + 2]);
      w.set(now[o + 3], now[o + 4], now[o + 5]);
      a.arm.shape(s, e, w);
      fy.set(now[o + 6], now[o + 7], now[o + 8]).normalize();
      fz.set(now[o + 9], now[o + 10], now[o + 11]);
      fz.addScaledVector(fy, -fz.dot(fy)).normalize();
      fx.crossVectors(fy, fz);
      a.hand.group.quaternion.setFromRotationMatrix(basis.makeBasis(fx, fy, fz));
      a.hand.group.position.copy(w).addScaledVector(fy, -0.035);
      a.hand.curl(now[o + 12]);
    }

    // the ponytail lags behind the head and the hops
    if (dt > 0) {
      const push = (roll - lastRoll) / dt, lift = (tara.root.position.y - lastY) / dt;
      lastRoll = roll; lastY = tara.root.position.y;
      swayVX += (-55 * swayX - 5.5 * swayVX + clamp(push, -3, 3) * 3.4 + Math.sin(t * 1.3) * 0.7) * dt;
      swayVY += (-70 * swayY - 6 * swayVY - clamp(lift, -5, 5) * 2.2) * dt;
      swayX = clamp(swayX + swayVX * dt, -0.32, 0.32); swayY = clamp(swayY + swayVY * dt, -0.3, 0.3);
      mats.sway.value.set(swayX, swayY);
    }

    // face
    shown.set(facing);
    shown[GX] = clamp(facing[GX] + look.x * 0.9 + glanceX, -1, 1);
    shown[GY] = clamp(facing[GY] + look.y * 0.8 + glanceY, -1, 1);
    if (blink >= 0) shown[LID] = Math.max(shown[LID], Math.sin(Math.min(1, blink / 0.17) * Math.PI));
    if (mood === 'wave' && live && age > 1.05 && age < 1.65) shown[WINK] = 1;
    if (wTalk > 0.3) {
      const own = Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4) * (Math.sin(t * 1.9) > -0.8 ? 1 : 0.1);
      const v = heard ? level : own * 0.75;
      shown[OPEN] = v;
      shown[ROUND] = clamp(Math.sin(t * 5.3) * 0.9, 0, 0.75) * (v > 0.1 ? 1 : 0);
      shown[BROW] += v * 0.25;
    } else if (mood === 'talk') { shown[OPEN] = 0.3; }
    if (paint.draw(shown)) texture.needsUpdate = true;

    effects();
  }

  const pop = (o, k) => { o.visible = k > 0.03; if (o.visible) o.scale.setScalar(k); };
  function effects() {
    const { stars, zeds, dots, waves } = tara.fx, t = reduced ? 0 : clock;
    for (let i = 0; i < stars.length; i++) {
      const o = stars[i], beat = reduced ? 1 : 0.72 + 0.42 * Math.sin(age * 7 - i * 1.7);
      pop(o, weight.celebrate * beat * (reduced ? 1 : clamp(age * 4 - i * 0.25, 0, 1)));
      o.rotation.z = reduced ? 0.2 * (i % 2 ? 1 : -1) : Math.sin(age * 2 + i) * 0.5;
    }
    for (let i = 0; i < zeds.length; i++) {
      const o = zeds[i], k = reduced ? 0.2 + i * 0.3 : (t * 0.28 + i / 3) % 1;
      o.position.set(-0.55 - k * 0.95 + Math.sin(k * 7) * 0.07, 1.02 + k * 0.75, 0.25);
      o.rotation.z = 0.2 - k * 0.1;
      pop(o, weight.calm * (reduced ? 1 : Math.min(1, Math.sin(k * Math.PI) * 1.8)));
    }
    for (let i = 0; i < dots.length; i++) pop(dots[i], weight.think * (reduced ? 1 : 0.6 + 0.4 * Math.max(0, Math.sin(t * 3.4 - i * 1.1))));
    for (let i = 0; i < waves.length; i++) pop(waves[i], weight.listen * (reduced ? 1 : 0.82 + 0.18 * Math.sin(t * 6 - i * 1.2)));
  }

  function tick(dt) {
    clock += dt; age += dt;
    if (left > 0) { left -= dt; if (left <= 0) enter('idle'); }
    const target = TARGETS[mood], want = MOODS[mood].face;
    const damp = Math.exp(-17 * dt);
    for (let i = 0; i < SIZE; i++) {
      vel[i] = (vel[i] + (target[i] - pose[i]) * 130 * dt) * damp;
      pose[i] += vel[i] * dt;
    }
    const ease = 1 - Math.exp(-14 * dt);
    for (let i = 0; i < facing.length; i++) facing[i] += (want[i] - facing[i]) * ease;
    for (let i = 0; i < NAMES.length; i++) { const n = NAMES[i]; weight[n] += ((n === mood ? 1 : 0) - weight[n]) * (1 - Math.exp(-9 * dt)); }
    look.x += (look.tx - look.x) * ease * 0.5; look.y += (look.ty - look.y) * ease * 0.5;

    enterV = (enterV - enterY * 75 * dt) * Math.exp(-11 * dt);
    enterY += enterV * dt;

    if (blink >= 0) { blink += dt; if (blink > 0.17) { blink = -1; blinkIn = Math.random() < 0.18 ? 0.12 : 1.8 + Math.random() * 3.6; } }
    else if ((blinkIn -= dt) <= 0) blink = 0;
    if (glanceFor > 0) { glanceFor -= dt; }
    const idle = mood === 'idle';
    if (idle && (glanceIn -= dt) <= 0) { glanceIn = 3 + Math.random() * 4; glanceFor = 0.7 + Math.random(); gx = Math.random() * 1.4 - 0.7; gy = Math.random() * 0.5 - 0.15; }
    const on = idle && glanceFor > 0;
    glanceX += ((on ? gx : 0) - glanceX) * ease; glanceY += ((on ? gy : 0) - glanceY) * ease;

    apply(dt);
  }
  /** In reduced motion the pose is simply there. */
  function snap() {
    pose.set(TARGETS[mood]); vel.fill(0); facing.set(MOODS[mood].face);
    for (const n of NAMES) weight[n] = n === mood ? 1 : 0;
    apply(0); stage.render();
  }

  function enter(name, ms) {
    mood = MOODS[name] ? name : 'idle';
    age = 0;
    left = mood === 'idle' ? 0 : (ms ?? ONESHOT[mood] ?? 0) / 1000;
    if (mood === 'talk') heard = false;
  }

  // Shaders compile beside the page rather than on it; her portrait is standing in meanwhile.
  apply(0);
  await stage.renderer.compileAsync(stage.scene, stage.camera);

  const sizes = new ResizeObserver(() => { frame(); stage.render(); });
  sizes.observe(canvas);
  frame();
  step = tick;
  if (reduced) snap();
  else { enter('wave', 3200); apply(0); stage.render(); stage.start(); }

  return {
    mood(name, { ms } = {}) {
      if (gone) return;
      enter(name, ms);
      if (!reduced) return;
      clearTimeout(timer);
      if (left > 0) timer = setTimeout(() => { enter('idle'); snap(); }, left * 1000);
      snap();
    },
    mouth(v) { if (gone) return; heard = true; level = clamp(+v || 0, 0, 1); },
    look(x, y) { if (gone || reduced) return; look.tx = clamp(+x || 0, -1, 1); look.ty = clamp(+y || 0, -1, 1); },
    pause() { if (!gone) stage.stop(); },
    resume() { if (!gone && !reduced) stage.start(); },
    dispose() {
      if (gone) return;
      gone = true; clearTimeout(timer); sizes.disconnect();
      // the outline and ponytail materials are all reached through the scene; the face texture is not
      texture.dispose(); stage.dispose();
    },
    /** for tests: what was drawn last */
    info: () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, mood }),
  };
}
