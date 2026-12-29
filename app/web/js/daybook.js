// The daybook: your profile and what you logged, on this phone only. Workouts stay where they always were
// (store.js); this holds the rest of the day. Every entry has an id, so a retry never counts twice.
const KEY = 'wefit.day.v1';

export const PROFILE = {
  name: 'Chief', goal: '', age: '', experience: 'unsure', days: [1, 3, 5], minutes: 30, equipment: [], place: 'home',
  diet: 'veg', allergies: [], dislikes: [], budget: null, wake: '06:30', bed: '22:30', cup: 250, waterGoal: null,
  breakfast: '08:00', lunch: '13:00', dinner: '20:00', train: '18:00', height: null, weight: null, hideCalories: false,
};
export const PREFS = { companion: 'full', voice: false, theme: 'dark', motion: 'full', nudges: true };
export const NOTHING = { minutes: null, noGear: false, gymClosed: false, sleptBadly: false, sore: false, unavailable: [] };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const freshDay = (day) => ({ day, constraints: { ...NOTHING, unavailable: [] }, moved: {}, skipped: [] });
const blank = () => ({ v: 1, onboarded: false, profile: { ...PROFILE }, prefs: { ...PREFS }, events: [], today: freshDay(dayKey()), undo: [], favourites: [] });
const clone = (x) => JSON.parse(JSON.stringify(x));

export function openBook(storage = globalThis.localStorage) {
  const heard = new Set();
  const read = () => {
    try {
      const saved = JSON.parse(storage?.getItem(KEY) || 'null');
      if (saved?.v !== 1) return blank();
      const b = blank();
      return { ...b, ...saved, profile: { ...b.profile, ...saved.profile }, prefs: { ...b.prefs, ...saved.prefs }, events: Array.isArray(saved.events) ? saved.events : [] };
    } catch { return blank(); }
  };
  let data = read();
  const write = (what) => {
    try { storage?.setItem(KEY, JSON.stringify(data)); } catch { /* private mode: it lives until the page closes */ }
    for (const f of [...heard]) f(what);
  };
  // Another tab may have written meanwhile: every change starts from what is saved now.
  const change = (what, work) => { if (storage?.getItem(KEY)) data = read(); const out = work(data); write(what); return out; };
  const rollDay = () => { const day = dayKey(); if (data.today.day !== day) { data.today = freshDay(day); data.undo = []; } };

  const book = {
    get profile() { return data.profile; },
    get prefs() { return data.prefs; },
    get onboarded() { return data.onboarded; },
    get favourites() { return data.favourites; },
    /** Today's constraints, moved items and skipped items. */
    get today() { rollDay(); return data.today; },
    on(f) { heard.add(f); return () => heard.delete(f); },
    reload() { data = read(); for (const f of [...heard]) f('reload'); },

    setProfile(patch) { return change('profile', (d) => { Object.assign(d.profile, patch); }); },
    setPrefs(patch) { return change('prefs', (d) => { Object.assign(d.prefs, patch); }); },
    finishOnboarding(patch = {}) { return change('profile', (d) => { Object.assign(d.profile, patch); d.onboarded = true; }); },

    /** type: 'meal' | 'water' | 'sleep' | 'exercise' | 'cardio' | 'weight'. An id that is already there changes nothing. */
    add(type, entry, { id = `${type}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, day = dayKey(), at = new Date().toISOString() } = {}) {
      return change(type, (d) => {
        const old = d.events.find((e) => e.id === id);
        if (old) return old;
        const e = { id, type, day, at, data: clone(entry) };
        d.events.push(e);
        if (d.events.length > 4000) d.events.splice(0, d.events.length - 4000);
        return e;
      });
    },
    /** A correction keeps the old entry, marked as replaced, so history is never silently rewritten. */
    correct(id, entry) {
      return change('correct', (d) => {
        const old = d.events.find((e) => e.id === id && !e.gone);
        if (!old) return null;
        old.gone = true;
        const e = { ...old, gone: false, id: `${id.split('~')[0]}~${Date.now().toString(36)}`, replaces: id, data: clone(entry) };
        d.events.push(e);
        return e;
      });
    },
    remove(id) { return change('remove', (d) => { const e = d.events.find((x) => x.id === id); if (e) e.gone = true; return !!e; }); },
    restoreEntry(id) { return change('restore', (d) => { const e = d.events.find((x) => x.id === id); if (e) delete e.gone; return !!e; }); },
    /** Live entries, oldest first. */
    list(type, day = null) { return data.events.filter((e) => !e.gone && (!type || e.type === type) && (!day || e.day === day)); },

    /** Changes today's plan inputs and returns a token that puts them back. Logged entries are never touched. */
    setToday(patch, why = '') {
      return change('today', (d) => {
        rollDay();
        const token = `u${Date.now().toString(36)}${d.undo.length}`;
        d.undo.push({ token, before: clone(d.today), why });
        if (d.undo.length > 12) d.undo.shift();
        d.today = { ...d.today, ...clone(patch), constraints: { ...d.today.constraints, ...patch.constraints }, moved: { ...d.today.moved, ...patch.moved }, skipped: patch.skipped ?? d.today.skipped };
        return token;
      });
    },
    undoToday(token = data.undo.at(-1)?.token) {
      return change('today', (d) => {
        const i = d.undo.findIndex((u) => u.token === token);
        if (i < 0) return false;
        d.today = d.undo[i].before;
        d.undo.length = i;
        return true;
      });
    },
    get canUndo() { return data.undo.length > 0; },

    toggleFavourite(key, value) {
      return change('favourites', (d) => {
        const i = d.favourites.findIndex((f) => f.key === key);
        if (i >= 0) d.favourites.splice(i, 1); else d.favourites.push({ key, value: clone(value) });
        return i < 0;
      });
    },

    export: () => clone(data),
    wipe() { data = blank(); try { for (const k of [KEY, 'wefit.reminders.v1', 'wefit.progress.seen.v1']) storage?.removeItem(k); globalThis.sessionStorage?.removeItem('wefit.seenPlan'); } catch { /* private mode */ } for (const f of [...heard]) f('wipe'); },
  };
  return book;
}

export const book = openBook();
globalThis.addEventListener?.('storage', (e) => { if (e.key === KEY) book.reload(); });
