// The rules behind the Train screens and the first questions. Plain functions: same input, same answer,
// nothing read from the page or the phone. Entries are daybook 'exercise' entries, oldest first.

export const EFFORTS = ['easy', 'right', 'hard'];
const num = (x) => (Number.isFinite(x) ? x : null);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** 'reps' or 'secs': how this move is counted. */
export const unitOf = (exercise) => (exercise?.dose?.secs != null ? 'secs' : 'reps');

/** What was typed into the logger, made safe. Returns null when there is nothing to record. */
export function cleanSet(raw, unit = 'reps') {
  const amount = Math.round(Number(raw?.[unit]));
  if (!Number.isFinite(amount) || amount < 1) return null;
  const typed = raw?.kg, kg = typed === '' || typed == null ? null : Number(typed);
  return { [unit]: Math.min(unit === 'secs' ? 3600 : 200, amount), kg: Number.isFinite(kg) && kg > 0 ? Math.min(500, Math.round(kg * 10) / 10) : null };
}

export const historyFor = (entries, id) => entries.filter((e) => e?.data?.exercise === id);

/** The last time this move was actually done (at least one set). */
export function previous(entries, id) {
  return historyFor(entries, id).filter((e) => e.data.sets?.length).at(-1) ?? null;
}

/** The best single set so far. Sets from an entry where something hurt are never held up as a best. */
export function personalBest(entries, id) {
  let best = null;
  for (const e of historyFor(entries, id)) {
    if (e.data.pain) continue;
    for (const s of e.data.sets ?? []) {
      const kg = num(s.kg) ?? 0, amount = num(s.secs) ?? num(s.reps);
      if (amount == null) continue;
      if (!best || kg > best.kg || (kg === best.kg && amount > best.amount)) best = { kg, amount, unit: s.secs != null ? 'secs' : 'reps', day: e.day };
    }
  }
  return best;
}

/** True when `sets` beat the earlier best. A first ever entry is a start, not a record. */
export function beatsBest(before, sets) {
  if (!before) return null;
  let found = null;
  for (const s of sets) {
    const kg = num(s.kg) ?? 0, amount = num(s.secs) ?? num(s.reps);
    const top = found ?? before;
    if (amount != null && (kg > top.kg || (kg === top.kg && amount > top.amount))) found = { kg, amount, unit: s.secs != null ? 'secs' : 'reps' };
  }
  return found;
}

/** What to aim for: the move's own dose (or today's session line), with anything the person accepted on top. */
export function targetFor(exercise, { item = null, targets = {}, gentle = false } = {}) {
  const unit = unitOf(exercise), dose = exercise.dose ?? {};
  const base = { sets: item?.sets ?? dose.sets ?? 2, unit, amount: (unit === 'secs' ? item?.secs ?? dose.secs : item?.reps ?? dose.reps) ?? (unit === 'secs' ? 20 : 8), rest: item?.rest ?? dose.rest ?? 60, kg: null };
  const mine = targets?.[exercise.id];
  if (!mine) return base;
  // On a tired or sore day nothing accepted earlier makes the session bigger.
  if (gentle) return { ...base, kg: mine.kg ?? null, amount: Math.min(base.amount, mine.amount ?? base.amount) };
  return { ...base, sets: mine.sets ?? base.sets, amount: mine.amount ?? base.amount, kg: mine.kg ?? null };
}

const fits = (exercise, gear) => (exercise.equipment ?? []).every((g) => gear.has(g));
export const fitsGear = (exercise, equipment) => fits(exercise, new Set(equipment));

/**
 * One small next step, or the reason there is none. Never built from a session where something hurt, or from one
 * without an effort answer, and nothing is added on a tired or sore day.
 * Returns { kind: 'amount'|'weight'|'sets'|'harder'|'ease'|'none', reason, from, to, target, based }.
 */
export function suggest(exercise, entries, { current, gentle = false, library = [], equipment = [] } = {}) {
  const past = historyFor(entries, exercise.id), last = past.at(-1);
  const none = (reason) => ({ kind: 'none', reason, based: last?.id ?? null });
  if (!last) return none('first');
  if (past.slice(-2).some((e) => e.data.pain)) return none('pain');
  if (!last.data.sets?.length) return none('no-sets');
  if (!EFFORTS.includes(last.data.effort)) return none('no-effort');
  const now = current ?? targetFor(exercise), unit = now.unit, step = unit === 'secs' ? 5 : 1;
  const done = last.data.sets.map((s) => num(s[unit]) ?? 0), kg = Math.max(0, ...last.data.sets.map((s) => num(s.kg) ?? 0));
  const before = past.filter((e) => e.data.sets?.length).at(-2);
  const make = (kind, reason, from, to, change) => ({ kind, reason, from, to, target: { sets: now.sets, amount: now.amount, kg: kg || now.kg || null, ...change }, based: last.id });

  if (last.data.effort === 'hard') {
    const floor = unit === 'secs' ? 10 : 4;
    if (before?.data.effort === 'hard' && now.amount - step >= floor) return make('ease', 'hard-twice', now.amount, now.amount - step, { amount: now.amount - step });
    return none('hard');
  }
  if (gentle) return none('gentle');
  if (done.length < now.sets || done.some((n) => n < now.amount)) return none('not-yet');
  if (last.data.effort === 'right' && !(before && before.data.effort !== 'hard' && !before.data.pain)) return none('once-more');

  const why = last.data.effort === 'easy' ? 'easy' : 'steady';
  const dose = (unit === 'secs' ? exercise.dose?.secs : exercise.dose?.reps) ?? now.amount;
  const ceiling = unit === 'secs' ? Math.min(90, dose + 30) : Math.min(20, dose + 4);
  if (now.amount + step <= ceiling) return make('amount', why, now.amount, now.amount + step, { amount: now.amount + step });
  if (kg > 0) { const more = kg < 10 ? kg + 1 : kg + 2.5; return make('weight', why, kg, more, { kg: more, amount: dose }); }
  if (now.sets < 4) return make('sets', why, now.sets, now.sets + 1, { sets: now.sets + 1 });
  const harder = library.find((e) => e.id === exercise.harder);
  if (harder && fitsGear(harder, equipment)) return { ...make('harder', why, exercise.id, harder.id, {}), to: harder.id };
  return none('top');
}

/**
 * Easier and harder versions that the person's gear allows, and other moves of the same kind. When the usual
 * easier or harder move needs something they do not have, the closest one they can do takes its place.
 */
export function swaps(exercise, library, equipment = []) {
  const gear = new Set(equipment), by = new Map(library.map((e) => [e.id, e]));
  const same = library.filter((e) => e.id !== exercise.id && e.pattern === exercise.pattern && fits(e, gear));
  const pick = (id, better, order) => {
    const usual = by.get(id);
    if (usual && fits(usual, gear)) return { exercise: usual, instead: null };
    const other = same.filter((e) => better(e.level, exercise.level)).sort(order)[0];
    return other ? { exercise: other, instead: usual ?? null } : usual ? { exercise: null, instead: usual } : null;
  };
  const easier = pick(exercise.easier, (a, b) => a < b, (a, b) => b.level - a.level);
  const harder = pick(exercise.harder, (a, b) => a > b, (a, b) => a.level - b.level);
  const used = new Set([easier?.exercise?.id, harder?.exercise?.id]);
  return { easier, harder, others: same.filter((e) => !used.has(e.id)).slice(0, 4) };
}

/**
 * Where a guided session stands. `plan` is { swap: {from: to}, skip: [ids] } kept for today; an entry logged
 * today for a move counts it as done.
 */
export function sessionState(items, entries, day, plan = {}) {
  const logged = new Set(entries.filter((e) => e.day === day && e.data?.exercise).map((e) => e.data.exercise));
  const skip = new Set(plan.skip ?? []);
  const list = items.map((item) => {
    const id = plan.swap?.[item.id] ?? item.id;
    return { ...item, id, was: item.id, state: logged.has(id) ? 'done' : skip.has(item.id) ? 'skipped' : 'todo' };
  });
  const index = list.findIndex((x) => x.state === 'todo'), left = list.filter((x) => x.state === 'todo').length;
  return { list, index, left, done: list.filter((x) => x.state === 'done').length, last: left === 1, over: list.length > 0 && left === 0, finished: entries.some((e) => e.day === day && e.data?.sessionDone) };
}

/** Real totals from entries, for the end of a session. */
export function totals(entries) {
  const out = { moves: new Set(), sets: 0, reps: 0, secs: 0, kg: 0 };
  for (const e of entries) {
    if (e.data.sets?.length) out.moves.add(e.data.exercise);
    for (const s of e.data.sets ?? []) { out.sets++; out.reps += s.reps ?? 0; out.secs += s.secs ?? 0; out.kg += (s.kg ?? 0) * (s.reps ?? 0); }
  }
  return { ...out, moves: out.moves.size, kg: Math.round(out.kg) };
}

/** One number per past session of a move, for the little chart: all reps, or all seconds. */
export function trend(entries, id, n = 8) {
  return historyFor(entries, id).filter((e) => e.data.sets?.length).slice(-n).map((e) => ({ day: e.day, total: e.data.sets.reduce((t, s) => t + (s.reps ?? s.secs ?? 0), 0), pain: !!e.data.pain }));
}

export const clock = (secs) => { const s = Math.max(0, Math.ceil(secs)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------- the first questions ----------
export const READINESS = ['urgent', 'heart', 'injury', 'pregnant', 'age'];

/** Conservative on purpose: any yes means starting as a beginner and asking a professional first. */
export function readiness(answers = {}) {
  const yes = READINESS.filter((k) => answers[k] === true);
  return { careful: yes.length > 0, urgent: yes.includes('urgent') || yes.includes('heart'), yes };
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Only answers that are well formed go into the profile; everything else keeps what was there. */
export function profilePatch(a = {}) {
  const out = {};
  if (typeof a.name === 'string') out.name = a.name.trim().slice(0, 40) || 'Chief';
  if (typeof a.goal === 'string') out.goal = a.goal.trim().slice(0, 140);
  if (['beginner', 'intermediate', 'advanced', 'unsure'].includes(a.experience)) out.experience = a.experience;
  if (Array.isArray(a.days)) out.days = [...new Set(a.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((x, y) => x - y);
  if (Number.isFinite(a.minutes)) out.minutes = clamp(Math.round(a.minutes), 5, 120);
  if (['home', 'gym', 'outdoors'].includes(a.place)) out.place = a.place;
  if (Array.isArray(a.equipment)) out.equipment = [...new Set(a.equipment.map(String))];
  if (['veg', 'egg', 'vegan', 'nonveg'].includes(a.diet)) out.diet = a.diet;
  if (Array.isArray(a.allergies)) out.allergies = [...new Set(a.allergies.map(String))];
  if (typeof a.dislikes === 'string') out.dislikes = a.dislikes.split(/[,\n]/).map((s) => s.trim().slice(0, 40)).filter(Boolean).slice(0, 20);
  for (const k of ['wake', 'bed', 'breakfast', 'lunch', 'dinner', 'train']) if (TIME.test(a[k] ?? '')) out[k] = a[k];
  if (a.health && readiness(a.health).careful) out.experience = 'beginner';
  return out;
}

// ---------- stills ----------
// One picture per move, drawn from the same solved body the 3D demo uses: the start as a faint shadow and the
// far end solid, so a still picture still says which way the body goes.

/** phi 0 looks from the body's right side, 90 from the front. Depth grows toward the viewer. */
export function project(p, phi = 25, elev = 8) {
  const a = (phi * Math.PI) / 180, e = (elev * Math.PI) / 180, depth = -p.x * Math.cos(a) + p.z * Math.sin(a);
  return { x: (p.x * Math.sin(a) + p.z * Math.cos(a)) * 100, y: -(p.y * Math.cos(e) - depth * Math.sin(e)) * 100, d: depth };
}

const P = (x, y, z) => ({ x, y, z });
function scenery(props = [], body) {
  const out = [];
  for (const o of props) {
    if (o.type === 'mat') { const z = o.z ?? 0, half = (o.len ?? 1.7) / 2; out.push({ w: 3, pts: [P(0, -0.02, z - half), P(0, -0.02, z + half)] }); }
    if (o.type === 'wall') out.push({ w: 4, pts: [P(0, 0, o.z + 0.03), P(0, 1.75, o.z + 0.03)] });
    if (o.type === 'chair') {
      const [x = 0, , z = 0] = o.at ?? [], back = o.yaw === 180 ? 1 : -1;
      out.push({ w: 4, pts: [P(x, 0.43, z - 0.21), P(x, 0.43, z + 0.2)] }, { w: 3, pts: [P(x, 0, z + 0.19), P(x, 0.43, z + 0.19)] }, { w: 3, pts: [P(x, 0, z + back * 0.21), P(x, 0.9, z + back * 0.21)] }, { w: 3, pts: [P(x, 0, z - back * 0.19), P(x, 0.43, z - back * 0.19)] });
    }
    if (o.type === 'band') o.at.forEach((end, i) => out.push({ w: 1.5, gear: true, pts: [body.sides[i].palm, P(...end)] }));
    if (o.type === 'bottles') for (const s of body.sides) out.push({ w: 7, gear: true, pts: [s.palm, P(s.palm.x, s.palm.y + 0.09, s.palm.z)] });
  }
  return out;
}

function bones(body) {
  const spine = [body.root, body.at(0.2).p, body.at(0.4).p, body.neck], out = [{ side: null, w: 19, pts: spine }];
  body.sides.forEach((s, side) => {
    out.push({ side, w: 13, pts: [s.hip, s.knee] }, { side, w: 10, pts: [s.knee, s.ankle] }, { side, w: 7, pts: [s.heel, s.toe] });
    out.push({ side, w: 8.5, pts: [s.shoulder, s.elbow] }, { side, w: 7, pts: [s.elbow, s.wrist] }, { side, w: 6, pts: [s.wrist, s.palm] });
  });
  out.push({ side: null, w: 9, pts: [body.sides[0].shoulder, body.sides[1].shoulder] }, { side: null, w: 12, pts: [body.sides[0].hip, body.sides[1].hip] });
  return out;
}

/** bodies: [start, far end]. Returns an SVG string; colours come from the classes, so both themes work. */
export function figureSVG([from, to], { phi = 25, elev = 8, props = [] } = {}) {
  const seen = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
  const draw = (body) => {
    const items = bones(body).map((b) => ({ ...b, pts: b.pts.map((p) => project(p, phi, elev)) }));
    const head = project(body.head, phi, elev);
    items.push({ head: true, w: 0, pts: [head] });
    for (const it of items) { it.d = it.pts.reduce((n, p) => n + p.d, 0) / it.pts.length; for (const p of it.pts) { const r = it.head ? 11 : it.w / 2; seen.minX = Math.min(seen.minX, p.x - r); seen.maxX = Math.max(seen.maxX, p.x + r); seen.minY = Math.min(seen.minY, p.y - r); seen.maxY = Math.max(seen.maxY, p.y + r); } }
    return items.sort((a, b) => a.d - b.d);
  };
  const path = (pts) => `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
  const nearSide = (items) => { const depth = [0, 1].map((s) => items.filter((i) => i.side === s).reduce((n, i) => n + i.d, 0)); return depth[0] >= depth[1] ? 0 : 1; };
  const paint = (items, ghost) => {
    const near = nearSide(items);
    return items.map((it) => {
      const tone = it.side == null || it.side === near ? 'near' : 'far';
      if (it.head) return `<circle class="f-head" cx="${it.pts[0].x.toFixed(1)}" cy="${it.pts[0].y.toFixed(1)}" r="10.5"/>`;
      return `${ghost ? '' : `<path class="f-edge" d="${path(it.pts)}" stroke-width="${it.w + 2.4}"/>`}<path class="f-${tone}" d="${path(it.pts)}" stroke-width="${it.w}"/>`;
    }).join('');
  };
  const ghost = draw(from), solid = draw(to);
  const things = scenery(props, to).map((t) => ({ ...t, pts: t.pts.map((p) => project(p, phi, elev)) }));
  for (const t of things) for (const p of t.pts) { seen.minX = Math.min(seen.minX, p.x); seen.maxX = Math.max(seen.maxX, p.x); seen.minY = Math.min(seen.minY, p.y); seen.maxY = Math.max(seen.maxY, p.y); }
  const floor = Math.max(0, seen.maxY), pad = 8;
  const w = Math.max(seen.maxX - seen.minX, (floor - seen.minY) * 0.9) + pad * 2, h = floor - seen.minY + pad * 2, x = (seen.minX + seen.maxX) / 2 - w / 2;
  return `<svg class="f-svg" viewBox="${x.toFixed(0)} ${(seen.minY - pad).toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">`
    + `<ellipse class="f-shadow" cx="${((seen.minX + seen.maxX) / 2).toFixed(1)}" cy="${(floor - 1).toFixed(1)}" rx="${((seen.maxX - seen.minX) * 0.52).toFixed(1)}" ry="4.5"/>`
    + things.filter((t) => !t.gear).map((t) => `<path class="f-prop" d="${path(t.pts)}" stroke-width="${t.w}"/>`).join('')
    + `<g class="f-ghost">${paint(ghost, true)}</g><g>${paint(solid, false)}</g>`
    + things.filter((t) => t.gear).map((t) => `<path class="f-gear" d="${path(t.pts)}" stroke-width="${t.w}"/>`).join('')
    + '</svg>';
}
