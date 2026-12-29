// What the Sleep and Progress screens are allowed to say. Pure functions over what was really logged:
// no screen, no storage, no clock of its own. A night or a set that was not logged stays unknown.
import { dayOf, mondayOf } from './store.js';
import { toHm, toMin } from './planner.js';

export const DAY = 1440;
export const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s ?? '');
/** A 'YYYY-MM-DD' as local noon, so no time zone can move it to the day before. */
export const asDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (key, n) => { const d = asDate(key); d.setDate(d.getDate() + n); return dayOf(d); };
const sum = (list, f) => list.reduce((n, x) => n + (f(x) || 0), 0);

// ---------- the night ----------
/** Minutes from one clock time to the next time the clock shows the other. */
export const span = (from, to) => (((toMin(to) - toMin(from)) % DAY) + DAY) % DAY;

/** Time in bed, and time asleep only when awake minutes were noted. */
export function sleepTimes({ bed, wake, awakeMin = null }) {
  if (!isTime(bed) || !isTime(wake)) return null;
  const inBed = span(bed, wake);
  if (!inBed) return null;
  const awake = Number.isFinite(awakeMin) ? Math.min(inBed, Math.max(0, awakeMin)) : null;
  return { inBed, awake, asleep: awake === null ? null : inBed - awake };
}

export const windDownAt = (bed, sleptBadly = false) => toHm(toMin(bed) - (sleptBadly ? 60 : 30));

/** The point on a 24 hour dial (midnight at the top) under a pointer, in minutes, snapped. */
export function minutesAt(dx, dy, step = 5) {
  const turn = (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1;
  return (Math.round((turn * DAY) / step) * step) % DAY;
}
/** Moves one end of the night and keeps the other; the night stays between one and sixteen hours. */
export function moveEnd({ bed, wake }, which, minutes, { min = 60, max = 960 } = {}) {
  const next = { bed, wake, [which]: toHm(minutes) };
  const long = span(next.bed, next.wake);
  if (long >= min && long <= max) return next;
  const limit = long > max && long < (max + DAY + min) / 2 ? max : min;
  next[which] = which === 'bed' ? toHm(toMin(wake) - limit) : toHm(toMin(bed) + limit);
  return next;
}

/** The last `count` nights, filed under the morning they ended. Missing ones are `known: false`. */
export function nights(entries, today, count = 7) {
  const by = new Map(entries.filter((e) => e.type === 'sleep' && !e.gone).map((e) => [e.day, e])); // a later correction wins
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i - count + 1), e = by.get(day), t = e && sleepTimes(e.data);
    return t ? { day, known: true, id: e.id, bed: e.data.bed, wake: e.data.wake, quality: e.data.quality ?? null, ...t } : { day, known: false };
  });
}

/** The usual clock time of a list, and how far from it the list typically strays. Midnight is no border. */
export function spread(times) {
  if (times.length < 3) return null;
  const a = times.map((t) => (toMin(t) / DAY) * 2 * Math.PI);
  const mean = Math.atan2(sum(a, Math.sin), sum(a, Math.cos));
  const away = sum(a, (x) => Math.abs(Math.atan2(Math.sin(x - mean), Math.cos(x - mean)))) / a.length;
  return { usual: toHm((mean / (2 * Math.PI)) * DAY), spread: Math.round((away / (2 * Math.PI)) * DAY) };
}
export function consistency(list) {
  const known = list.filter((n) => n.known);
  if (known.length < 3) return { n: known.length, need: 3 - known.length, bed: null, wake: null };
  return { n: known.length, need: 0, bed: spread(known.map((n) => n.bed)), wake: spread(known.map((n) => n.wake)) };
}

/** One gentle line about last night, from what was logged and nothing else. */
export function recoveryNote(list) {
  const last = list.at(-1);
  if (!last?.known) return { code: 'unlogged', lighten: false };
  // With awake time unknown, time in bed is the most they can have slept.
  if ((last.asleep ?? last.inBed) < 360) return { code: 'short', lighten: true };
  if (last.quality && last.quality <= 2) return { code: 'rough', lighten: true };
  const c = consistency(list);
  if (c.bed && c.bed.spread > 60) return { code: 'uneven', lighten: false };
  return { code: 'fine', lighten: false };
}

// ---------- what was done ----------
export const VOICE_MUSCLES = { squat: ['quads', 'glutes'], split: ['quads', 'glutes', 'hamstrings'], chair: ['quads', 'glutes'], seated: ['shoulders', 'triceps'] };
const COUNTED = ['both', 'voice-only', 'body-only'];

/** Voice workouts and logged exercise in one list, oldest first. */
export function activity(sessions = [], entries = []) {
  const out = [];
  for (const s of sessions) {
    if (s.demo || !s.day) continue;
    const marks = (s.marks ?? []).flat().filter((m) => COUNTED.includes(m));
    out.push({ day: s.day, order: s.id ?? 0, kind: 'voice', key: s.move, reps: s.reps || 0, sets: s.marks?.length || (Number(s.sets) || 0), together: marks.length >= 5 && marks.every((m) => m === 'both'), pain: s.ended === 'pain' });
  }
  for (const e of entries) {
    if (e.gone) continue;
    const order = Date.parse(e.at) || 0;
    if (e.type === 'exercise') {
      const sets = e.data.sets ?? [];
      if (!sets.length) continue; // a note that something hurt is not a training day
      out.push({ day: e.day, order, kind: 'sets', key: e.data.exercise, reps: sum(sets, (x) => x.reps), sets: sets.length, list: sets, pain: Boolean(e.data.pain) });
    } else if (e.type === 'cardio') out.push({ day: e.day, order, kind: 'cardio', key: e.data.kind, reps: 0, sets: 0, mins: e.data.mins || 0 });
  }
  return out.sort((a, b) => a.day.localeCompare(b.day) || a.order - b.order);
}

export const weekOf = (day) => dayOf(mondayOf(asDate(day)));

export function thisWeek(items, today, goal) {
  const from = weekOf(today), now = items.filter((x) => x.day >= from && x.day <= today);
  const days = new Set(now.map((x) => x.day)).size;
  return { from, days, goal, reps: sum(now, (x) => x.reps), met: days >= goal };
}

/** Weeks for the thread, newest first, from the first logged one and at most `max`. */
export function weeks(items, today, goal, max = 8) {
  const now = weekOf(today), first = items.length ? weekOf(items[0].day) : now, out = [];
  for (let start = now; start >= first && out.length < max; start = addDays(start, -7)) {
    const cells = Array.from({ length: 7 }, (_, i) => {
      const day = addDays(start, i), here = items.filter((x) => x.day === day);
      return { day, items: here, reps: sum(here, (x) => x.reps), today: day === today, future: day > today };
    });
    const count = cells.filter((c) => c.items.length).length;
    out.push({ start, cells, count, reps: sum(cells, (c) => c.reps), met: count >= goal });
  }
  return out;
}

/** Reps on each training day that had any. */
export function repSeries(items, max = 14) {
  const by = new Map();
  for (const x of items) if (x.reps > 0) by.set(x.day, (by.get(x.day) ?? 0) + x.reps);
  return [...by].map(([day, reps]) => ({ day, reps })).slice(-max);
}

/** The best of each movement. A voice record is per workout, a logged one per set; the first day it was reached is kept. */
export function records(items) {
  const best = new Map();
  const offer = (key, unit, value, day, extra = {}) => {
    if (!(value > 0)) return;
    const rank = { kg: 3, reps: 2, secs: 1, workout: 2 }[unit], old = best.get(key);
    if (!old || rank > old.rank || (rank === old.rank && value > old.value)) best.set(key, { key, unit, value, day, rank, ...extra });
  };
  for (const x of items) {
    if (x.kind === 'voice') offer(`voice:${x.key}`, 'workout', x.reps, x.day, { move: x.key });
    else if (x.kind === 'sets') for (const s of x.list) {
      const extra = { exercise: x.key };
      if (s.kg > 0) offer(x.key, 'kg', s.kg, x.day, { ...extra, reps: s.reps ?? null });
      else if (s.reps > 0) offer(x.key, 'reps', s.reps, x.day, extra);
      else offer(x.key, 'secs', s.secs, x.day, extra);
    }
  }
  return [...best.values()].sort((a, b) => b.day.localeCompare(a.day));
}

export function muscleGroup(muscle) {
  const m = String(muscle?.en ?? muscle).toLowerCase();
  if (/quad|glute|hamstring|calf|calves|leg|hip|adductor|abductor|thigh|shin/.test(m)) return 'legs';
  if (/chest|pec|shoulder|delt|tricep/.test(m)) return 'push';
  if (/back|lat|bicep|trap|rhomboid|forearm|grip/.test(m)) return 'pull';
  if (/core|abs|abdom|oblique|trunk/.test(m)) return 'core';
  return null;
}
export const GROUPS = ['legs', 'push', 'pull', 'core'];
/** Sets per main muscle group since a day. `musclesOf(id)` comes from the exercise library when it is there. */
export function balance(items, musclesOf = () => null, since = '') {
  const out = { legs: 0, push: 0, pull: 0, core: 0, other: 0 };
  for (const x of items) {
    if (x.day < since || x.kind === 'cardio' || !x.sets) continue;
    const muscles = musclesOf(x.key) ?? VOICE_MUSCLES[x.key] ?? [];
    // Nearly every move braces the core. It counts as core work only where the core is the main muscle.
    const groups = new Set(muscles.map(muscleGroup).filter((g, i) => g && (g !== 'core' || i === 0)));
    if (!groups.size) out.other += x.sets;
    for (const g of groups) out[g] += x.sets; // one set works each group it touches once
  }
  return out;
}

// ---------- achievements: each one is a thing that happened, with the day it happened ----------
export function achievements(items, entries = [], goal = 3) {
  const found = {};
  const win = (id, day, extra = {}) => { found[id] ??= { id, done: true, day, ...extra }; };
  let total = 0;
  const best = new Map(), byWeek = new Map();
  for (const x of items) {
    if (x.kind === 'voice' && x.reps > 0) win('knot', x.day, { n: x.reps, key: x.key, kind: x.kind });
    if (x.kind === 'sets' && x.sets) win('written', x.day, { key: x.key, kind: x.kind });
    if (x.together) win('together', x.day, { n: x.reps });
    total += x.reps;
    if (total >= 100) win('reps100', x.day, { n: total });
    if (total >= 500) win('reps500', x.day, { n: total });
    if (x.reps > 0) {
      const id = `${x.kind}:${x.key}`, old = best.get(id);
      if (old && x.reps > old.reps && x.day > old.day) win('beat', x.day, { n: x.reps, was: old.reps, key: x.key, kind: x.kind });
      if (!old || x.reps > old.reps) best.set(id, { reps: x.reps, day: x.day });
    }
    const week = weekOf(x.day), days = byWeek.get(week) ?? byWeek.set(week, new Set()).get(week);
    days.add(x.day);
    if (days.size >= goal) win('week', x.day, { n: goal });
    if (byWeek.has(addDays(week, -7)) && byWeek.has(addDays(week, -14))) win('weeks3', x.day);
  }
  const slept = [...new Set(entries.filter((e) => e.type === 'sleep' && !e.gone).map((e) => e.day))].sort();
  if (slept.length >= 1) win('night1', slept[0]);
  if (slept.length >= 7) win('night7', slept[6], { n: 7 });
  return ['knot', 'written', 'week', 'beat', 'together', 'reps100', 'weeks3', 'night1', 'night7', 'reps500'].map((id) => found[id] ?? { id, done: false, n: goal });
}

/** One thing that went well, one thing the app does not know, and one thing to try. */
export function weeklyReview({ items, entries = [], today, goal, musclesOf }) {
  const week = thisWeek(items, today, goal), list = nights(entries, today, 7);
  const known = list.filter((n) => n.known).length, groups = balance(items, musclesOf, addDays(today, -27));
  const lately = addDays(today, -6);
  const hurt = items.some((x) => x.pain && x.day >= lately) || entries.some((e) => e.type === 'exercise' && !e.gone && e.data.pain && e.day >= lately);
  const win = week.met ? { code: 'met', n: week.days }
    : week.days ? { code: 'days', n: week.days }
      : known ? { code: 'nights', n: known }
        : { code: 'none' };
  const meals = entries.some((e) => e.type === 'meal' && !e.gone && e.day >= addDays(today, -6));
  const unknown = known < 4 ? { code: 'sleep', n: 7 - known }
    : !meals ? { code: 'food' }
      : { code: 'trend' };
  const c = consistency(list);
  const change = hurt ? { code: 'hurt', go: 'train' }
    : !week.days ? { code: 'start', go: 'train' }
      : groups.legs > 0 && groups.push + groups.pull === 0 ? { code: 'upper', go: 'train' }
        : known < 4 ? { code: 'log', go: 'sleep' }
          : c.bed && c.bed.spread > 45 ? { code: 'bed', go: 'sleep', time: c.bed.usual }
            : { code: 'keep', go: 'train' };
  return { week, win, unknown, change };
}
