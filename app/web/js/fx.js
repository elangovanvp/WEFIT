// Motion, in one place. Every movement in the app takes its timing from here, can be interrupted,
// and goes straight to the result for people who asked for less motion.
import { book } from './daybook.js';

export const M = {
  dur: { tap: 120, fast: 200, base: 380, slow: 640, stagger: 55 },
  ease: { out: 'cubic-bezier(.16, 1, .3, 1)', both: 'cubic-bezier(.65, 0, .35, 1)', in: 'cubic-bezier(.5, 0, .75, 0)' },
  spring: { soft: { stiffness: 140, damping: 18 }, snappy: { stiffness: 320, damping: 28 }, bouncy: { stiffness: 260, damping: 16 } },
};

export const still = () => book.prefs.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A spring as a CSS easing: the curve is simulated once and handed to the browser. */
const springs = new Map();
export function spring(kind = 'snappy') {
  let out = springs.get(kind);
  if (out) return out;
  const { stiffness, damping } = M.spring[kind] ?? M.spring.snappy, pts = [];
  let x = 0, v = 0, t = 0;
  for (; t < 2000; t += 16) {
    for (let i = 0; i < 4; i++) { v += ((1 - x) * stiffness - v * damping) * 0.004; x += v * 0.004; }
    pts.push(+x.toFixed(4));
    if (Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.02) break;
  }
  pts.push(1);
  const easing = globalThis.CSS?.supports?.('animation-timing-function', 'linear(0, 1)') ? `linear(0, ${pts.join(', ')})` : M.ease.out;
  springs.set(kind, (out = { easing, duration: Math.max(M.dur.fast, t) }));
  return out;
}

/** Animates and forgets: a newer animation on the same element and channel cancels the older one. */
const running = new WeakMap();
export function play(el, keyframes, { channel = 'main', ...opts } = {}) {
  if (!el) return Promise.resolve();
  const mine = running.get(el) ?? running.set(el, {}).get(el);
  mine[channel]?.cancel();
  const a = el.animate(keyframes, { duration: M.dur.base, easing: M.ease.out, fill: 'backwards', ...opts, ...(still() ? { duration: 0, delay: 0 } : {}) });
  mine[channel] = a;
  return a.finished.catch(() => {});
}

/** Everything marked data-reveal rises in, one after the other, when it first comes into sight. */
export function reveal(root, { selector = '[data-reveal]', y = 18 } = {}) {
  const all = [...root.querySelectorAll(selector)];
  if (still() || !globalThis.IntersectionObserver) return () => {};
  let batch = 0, clear = 0;
  const eyes = new IntersectionObserver((list) => {
    for (const e of list) {
      if (!e.isIntersecting) continue;
      eyes.unobserve(e.target);
      e.target.style.opacity = '';
      play(e.target, [{ opacity: 0, translate: `0 ${y}px`, scale: 0.98 }, { opacity: 1, translate: '0 0', scale: 1 }], { channel: 'reveal', delay: Math.min(8, batch++) * M.dur.stagger, duration: M.dur.slow });
    }
    clearTimeout(clear); clear = setTimeout(() => { batch = 0; }, 60);
  }, { rootMargin: '0px 0px -4% 0px' });
  for (const el of all) { el.style.opacity = '0'; eyes.observe(el); }
  return () => { eyes.disconnect(); for (const el of all) el.style.opacity = ''; };
}

/** Change the page inside `mutate`; elements with the same data-key slide from where they were to where they are. */
export function flip(root, mutate, { selector = '[data-key]' } = {}) {
  const before = new Map([...root.querySelectorAll(selector)].map((el) => [el.dataset.key, el.getBoundingClientRect()]));
  mutate();
  if (still()) return;
  const { easing, duration } = spring('soft');
  for (const el of root.querySelectorAll(selector)) {
    const was = before.get(el.dataset.key), is = el.getBoundingClientRect();
    if (!was) { play(el, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { channel: 'flip', easing, duration }); continue; }
    const dx = was.left - is.left, dy = was.top - is.top;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) play(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { channel: 'flip', easing, duration });
  }
}

/**
 * A page change as one movement. A view transition cannot be tapped while it runs, so it is used only when
 * something really travels between the two screens (it was given a view-transition-name on the spot).
 * Every other screen simply rises into place, and takes taps at once.
 */
export function swap(mutate) {
  if (still() || document.hidden) return Promise.resolve(mutate());
  if (document.startViewTransition && document.querySelector('[style*="view-transition-name"]')) {
    const t = document.startViewTransition(mutate);
    t.ready.catch(() => {});
    return t.updateCallbackDone.catch(() => {});
  }
  return Promise.resolve(mutate()).then(() => { play(document.getElementById('app'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { channel: 'page', duration: 360 }); });
}

/** Numbers count up to where they are. */
export function count(el, to, { from = 0, decimals = 0, ms = 900 } = {}) {
  if (!el) return;
  const show = (x) => { el.textContent = x.toFixed(decimals); };
  if (still() || document.hidden) return show(to);
  const t0 = performance.now(), go = (now) => { const p = Math.min(1, (now - t0) / ms), k = 1 - (1 - p) ** 4; show(from + (to - from) * k); if (p < 1 && el.isConnected) requestAnimationFrame(go); };
  show(from); requestAnimationFrame(go);
}

/** Cards that lean toward the pointer. CSS uses --rx, --ry, --mx, --my. Touch devices keep still. */
export function tilt(root, { selector = '[data-tilt]', max = 6 } = {}) {
  if (still() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return () => {};
  let el = null;
  const leave = () => { if (el) for (const p of ['--rx', '--ry', '--mx', '--my']) el.style.removeProperty(p); el = null; };
  const move = (e) => {
    const next = e.target.closest?.(selector);
    if (next !== el) leave();
    if (!(el = next)) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', `${((x - 0.5) * max).toFixed(2)}deg`); el.style.setProperty('--rx', `${((0.5 - y) * max).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };
  root.addEventListener('pointermove', move); root.addEventListener('pointerleave', leave);
  return () => { root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); leave(); };
}

/** One burst of paper ribbons for something really achieved. */
export function celebrate({ x = innerWidth / 2, y = innerHeight * 0.35, n = 90 } = {}) {
  if (still() || document.hidden) return;
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.className = 'fx-burst'; c.setAttribute('aria-hidden', 'true'); c.width = innerWidth * d; c.height = innerHeight * d;
  document.body.append(c);
  const g = c.getContext('2d'), colours = ['#7fd1ae', '#b7a8e3', '#f1ece1', '#e6b566'];
  g.scale(d, d);
  const bits = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 380 + Math.random() * 520; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.3, s: Math.random() * 10 - 5, w: 5 + Math.random() * 6, c: colours[i % 4] }; });
  let last = performance.now(), age = 0;
  const go = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now; age += dt;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const b of bits) {
      b.vx *= 0.985; b.vy = b.vy * 0.985 + 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.s * dt;
      g.save(); g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 1.3) / 0.9); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.abs(Math.cos(b.r * 1.7)) + 0.15); g.fillStyle = b.c; g.fillRect(-b.w / 2, -2.5, b.w, 5); g.restore();
    }
    if (age < 2.2) requestAnimationFrame(go); else c.remove();
  };
  requestAnimationFrame(go);
}
