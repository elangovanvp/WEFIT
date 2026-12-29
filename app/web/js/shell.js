// What stays on screen while screens change: the tabs, the companion's corner, sheets and short notices.
import { book } from './daybook.js';
import { play, spring, still } from './fx.js';
import { words } from './words.js';
import { ui } from './text.js';

const w = words({
  en: { home: 'Today', train: 'Train', food: 'Food', sleep: 'Sleep', progress: 'Progress', nav: 'Main', talk: 'Talk to Tara, your coach', mini: 'Make Tara small', close: 'Close', undo: 'Undo' },
  hi: { home: 'आज', train: 'कसरत', food: 'खाना', sleep: 'नींद', progress: 'प्रगति', nav: 'मुख्य', talk: 'अपनी कोच तारा से बात करें', mini: 'तारा को छोटा करें', close: 'बंद करें', undo: 'वापस लें' },
  ta: { home: 'இன்று', train: 'பயிற்சி', food: 'உணவு', sleep: 'தூக்கம்', progress: 'வளர்ச்சி', nav: 'முதன்மை', talk: 'உங்கள் பயிற்சியாளர் தாராவுடன் பேசுங்கள்', mini: 'தாராவை சிறிதாக்கு', close: 'மூடு', undo: 'மீட்டெடு' },
});

const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icons = {
  home: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>'),
  train: svg('<path d="M4 9v6M7 6.5v11M17 6.5v11M20 9v6M7 12h10"/>'),
  food: svg('<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0ZM8 4c-1 1.5 1 2.5 0 4M12 3c-1 1.5 1 3 0 5M16 4c-1 1.5 1 2.5 0 4"/>'),
  sleep: svg('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>'),
  progress: svg('<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>'),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  send: svg('<path d="M4 12 20 4l-5 16-3.5-6.5Z"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  back: svg('<path d="M15 5 8 12l7 7"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9 7 7M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
  play: svg('<path d="M8 5v14l11-7Z"/>'),
  pause: svg('<path d="M8 5v14M16 5v14"/>'),
  check: svg('<path d="m5 12.5 4.5 4.5L19 7"/>'),
  water: svg('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>'),
  star: svg('<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8Z"/>'),
};

const TABS = ['home', 'train', 'food', 'sleep', 'progress'];
/** Screens that keep the tabs, and which tab they belong to. */
const PLACE = { home: 'home', train: 'train', exercise: 'train', food: 'food', sleep: 'sleep', progress: 'progress', rope: 'progress', breath: 'progress', crew: 'train', say: 'home', settings: 'home', talk: 'home' };
let go = () => {}, tabs = null, dock = null, bubbleTimer = 0, friend = null, friendLoading = null;

export function initShell(opts) {
  go = opts.go;
  tabs = document.createElement('nav'); tabs.id = 'tabs';
  dock = document.createElement('aside'); dock.id = 'dock';
  document.body.append(tabs, dock);
  tabs.onclick = (e) => { const a = e.target.closest('a'); if (a) { e.preventDefault(); go(a.dataset.tab); } };
  addEventListener('scroll', () => { if (dock.querySelector('.bubble') && scrollY > 80) buddy.quiet(); mind(); }, { passive: true });
  addEventListener('resize', mind);
  book.on((what) => { if (what === 'prefs' || what === 'wipe' || what === 'reload') { applyPrefs(); mountFriend(); } });
  painted = ui(); applyPrefs(); paintTabs(); mountFriend();
}

export function applyPrefs() {
  const root = document.documentElement;
  root.dataset.theme = book.prefs.theme === 'light' ? 'light' : 'dark';
  root.dataset.motion = book.prefs.motion === 'off' ? 'off' : 'full';
}

function paintTabs() {
  tabs.setAttribute('aria-label', w('nav'));
  tabs.innerHTML = `<span class="brand">WEFIT</span><i class="pill" aria-hidden="true"></i>${TABS.map((t) => `<a href="#${t}" data-tab="${t}">${icons[t]}<span>${w(t)}</span></a>`).join('')}`;
  mark(document.body.dataset.route);
}
let painted = '';
function mark(name) {
  const at = ['talk', 'settings', 'say'].includes(name) ? -1 : TABS.indexOf(PLACE[name]); // these keep the tab bar but belong to no tab
  for (const a of tabs.querySelectorAll('a')) a.toggleAttribute('aria-current', false), a.dataset.tab === TABS[at] && a.setAttribute('aria-current', 'page');
  const pill = tabs.querySelector('.pill');
  pill.style.opacity = at < 0 ? '0' : '1';
  if (at >= 0) pill.style.translate = `${at * 100}% 0`;
}

/** Called for every screen. 'workout' and 'setup' hide everything, so Stop is never covered. */
export function route(name) {
  const base = String(name).split('/')[0];
  if (painted !== ui()) { painted = ui(); paintTabs(); mountFriend(); }
  if (document.body.dataset.route !== base) buddy.quiet();
  document.body.dataset.route = base;
  document.body.toggleAttribute('data-tabs', base in PLACE);
  mark(base);
  if (base === 'workout' || base === 'setup') { buddy.quiet(); friend?.pause(); } else friend?.resume();
  mind(700); // once the screen is drawn
}

/** If a control is under where she stands, she tucks into the edge so it stays clear. */
let mindTimer = 0;
function mind(wait) {
  clearTimeout(mindTimer);
  mindTimer = setTimeout(() => {
    if (!dock) return;
    const r = dock.getBoundingClientRect();
    const under = innerWidth < 360 || r.width > 0 && [0.3, 0.55, 0.8].some((x) => [0.45, 0.68, 0.9].some((y) => {
      const el = document.elementsFromPoint(r.left + r.width * x, r.top + r.height * y).find((e) => !dock.contains(e));
      return el?.closest('#app :is(button, a, input, select, summary, [data-go])');
    }));
    dock.classList.toggle('shy', under);
  }, typeof wait === 'number' ? wait : 140);
}

// ---------- the companion ----------
function mountFriend() {
  if (!dock) return;
  const size = book.prefs.companion;
  dock.dataset.size = size;
  dock.innerHTML = '';
  friend?.dispose(); friend = null; friendLoading = null;
  if (size === 'off') return;
  const who = document.createElement('button');
  who.className = 'who'; who.type = 'button'; who.setAttribute('aria-label', w('talk'));
  who.onclick = () => { if (size === 'mini') { book.setPrefs({ companion: 'full' }); } else go('talk'); };
  const mini = document.createElement('button');
  mini.className = 'mini'; mini.type = 'button'; mini.textContent = '–'; mini.setAttribute('aria-label', w('mini'));
  mini.onclick = () => book.setPrefs({ companion: 'mini' });
  dock.append(who, mini);
  // The page comes first: she is built once it has settled.
  const settled = new Promise((ok) => (globalThis.requestIdleCallback ? requestIdleCallback(ok, { timeout: 1200 }) : setTimeout(ok, 300)));
  friendLoading = import('./three/companion.js').then(async (m) => {
    if (!who.isConnected) return null;
    who.innerHTML = m.portraitSVG();
    if (size !== 'full') return null;
    await settled;
    if (!who.isConnected) return null;
    const canvas = document.createElement('canvas');
    const made = await m.createCompanion(canvas, { reduced: still() });
    if (!made || !who.isConnected) { made?.dispose(); return null; }
    // She rises into the canvas by herself, so the portrait fades out over her instead of leaving a gap.
    const still3 = who.firstElementChild;
    who.append(canvas); made.resume?.();
    if (still3) play(still3, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).then(() => still3.remove());
    friend = made;
    if (['workout', 'setup'].includes(document.body.dataset.route)) friend.pause();
    return made;
  }).catch((e) => { console.warn('companion', e?.message); if (who.isConnected && !who.firstChild) who.textContent = 'Tara'; return null; });
}

export const buddy = {
  /** A speech bubble beside her. `actions`: [{label, run}]. Spoken aloud only if the person turned voice on. */
  say(text, { mood = 'talk', actions = [], ms = 9000 } = {}) {
    if (!dock || book.prefs.companion !== 'full' || ['workout', 'setup', 'talk'].includes(document.body.dataset.route)) return;
    if (document.getElementById('toast')) { // the toast has the floor: she acts now, and only a question waits its turn
      if (actions.length) setTimeout(() => buddy.say(text, { mood, actions, ms }), 5200); else friend?.mood(mood, { ms: 2600 });
      return;
    }
    dock.querySelector('.bubble')?.remove();
    const b = document.createElement('div');
    b.className = 'bubble'; b.setAttribute('role', 'status');
    const x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', w('close')); x.onclick = () => buddy.quiet();
    const p = document.createElement('span'); p.textContent = text;
    b.append(x, p);
    if (actions.length) {
      const row = document.createElement('div'); row.className = 'acts';
      for (const a of actions) { const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = a.label; btn.onclick = () => { buddy.quiet(); a.run(); }; row.append(btn); }
      b.append(row);
    }
    dock.prepend(b); dock.classList.add('talking');
    play(b, [{ opacity: 0, transform: 'scale(.6) translateY(12px)' }, { opacity: 1, transform: 'none' }], spring('bouncy'));
    friend?.mood(mood, { ms: Math.min(3500, 900 + text.length * 45) });
    if (book.prefs.voice) import('./speak.js').then((m) => m.speak(text, { onLevel: (v) => friend?.mouth(v) })).catch(() => {});
    clearTimeout(bubbleTimer);
    if (ms) bubbleTimer = setTimeout(() => buddy.quiet(), ms);
  },
  quiet() {
    clearTimeout(bubbleTimer);
    const b = dock?.querySelector('.bubble');
    if (!b) return;
    dock.classList.remove('talking');
    play(b, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.85)' }], { duration: 180, fill: 'forwards' }).then(() => b.remove());
  },
  mood(name, opts) { friend?.mood(name, opts); },
  /** She steps forward and waves. No bubble: the page already carries her words. */
  hail(text) {
    if (!dock || book.prefs.companion !== 'full') return;
    dock.classList.add('big'); setTimeout(() => dock?.classList.remove('big'), 3600);
    friend?.mood('wave', { ms: 2600 });
    if (book.prefs.voice) import('./speak.js').then((m) => m.speak(text, { onLevel: (v) => friend?.mouth(v) })).catch(() => {});
  },
  celebrate(text) {
    dock?.classList.remove('shy');
    dock?.classList.add('big'); setTimeout(() => dock?.classList.remove('big'), 3600); // on a phone she steps forward for it
    if (text) buddy.say(text, { mood: 'celebrate' }); else friend?.mood('celebrate');
  },
  ready: () => friendLoading ?? Promise.resolve(null),
};

// ---------- sheets ----------
/** A bottom sheet: drag it down, press Escape or tap outside to close. Focus stays inside and returns after. */
export function openSheet(html, { label = '', onClose = null } = {}) {
  const from = document.activeElement, veil = document.createElement('div');
  veil.className = 'veil';
  veil.innerHTML = `<div class="bsheet" role="dialog" aria-modal="true" tabindex="-1"><div class="grab"></div><div class="body">${html}</div></div>`;
  const sheet = veil.firstElementChild;
  sheet.setAttribute('aria-label', label);
  document.body.append(veil);
  document.body.style.overflow = 'hidden';
  let gone = false;
  const close = (how) => {
    if (gone) return;
    gone = true;
    document.removeEventListener('keydown', keys, true); removeEventListener('popstate', close);
    document.body.style.overflow = '';
    play(veil, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }).then(() => veil.remove());
    play(sheet, [{ translate: sheet.style.translate || '0 0' }, { translate: '0 60%' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
    onClose?.(how);
    if (from?.isConnected) from.focus({ preventScroll: true });
  };
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); return close('escape'); }
    if (e.key !== 'Tab') return;
    const all = [...sheet.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent);
    if (!all.length) return e.preventDefault();
    const i = all.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === all.length - 1 || i < 0) { e.preventDefault(); all.at(e.shiftKey ? -1 : 0).focus(); }
  };
  document.addEventListener('keydown', keys, true); addEventListener('popstate', close);
  veil.addEventListener('pointerdown', (e) => { if (e.target === veil) close('outside'); });
  const grab = sheet.querySelector('.grab');
  grab.addEventListener('pointerdown', (e) => {
    const y0 = e.clientY, t0 = e.timeStamp; let dy = 0;
    grab.setPointerCapture(e.pointerId);
    const move = (m) => { dy = Math.max(0, m.clientY - y0); sheet.style.translate = `0 ${dy}px`; };
    const up = (u) => {
      grab.removeEventListener('pointermove', move); grab.removeEventListener('pointerup', up); grab.removeEventListener('pointercancel', up);
      if (dy > 110 || (dy > 30 && dy / (u.timeStamp - t0) > 0.6)) return close('drag');
      play(sheet, [{ translate: `0 ${dy}px` }, { translate: '0 0' }], spring('snappy')); sheet.style.translate = '';
    };
    grab.addEventListener('pointermove', move); grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
  });
  play(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
  play(sheet, [{ translate: '0 100%' }, { translate: '0 0' }], spring('soft'));
  sheet.focus({ preventScroll: true });
  return { el: sheet, body: sheet.querySelector('.body'), close };
}

let toastTimer = 0;
export function toast(text, { action = null, run = null, ms = 5000 } = {}) {
  document.getElementById('toast')?.remove(); clearTimeout(toastTimer); buddy.quiet(); // one thing speaks at a time
  const t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status');
  const s = document.createElement('span'); s.textContent = text; t.append(s);
  if (run) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action ?? w('undo'); b.onclick = () => { t.remove(); run(); }; t.append(b); }
  document.body.append(t);
  play(t, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], spring('snappy'));
  toastTimer = setTimeout(() => t.remove(), ms);
}
