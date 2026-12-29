// The 3D exercise demonstration. createDemo(canvas, { move, reduced, onPhase }) -> controls, or null without WebGL.
// Extra to the contract: `stills` (three progress values: start, half way, far end), `move`, and for the
// picture tool (tools/render_moves.mjs) the `bare` option (no floor disc) and `bounds`.
import { THREE, createStage, webgl } from './stage3d.js';
import { MOVES, PRESETS, duration, poseAt, stills, viewOf } from './demo-moves.js';
import { createBody } from './demo-body.js';
import { createSet } from './demo-set.js';
import { byId } from '../data/exercises.js';

const FOV = 24, DRAG = 75;
const rad = (d) => (d * Math.PI) / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export async function createDemo(canvas, { move = 'squat', reduced = false, onPhase, bare = false } = {}) {
  if (!webgl()) return null;
  let tick = () => {};
  const stage = createStage(canvas, { fov: FOV, shadows: true, frame: (dt) => tick(dt) });
  if (!stage) return null;
  const { scene, camera, renderer } = stage;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  const body = createBody(), set = createSet(scene, { bare });
  scene.add(body.group);
  canvas.classList.add('demo3d');
  canvas.style.touchAction = 'pan-y';

  let id, t = 0, playing = false, rate = 1, view = 'three-quarter', drag = 0, lastPhase = -1, lastSide = 0, gone = false;
  const cam = { az: 0, el: rad(12), dist: 5, target: new THREE.Vector3() }, goal = { az: 0, el: rad(12), dist: 5, target: new THREE.Vector3() };
  let cloud = [], size = '';

  // Every place the body and its things reach during one loop: the camera frames all of it.
  function reachOf(name) {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const b = poseAt(name, i / 24).body;
      for (const [k, p] of Object.entries(b.markers)) if (!/sacrum|seat|back|belly/.test(k)) pts.push([p.clone(), k === 'head' ? 0.13 : /toe|palm|heel/.test(k) ? 0.035 : 0.075]);
    }
    for (const p of MOVES[name].props ?? []) {
      if (p.type === 'chair') for (const x of [-0.23, 0.23]) for (const z of [-0.22, 0.22]) pts.push([new THREE.Vector3(x + p.at[0], 0, z + p.at[2]), 0.02], [new THREE.Vector3(x + p.at[0], p.low ? 0.7 : 0.9, z + p.at[2]), 0.02]);
      if (p.type === 'wall') for (const x of [-0.3, 0.3]) pts.push([new THREE.Vector3(x, 0, p.z), 0], [new THREE.Vector3(x, 1.72, p.z), 0]);
    }
    return pts;
  }

  // Aim the camera so the whole movement fills the canvas from this direction.
  function frameFor(azDeg, elDeg) {
    const az = rad(azDeg), el = rad(elDeg), tanV = Math.tan(rad(FOV / 2)), tanH = tanV * (camera.aspect || 1);
    const toCam = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)), up = toCam.clone().cross(right);
    const box = new THREE.Box3().setFromPoints(cloud.map((c) => c[0])), target = box.getCenter(new THREE.Vector3());
    let dist = 3;
    for (let pass = 0; pass < 3; pass++) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, need = 1;
      for (const [p, r] of cloud) {
        const d = p.clone().sub(target), depth = dist - d.dot(toCam), x = d.dot(right) / depth, y = d.dot(up) / depth;
        x0 = Math.min(x0, x - r / depth); x1 = Math.max(x1, x + r / depth); y0 = Math.min(y0, y - r / depth); y1 = Math.max(y1, y + r / depth);
      }
      target.addScaledVector(right, ((x0 + x1) / 2) * dist).addScaledVector(up, ((y0 + y1) / 2) * dist);
      for (const [p, r] of cloud) {
        const d = p.clone().sub(target), near = d.dot(toCam);
        need = Math.max(need, (Math.abs(d.dot(right)) + r) / (tanH * 0.92) + near, (Math.abs(d.dot(up)) + r) / (tanV * 0.87) + near);
      }
      dist = need;
    }
    return { el, dist, target };
  }

  // Each move says where "front", "side" and "angle" are for it (demo-moves.js). `shot` is one exact angle.
  let shot = null;
  function aim(snap) {
    const { az: base, el } = shot ?? viewOf(id, view);
    Object.assign(goal, frameFor(base, el), { az: rad(base + drag) });
    while (goal.az - cam.az > Math.PI) cam.az += Math.PI * 2;
    while (cam.az - goal.az > Math.PI) cam.az -= Math.PI * 2;
    if (snap || reduced) { cam.az = goal.az; cam.el = goal.el; cam.dist = goal.dist; cam.target.copy(goal.target); }
  }
  const settled = () => Math.abs(goal.az - cam.az) < 0.002 && Math.abs(goal.dist - cam.dist) < 0.004 && cam.target.distanceTo(goal.target) < 0.003;

  function draw() {
    const now = poseAt(id, t), seq = MOVES[id].seq;
    body.update(now.body);
    // the muscles brighten as they work
    body.uniforms.uPulse.value = 0.55 + 0.75 * (id === 'cat-cow' ? 0.5 : clamp(Math.abs(now.k), 0, 1));
    set.update(now.body, cam.az);
    camera.position.set(Math.sin(cam.az) * Math.cos(cam.el), Math.sin(cam.el), Math.cos(cam.az) * Math.cos(cam.el)).multiplyScalar(cam.dist).add(cam.target);
    camera.lookAt(cam.target);
    if (now.index !== lastPhase || (now.side !== lastSide && seq.length > 1)) { lastPhase = now.index; lastSide = now.side; onPhase?.({ index: now.index, t }); }
  }

  tick = (dt) => {
    if (gone) return;
    if (playing) t = (t + (dt * rate) / duration(id)) % 1;
    const k = 1 - Math.exp(-dt * 7);
    cam.az += (goal.az - cam.az) * k; cam.el += (goal.el - cam.el) * k; cam.dist += (goal.dist - cam.dist) * k; cam.target.lerp(goal.target, k);
    draw();
    if (!playing && settled()) stage.stop(); // nothing moves: let the phone rest
  };
  const refresh = () => { if (gone) return; if (!playing && !settled()) stage.start(); draw(); if (!stage.running) stage.render(); };

  const sizes = new ResizeObserver(() => {
    const next = canvas.clientWidth + 'x' + canvas.clientHeight;
    if (next === size || !canvas.clientWidth) return;
    size = next; stage.resize(); aim(true); refresh(); stage.render();
  });
  sizes.observe(canvas);

  // drag to look around; up and down stays with the page
  let from = null;
  const down = (e) => { from = { x: e.clientX, drag, id: e.pointerId }; canvas.setPointerCapture?.(e.pointerId); };
  const moved = (e) => {
    if (!from || e.pointerId !== from.id) return;
    const next = clamp(from.drag + (e.clientX - from.x) * -0.45, -DRAG, DRAG);
    goal.az += rad(next - drag); drag = next; cam.az = goal.az; refresh();
  };
  const up = () => { from = null; };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', moved);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  const api = {
    play() { if (gone) return; playing = true; stage.start(); },
    pause() { playing = false; refresh(); },
    get playing() { return playing; },
    speed(x) { if (x > 0) rate = x; },
    seek(x) { if (gone || !Number.isFinite(x)) return; t = x >= 1 ? 0.999999 : Math.max(0, x); lastPhase = -1; refresh(); },
    get progress() { return t; },
    view(name) {
      if (gone) return;
      if (typeof name === 'object') shot = name; else if (name in PRESETS) { shot = null; view = name; } else return;
      drag = 0; aim(shot !== null); refresh();
    },
    show(next) {
      if (gone) return;
      const name = MOVES[next] ? next : 'squat', first = !id;
      id = name; t = 0; lastPhase = -1; drag = 0; shot = null;
      cloud = reachOf(name);
      const box = new THREE.Box3().setFromPoints(cloud.map((c) => c[0])), centre = box.getCenter(new THREE.Vector3()), wide = box.getSize(new THREE.Vector3());
      set.show(MOVES[name].props, centre, Math.max(0.8, Math.max(wide.x, wide.z) / 2 + 0.3));
      body.highlight(byId(name)?.muscles);
      aim(first); refresh();
    },
    get move() { return id; },
    get stills() { return stills(id); },
    /** Where the whole movement falls on the canvas, 0..1 from the top left. */
    get bounds() {
      camera.updateMatrixWorld();
      const tanV = Math.tan(rad(FOV / 2)), box = { x0: 1, y0: 1, x1: 0, y1: 0 };
      for (const [p, r] of cloud) {
        const depth = -p.clone().applyMatrix4(camera.matrixWorldInverse).z, q = p.clone().project(camera);
        const x = (q.x + 1) / 2, y = (1 - q.y) / 2, ry = r / (2 * depth * tanV), rx = ry / camera.aspect;
        box.x0 = Math.min(box.x0, x - rx); box.x1 = Math.max(box.x1, x + rx); box.y0 = Math.min(box.y0, y - ry); box.y1 = Math.max(box.y1, y + ry);
      }
      return box;
    },
    dispose() {
      if (gone) return;
      gone = true; playing = false; sizes.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', moved);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      set.dispose(); stage.dispose();
    },
  };
  api.show(move);
  if (!reduced) api.play();
  return api;
}
