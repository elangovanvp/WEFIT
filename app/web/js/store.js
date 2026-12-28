// Everything personal stays on this phone. Nothing here is sent to a server.
const KEY = 'wefit.v1';
// A tab can have an old copy in memory before the browser delivers a deletion event.
const histories = new WeakMap();
export const historyCleared = (event) => event.storageArea === localStorage && (event.key === KEY || event.key === null) && event.newValue === null;
/** Someone new. */
export const blank = () => ({ lang: null, ui: null, move: 'squat', goal: 3, okOn: null, active: 'some', gentle: false, sway: false, sore: null, hurt: null, taught: [], plan: null, kept: {}, quiet: false, saveVoice: false, crewOn: true, ask: true, silent: 0, twin: null, usual: null, usualSyl: null, sessions: [] });

export function load() {
  try {
    const saved = localStorage.getItem(KEY), { historyId = 0, ...profile } = JSON.parse(saved || '{}');
    const data = { ...blank(), ...profile };
    if (saved) histories.set(data, historyId);
    return data;
  } catch { return blank(); }
}
/** Whole days since the last workout. */
export const daysSince = (day, now = Date.now()) => (day ? Math.max(0, Math.round((new Date(dayOf(new Date(now))).getTime() - new Date(day).getTime()) / 864e5)) : 0);
/** Another open tab may have saved a workout meanwhile, so workouts are joined by their id and never overwritten. */
export function save(data) {
  try {
    const saved = localStorage.getItem(KEY);
    const old = JSON.parse(saved || '{}'), historyId = saved ? (old.historyId ?? 0) : Math.random().toString(36).slice(2);
    // Even if someone has already started over, an older tab must not merge the deleted history.
    if (histories.has(data) && (!saved || histories.get(data) !== historyId)) return;
    const there = old.sessions ?? [], mine = new Set(data.sessions.map((s) => s.id));
    const lost = there.filter((s) => s.id && !mine.has(s.id));
    data.sessions = [...data.sessions, ...lost].sort((a, b) => (a.id ?? 0) - (b.id ?? 0)); // "last time" is the last one
    if ((old.twin?.guesses?.length ?? 0) > (data.twin?.guesses?.length ?? 0) && lost.length) Object.assign(data, { twin: old.twin, usual: old.usual });
    localStorage.setItem(KEY, JSON.stringify({ ...data, historyId }));
    histories.set(data, historyId);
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
const listOf = (value, valid) => value == null || (Array.isArray(value) && value.every(valid));
const object = (value) => value && typeof value === 'object' && !Array.isArray(value);
function validModel(twin, usual) {
  if (usual != null && (!object(usual) || !Object.entries(usual).every(([k, v]) =>
    ['mid', 'var', 'n', 'ms'].includes(k) && (v == null || num(v))))) return false;
  if (twin == null) return true;
  const weights = (a) => Array.isArray(a) && a.every((v) => num(v) && v >= 0 && v <= 10000);
  return object(twin)
    && (twin.moves == null || (object(twin.moves) && Object.values(twin.moves).every(weights)))
    && (twin.sway == null || weights(twin.sway))
    && (twin.trusted == null || (object(twin.trusted) && Object.values(twin.trusted).every((v) => typeof v === 'boolean')))
    && listOf(twin.guesses, (g) => (twin.v == null && num(g)) ||
      (object(g) && ['lo', 'hi', 'share', 'got'].every((k) => num(g[k])) && typeof g.hit === 'boolean'));
}
function validSession(s) {
  if (!Number.isSafeInteger(s?.id) || s.id < 0 || typeof s.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s.day) || !MOVES.includes(s.move)) return false;
  const time = Date.parse(s.day);
  if (!num(time) || new Date(time).toISOString().slice(0, 10) !== s.day) return false;
  return ['reps', 'start', 'next'].every((k) => Number.isSafeInteger(s[k]) && s[k] >= 0)
    && listOf(s.marks, (row) => Array.isArray(row) && row.every((v) => typeof v === 'string'))
    && listOf(s.verse, (v) => typeof v === 'string')
    && listOf(s.breaths, (b) => num(b?.share) && b.share >= 0 && b.share <= 1.2)
    && (!s.facts || (num(s.facts.perRep?.lo) && num(s.facts.perRep?.hi)));
}
/** Add distinct workouts to the history. New records require a fresh health check. */
export function restore(data, text) {
  let f;
  try { f = plain(JSON.parse(text)); } catch { return null; }
  if (f?.wefit !== 1 || !Array.isArray(f.sessions) || !validModel(f.twin, f.usual)) return null;
  const good = [...new Map(f.sessions.filter(validSession).map((s) => [s.id, s])).values()];
  if (f.sessions.length && !good.length) return null;
  const have = new Set(data.sessions.map((s) => s.id));
  const added = good.filter((s) => !have.has(s.id));
  data.sessions = [...data.sessions, ...added].sort((a, b) => a.id - b.id);
  if (added.length) data.okOn = data.okAt = null;
  if ((f.twin?.guesses?.length ?? 0) > (data.twin?.guesses?.length ?? 0)) Object.assign(data, { twin: f.twin, usual: f.usual ?? null });
  if (!have.size) Object.assign(data, { ...(MOVES.includes(f.move) ? { move: f.move } : {}), ...([2, 3, 4, 5].includes(f.goal) ? { goal: f.goal } : {}) });
  return good.length;
}
export function wipe(data) {
  histories.delete(data);
  try { localStorage.removeItem(KEY); localStorage.removeItem(`${KEY}.draft`); } catch { /* private mode */ }
  return clips.clear();
}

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
