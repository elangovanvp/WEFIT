// Everything personal stays on this phone. Nothing here is sent to a server.
const KEY = 'wefit.v1';
/** Someone new. */
export const blank = () => ({ lang: null, ui: null, move: 'squat', goal: 3, okOn: null, active: 'some', gentle: false, sway: false, sore: null, hurt: null, taught: [], plan: null, kept: {}, quiet: false, saveVoice: false, crewOn: true, ask: true, silent: 0, twin: null, usual: null, usualSyl: null, sessions: [] });

export function load() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); }
}
/** Whole days since the last workout. */
export const daysSince = (day, now = Date.now()) => (day ? Math.max(0, Math.round((new Date(dayOf(new Date(now))).getTime() - new Date(day).getTime()) / 864e5)) : 0);
/** Another open tab may have saved a workout meanwhile, so workouts are joined by their id and never overwritten. */
export function save(data) {
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || '{}'), there = old.sessions ?? [], mine = new Set(data.sessions.map((s) => s.id));
    const lost = there.filter((s) => s.id && !mine.has(s.id));
    data.sessions = [...data.sessions, ...lost].sort((a, b) => (a.id ?? 0) - (b.id ?? 0)); // "last time" is the last one
    if ((old.twin?.guesses?.length ?? 0) > (data.twin?.guesses?.length ?? 0) && lost.length) Object.assign(data, { twin: old.twin, usual: old.usual });
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch { /* private mode */ }
}
/** The workout that is running now, saved after every set. If the page dies, it is found again next time. */
export const draft = {
  put(s) { try { localStorage.setItem(`${KEY}.draft`, JSON.stringify({ at: Date.now(), ...s })); } catch { /* private mode */ } },
  drop() { try { localStorage.removeItem(`${KEY}.draft`); } catch { /* private mode */ } },
  /** Left alone while it is fresh, because it may belong to a workout that is still running in another tab. */
  take() { try { const s = JSON.parse(localStorage.getItem(`${KEY}.draft`)); if (!s || Date.now() - s.at < 180000) return null; this.drop(); return s; } catch { return null; } },
};
export const MOVES = ['squat', 'split', 'chair', 'seated'], num = (x) => Number.isFinite(x);
/** Anything a file may hold: plain values, and no sign that could become part of a page. */
const plain = (x, deep = 0) => {
  if (typeof x === 'string') return /[<>&"]/.test(x) || x.length > 300 ? '' : x;
  if (x === null || typeof x === 'boolean' || num(x)) return x;
  if (typeof x !== 'object' || deep > 7) return null;
  return Array.isArray(x) ? x.slice(0, 3000).map((y) => plain(y, deep + 1)) : Object.fromEntries(Object.entries(x).filter(([k]) => /^\w{1,24}$/.test(k) && k !== '__proto__').map(([k, y]) => [k, plain(y, deep + 1)]));
};
/** Everything but the voices, as a file for a new phone. */
export const copyOf = (data) => JSON.stringify({ wefit: 1, ...Object.fromEntries(['move', 'goal', 'twin', 'usual', 'sessions'].map((k) => [k, data[k]])) });
/** Adds what such a file holds to what is already here. The health questions are always asked again. Returns how many workouts, or null if it is some other file. */
export function restore(data, text) {
  let f;
  try { f = plain(JSON.parse(text)); } catch { return null; }
  if (f?.wefit !== 1 || !Array.isArray(f.sessions)) return null;
  const good = f.sessions.filter((s) => num(s?.id) && /^\d{4}-\d\d-\d\d$/.test(s.day) && MOVES.includes(s.move) && ['reps', 'start', 'next'].every((k) => num(s[k])) && (s.marks ?? []).every(Array.isArray) && (s.verse ?? []).every((v) => typeof v === 'string'));
  if (f.sessions.length && !good.length) return null;
  const have = new Set(data.sessions.map((s) => s.id));
  data.sessions = [...data.sessions, ...good.filter((s) => !have.has(s.id))].sort((a, b) => a.id - b.id);
  if ((f.twin?.guesses?.length ?? 0) > (data.twin?.guesses?.length ?? 0)) Object.assign(data, { twin: f.twin, usual: f.usual ?? null });
  if (!have.size) Object.assign(data, { ...(MOVES.includes(f.move) ? { move: f.move } : {}), ...([2, 3, 4, 5].includes(f.goal) ? { goal: f.goal } : {}) });
  return good.length;
}
export function wipe() { try { localStorage.removeItem(KEY); localStorage.removeItem(`${KEY}.draft`); } catch { /* private mode */ } return clips.clear(); }

export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function mondayOf(d = new Date()) {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}
/** This week's workout days. The rope never resets, and one rest pass a week counts as a day. */
export function week(data, today = new Date()) {
  const from = dayOf(mondayOf(today)), upto = dayOf(today);
  const days = new Set(data.sessions.filter((s) => s.day >= from && s.day <= upto && !s.demo).map((s) => s.day));
  const rest = data.restPass && data.restPass >= from && data.restPass <= upto ? 1 : 0;
  return { days: days.size, rest, done: Math.min(data.goal, days.size + rest), goal: data.goal };
}

// Voice clips for the crew live in the browser's own database.
function db() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('wefit', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
}
async function tx(mode, work) {
  const d = await db();
  return new Promise((ok, no) => {
    const t = d.transaction('clips', mode), r = work(t.objectStore('clips'));
    t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = () => { d.close(); no(t.error); };
  });
}
export const clips = {
  all: () => tx('readonly', (s) => s.getAll()).catch(() => []),
  add: (c) => tx('readwrite', (s) => s.add(c)),
  remove: (id) => tx('readwrite', (s) => s.delete(id)),
  clear: () => tx('readwrite', (s) => s.clear()).catch(() => {}),
};
