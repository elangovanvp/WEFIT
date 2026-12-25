// Small helpers shared by the screens.
import { INK, Rope } from './rope.js';
import { t, ui } from './text.js';

export const app = document.getElementById('app');
export const $ = (s, from = app) => from.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const LANGS = { hi: 'हिन्दी', ta: 'தமிழ்' };
/** The address of this app, wherever it is hosted. */
export const link = (more = '') => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}${more}`;
export const pct = (x) => `${Math.round(x * 100)}%`;
/** Seconds with one decimal, glued to the unit so a line never breaks between them. */
export const secs = (ms) => `${(ms / 1000).toFixed(1)}\u00A0${t('u_s')}`;
/** A date in the language of the screen. */
export const day = (d, opts = { weekday: 'long' }) => new Date(d).toLocaleDateString({ en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN' }[ui()], opts);
/** Can this device feel movement? Laptops have the browser part of it, but no sensor. */
export const canFeel = () => typeof DeviceMotionEvent !== 'undefined' && matchMedia('(any-pointer: coarse)').matches;
/** The head of every page you read: the caller's colour, and your own last rope as its edge. */
export const mast = (h) => `<header class="mast"><div><button class="link" data-go="home">${t('back')}</button><h1>${h}</h1></div><canvas aria-hidden="true"></canvas></header>`;
export function drawMast(marks = []) {
  const c = $('.mast canvas');
  if (!c) return;
  const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth;
  c.width = w * d; c.height = 60 * d;
  const g = c.getContext('2d'); g.scale(d, d);
  Rope.print(g, { x: 0, y: 30, w, marks, total: Math.max(w > 700 ? 14 : 7, marks.length + 2), thick: 26 });
}
export const NAVY = { color: INK.call };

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
