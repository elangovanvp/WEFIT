// One way to run 3D in WEFIT: a renderer that sleeps when nobody can see it, lowers its own
// resolution on a slow phone, and gives everything back when the screen closes.
import * as THREE from '../../vendor/three.module.js';
export { THREE };

export function webgl() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** `frame(dt, t)` moves things; drawing is done here. Returns null where there is no WebGL. */
export function createStage(canvas, { frame = null, fov = 30, maxDpr = 2, shadows = false } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.debug.checkShaderErrors = false; // asking the driver for each shader's log stalls the page
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  let dpr = Math.min(maxDpr, globalThis.devicePixelRatio || 1), raf = 0, last = 0, t = 0, slow = 0, seen = true, running = false, gone = false;

  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const render = () => { if (!gone) renderer.render(scene, camera); };
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; t += dt;
    frame?.(dt, t); render();
    slow = dt > 0.028 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); slow = 0; resize(); } // fewer pixels before fewer frames
  };
  const wake = () => {
    const should = running && seen && !document.hidden && !gone;
    if (should && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    if (!should && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const sizes = new ResizeObserver(() => { resize(); render(); });
  const eyes = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
  sizes.observe(canvas); eyes.observe(canvas);
  document.addEventListener('visibilitychange', wake);
  resize();

  return {
    renderer, scene, camera, render, resize,
    start() { running = true; wake(); },
    stop() { running = false; wake(); },
    get running() { return running; },
    dispose() {
      if (gone) return;
      gone = true; running = false; wake(); sizes.disconnect(); eyes.disconnect(); document.removeEventListener('visibilitychange', wake);
      scene.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [o.material].flat().filter(Boolean)) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      });
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
