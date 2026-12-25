// Small helpers shared by the screens.
export const app = document.getElementById('app');
export const $ = (s, from = app) => from.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const LANGS = { hi: 'हिन्दी', ta: 'தமிழ்' };
export const pct = (x) => `${Math.round(x * 100)}%`;
/** Seconds with one decimal, glued to the unit so a line never breaks between them. */
export const secs = (ms) => `${(ms / 1000).toFixed(1)}\u00A0s`;

/** The largest size at which the words still fit their box. Hindi and Tamil lines differ too much for fixed sizes. */
export function fit(el, { w, h, max = 400, min = 22 }) {
  let lo = min, hi = max;
  el.style.fontStretch = el.classList.contains('shout') ? '100%' : ''; // measured at its widest, as loud as it can get
  el.style.maxWidth = `${w}px`;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    el.style.fontSize = `${mid}px`;
    if (el.scrollWidth <= w + 1 && el.offsetHeight <= h) lo = mid; else hi = mid;
  }
  el.style.fontSize = `${Math.floor(lo)}px`; el.style.fontStretch = '';
}

/** Paints the browser's own bar in the colour of the screen. */
export const bar = (color) => document.querySelector('meta[name=theme-color]').setAttribute('content', color);

/** A new screen: fills the page, goes to the top and moves the reader's place to the heading. */
export function screen(html, { color = '#ffc629', side = '' } = {}) {
  app.innerHTML = html;
  document.body.dataset.side = side;
  bar(color);
  scrollTo(0, 0);
  const h = $('h1');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
