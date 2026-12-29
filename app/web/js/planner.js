// The day, planned by rules you can read. Same inputs, same plan. Nothing here asks a model, and nothing
// here changes what you already logged: a new fact only moves what is still ahead.

export const toMin = (hm) => { const [h, m] = String(hm).split(':').map(Number); return h * 60 + (m || 0); };
export const toHm = (min) => { const x = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };

const GYM = ['dumbbells', 'step'];
const PATTERNS = ['squat', 'push', 'hinge', 'pull', 'core', 'single', 'mobility', 'cardio'];

/** A session that fits the time, the gear, the body today and the experience. Returns the reasons it used. */
export function buildSession(library, { profile, constraints, dayNumber = 0 }) {
  const c = constraints, why = [];
  const minutes = c.minutes ?? profile.minutes;
  let gear = new Set(profile.equipment);
  if (c.gymClosed) { for (const g of GYM) gear.delete(g); why.push('gym'); }
  if (c.noGear) { gear = new Set(); why.push('nogear'); }
  const gentle = c.sleptBadly || c.sore;
  if (c.sleptBadly) why.push('sleep');
  if (c.sore) why.push('sore');
  if (c.minutes) why.push('time');
  const top = gentle || profile.experience === 'beginner' || profile.experience === 'unsure' ? 1 : profile.experience === 'intermediate' ? 2 : 3;
  const fits = library.filter((e) => e.level <= top && e.equipment.every((g) => gear.has(g)) && !(gentle && e.impact === 'high'));
  const count = minutes < 15 ? Math.max(2, Math.min(5, Math.round(minutes / 2.5))) : Math.max(2, Math.min(7, Math.round(minutes / 5))); // under 15 minutes each move is done once
  const chosen = [];
  for (let round = 0; chosen.length < count && round < 3; round++) {
    for (const [i, p] of PATTERNS.entries()) {
      if (chosen.length >= count) break;
      const pool = fits.filter((e) => e.pattern === p && !chosen.includes(e));
      if (pool.length) chosen.push(pool[(dayNumber + i + round) % pool.length]);
    }
  }
  const items = chosen.map((e) => ({ id: e.id, sets: gentle ? Math.max(1, e.dose.sets - 1) : minutes < 15 ? 1 : e.dose.sets, reps: e.dose.reps ?? null, secs: e.dose.secs ?? null, rest: e.dose.rest }));
  const mins = items.length ? Math.min(minutes, Math.round(3 + items.reduce((n, x) => n + x.sets * ((x.secs ?? x.reps * 4) + x.rest) / 60, 0))) : 0;
  return { items, mins, gentle, why };
}

/** Food for one meal that keeps to diet, allergies, dislikes and what is not there today. Never guesses that a food is safe. */
export function suggestMeal(foods, meal, { profile, constraints, dayNumber = 0, skip = [] }) {
  const blocked = new Set([...profile.allergies].map((s) => s.toLowerCase()));
  const no = [...profile.dislikes, ...(constraints.unavailable ?? [])].map((s) => s.toLowerCase()).filter(Boolean);
  const eats = { veg: ['veg', 'vegan'], egg: ['veg', 'vegan', 'egg'], vegan: ['vegan'], nonveg: ['veg', 'vegan', 'egg', 'nonveg'] }[profile.diet] ?? ['veg', 'vegan'];
  // Whole words only, so a short word never matches inside another. "paneer" still blocks every paneer dish.
  const named = (f) => ` ${[f.id, f.name.en, ...(f.aliases ?? [])].join(' ').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).join(' ')} `;
  const ok = foods.filter((f) => f.meals?.includes(meal) && !skip.includes(f.id)
    && eats.some((t) => f.tags?.includes(t))
    && !(f.contains ?? []).some((a) => blocked.has(a.toLowerCase()))
    && !no.some((w) => named(f).includes(` ${w.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).join(' ')} `)));
  const mains = ok.filter((f) => f.role !== 'side'), sides = ok.filter((f) => f.role === 'side');
  if (!mains.length) return [];
  const main = mains[dayNumber % mains.length];
  const fit = sides.filter((s) => main.goes?.includes(s.id)), pool = fit.length ? fit : sides; // chutney goes with dosa, not with rajma
  const side = meal !== 'snack' && pool.length ? pool[dayNumber % pool.length] : null; // a snack is one thing
  return [main, side].filter(Boolean).map((f) => f.id);
}

/**
 * The timeline of one day. `events` are today's daybook entries, `workouts` today's finished voice workouts.
 * status: 'done' | 'skipped' | 'now' (due, not done) | 'next' (first one ahead) | 'later' | 'missed'
 */
export function planDay({ profile, today, events = [], workouts = [], library = [], foods = [], now = new Date() }) {
  const c = today.constraints, dayNumber = Math.floor(Date.parse(today.day) / 864e5) || 0;
  const clock = now.getHours() * 60 + now.getMinutes();
  const wake = toMin(profile.wake), bed = toMin(profile.bed);
  const items = [];
  const put = (id, kind, at, extra = {}) => items.push({ id, kind, at: today.moved[id] ?? at, mins: 0, ...extra });

  put('wake', 'wake', profile.wake);
  const eaten = (slot) => events.filter((e) => e.type === 'meal' && e.data.slot === slot);
  const used = [];
  for (const slot of ['breakfast', 'lunch', 'dinner']) {
    const logged = eaten(slot);
    const ids = logged.length ? logged.flatMap((e) => (e.data.items ?? []).map((i) => i.food)) : suggestMeal(foods, slot, { profile, constraints: c, dayNumber, skip: used });
    used.push(...ids);
    put(slot, 'meal', profile[slot], { mins: 20, foods: ids, logged: logged.length > 0 });
  }

  const trainsToday = profile.days.includes(now.getDay()) || workouts.length > 0 || Boolean(c.minutes) || c.noGear || c.gymClosed;
  if (trainsToday) {
    const session = buildSession(library, { profile, constraints: c, dayNumber });
    const done = workouts.length > 0 || events.some((e) => e.type === 'exercise' && e.data.sessionDone);
    put('train', 'train', profile.train, { mins: session.mins, session, done, why: session.why });
  } else put('recover', 'recover', profile.train, { mins: 10 });

  const water = events.filter((e) => e.type === 'water').reduce((n, e) => n + (e.data.ml || 0), 0);
  put('water', 'water', toHm(Math.min(bed - 120, Math.max(wake + 120, clock + 30))), { ml: water, goal: profile.waterGoal });
  put('winddown', 'winddown', toHm((bed < wake ? bed + 1440 : bed) - (c.sleptBadly ? 60 : 30)), { mins: c.sleptBadly ? 60 : 30 });
  put('sleep', 'sleep', profile.bed, { wake: profile.wake });

  const order = (x) => { const t = toMin(x.at); return x.kind !== 'wake' && t < wake - 60 ? t + 1440 : t; };
  items.sort((a, b) => order(a) - order(b));
  let next = false;
  for (const it of items) {
    const t = order(it);
    const done = it.done || it.logged || (it.kind === 'wake' && clock >= t) || (it.kind === 'water' && it.goal && it.ml >= it.goal);
    if (done) it.status = 'done';
    else if (today.skipped.includes(it.id)) it.status = 'skipped';
    else if (t + Math.max(30, it.mins) < clock) it.status = it.kind === 'meal' || it.kind === 'train' ? 'missed' : 'later';
    else if (t <= clock) it.status = 'now';
    else if (!next) { it.status = 'next'; next = true; } else it.status = 'later';
  }
  return { day: today.day, items, constraints: c };
}

/** What the person would see change between two plans. */
export function diffPlan(before, after) {
  const was = new Map(before.items.map((i) => [i.id, i])), is = new Map(after.items.map((i) => [i.id, i])), out = [];
  for (const [id, a] of is) {
    const b = was.get(id);
    if (!b) { out.push({ id, type: 'added', after: a }); continue; }
    if (b.at !== a.at) out.push({ id, type: 'moved', before: b, after: a });
    if ((b.status === 'skipped') !== (a.status === 'skipped')) out.push({ id, type: a.status === 'skipped' ? 'skipped' : 'restored', before: b, after: a });
    const same = (x) => JSON.stringify([x.session?.items, x.foods, x.mins]);
    if (same(b) !== same(a)) out.push({ id, type: 'changed', before: b, after: a });
  }
  for (const [id, b] of was) if (!is.has(id)) out.push({ id, type: 'removed', before: b });
  return out;
}

/**
 * Turns typed actions (from a tap, the local parser or Sarvam) into a change of today's inputs.
 * Only these types exist; anything else is ignored. Logging actions are separate and need a confirmation of their own.
 */
export function patchFor(actions, today) {
  const patch = { constraints: {}, moved: {}, skipped: [...today.skipped] }, used = [];
  let urgent = false;
  for (const a of actions ?? []) {
    switch (a?.type) {
      case 'short_session': if (a.minutes >= 5 && a.minutes <= 120) { patch.constraints.minutes = Math.round(a.minutes); used.push(a); } break;
      case 'no_equipment': patch.constraints.noGear = true; used.push(a); break;
      case 'gym_closed': patch.constraints.gymClosed = true; used.push(a); break;
      case 'slept_badly': patch.constraints.sleptBadly = true; used.push(a); break;
      case 'sore': patch.constraints.sore = true; used.push(a); break;
      case 'food_unavailable': if (a.food) { patch.constraints.unavailable = [...new Set([...(patch.constraints.unavailable ?? today.constraints.unavailable), String(a.food).toLowerCase().slice(0, 40)])]; used.push(a); } break;
      case 'move': if (a.item && /^([01]\d|2[0-3]):[0-5]\d$/.test(a.to ?? '')) { patch.moved[a.item] = a.to; used.push(a); } break;
      case 'skip': if (a.item) { patch.skipped = [...new Set([...patch.skipped, a.item])]; used.push(a); } break;
      case 'restore': patch.skipped = patch.skipped.filter((x) => x !== a.item); used.push(a); break;
      case 'stop': case 'pain': urgent = true; break;
      default:
    }
  }
  return { patch, used, urgent };
}
