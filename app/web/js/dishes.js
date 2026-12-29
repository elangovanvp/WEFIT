// Dish pictures. tools/render_dishes.mjs draws them once, so showing one costs a phone nothing.
const ELEV = (46 * Math.PI) / 180, SIN = Math.sin(ELEV), COS = Math.cos(ELEV); // the camera tilt the pictures were drawn at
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

// ---------- the pictures ----------
const src = (id, variant) => `img/dishes/${id}-${variant}.webp`;
export const imgTag = (id, variant = 'portrait', cls = '') => `<img class="fd-art ${cls}" alt="" draggable="false" decoding="async" src="${src(id, variant)}">`;
// Both thalis are in the markup and food.css shows the one for the theme; lazy, so the hidden one is not fetched.
export const thaliTag = () => ['', '-light'].map((t) => `<img class="fd-thali-base${t ? ' light' : ''}" alt="" draggable="false" loading="lazy" data-thali src="img/dishes/thali${t}.webp">`).join('');

/** Calls `onShow(img)` as each picture under `root` arrives, so the screen can bring it in. Returns a stop. */
export function hydrate(root, onShow = null) {
  const stop = new AbortController();
  for (const img of root.querySelectorAll('img.fd-art, img.fd-thali-base')) if (!img.complete) img.addEventListener('load', () => onShow?.(img), { once: true, signal: stop.signal });
  return () => stop.abort();
}
