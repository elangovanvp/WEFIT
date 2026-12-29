// Food arithmetic, with no page and no storage: what a portion holds, what a meal adds up to, what a person
// may be offered, and what can stand in for a dish. Sums are kept unrounded and rounded once, at the end.
// An unknown number stays unknown (null) and never turns into 0.

export const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat', 'fibre'];
export const SLOTS = ['breakfast', 'lunch', 'snack', 'dinner'];

const known = (x) => typeof x === 'number' && Number.isFinite(x);

/** One portion, unrounded. */
export function portion(food, grams) {
  const g = known(grams) && grams > 0 ? grams : 0;
  return Object.fromEntries(NUTRIENTS.map((k) => [k, known(food?.per100?.[k]) ? (food.per100[k] * g) / 100 : null]));
}

/**
 * Adds items [{food: id, grams}], unrounded. A nutrient nobody knows is null. A nutrient that some items lack
 * is the sum of the known ones and is listed in `partial`, so the screen can say "at least".
 */
export function total(items, find) {
  const sum = Object.fromEntries(NUTRIENTS.map((k) => [k, 0])), have = {}, partial = new Set();
  for (const it of items ?? []) {
    const p = portion(find(it.food), it.grams);
    for (const k of NUTRIENTS) {
      if (p[k] === null) partial.add(k);
      else { sum[k] += p[k]; have[k] = true; }
    }
  }
  if (items?.length) for (const k of NUTRIENTS) if (!have[k]) sum[k] = null;
  return { ...sum, partial: [...partial].filter((k) => sum[k] !== null) };
}

/** Rounded once: whole kcal, one decimal for grams. */
export function rounded(t) {
  return Object.fromEntries(NUTRIENTS.map((k) => [k, t[k] === null || t[k] === undefined ? null : k === 'kcal' ? Math.round(t[k] + 1e-9) : Math.round(t[k] * 10 + 1e-9) / 10]));
}

/** The daybook's meal shape. Totals are always worked out again from the items. */
export function mealData({ slot, items, via, note }, find) {
  const clean = (items ?? []).filter((it) => find(it.food) && it.grams > 0).map((it) => ({ food: it.food, grams: Math.round(it.grams * 10) / 10 }));
  return { slot, items: clean, ...rounded(total(clean, find)), via, ...(note ? { note } : {}) };
}

/** A day's meal entries, summed from their items (not from already rounded totals) and rounded once. */
export function dayTotal(meals, find) {
  const items = [], loose = [];
  for (const m of meals) {
    if (m.items?.length && m.items.every((it) => find(it.food))) items.push(...m.items);
    else loose.push(m);
  }
  const t = total(items, find), partial = new Set(t.partial);
  const out = {};
  for (const k of NUTRIENTS) {
    let sum = items.length ? t[k] : null;
    if (items.length && sum === null) partial.add(k);
    for (const m of loose) { if (known(m[k])) sum = (sum ?? 0) + m[k]; else partial.add(k); }
    out[k] = meals.length ? sum : 0;
  }
  return { ...rounded(out), partial: [...partial].filter((k) => out[k] !== null) };
}

// ---------- what may be offered ----------

const SAME = {
  milk: 'dairy', lactose: 'dairy', dairy: 'dairy', curd: 'dairy',
  wheat: 'gluten', gluten: 'gluten', maida: 'gluten',
  peanut: 'peanut', peanuts: 'peanut', groundnut: 'peanut', groundnuts: 'peanut',
  nut: 'nut', nuts: 'nut', 'tree nut': 'nut', 'tree nuts': 'nut', cashew: 'nut', almond: 'nut',
  soy: 'soy', soya: 'soy', egg: 'egg', eggs: 'egg', fish: 'fish', seafood: 'fish',
};
export const allergensOf = (profile) => [...new Set((profile?.allergies ?? []).map((a) => { const s = String(a).trim().toLowerCase(); return SAME[s] ?? s; }).filter(Boolean))];

export const DIETS = { veg: ['veg', 'vegan'], egg: ['veg', 'vegan', 'egg'], vegan: ['vegan'], nonveg: ['veg', 'vegan', 'egg', 'nonveg'] };

const namesOf = (f) => [f.id.replace(/-/g, ' '), f.name.en, f.name.hi, f.name.ta, ...(f.aliases ?? [])].map((s) => String(s).toLowerCase());
/** Whole words only: a dislike of "tea" must not hide "steamed". */
const hasWords = (text, phrase) => ` ${text.replace(/[(),]/g, ' ').replace(/\s+/g, ' ')} `.includes(` ${phrase} `);

/** Why this dish must not be offered, or null. Allergy first: it matters most. */
export function blocked(food, profile, unavailable = []) {
  const mine = allergensOf(profile), hit = (food.contains ?? []).filter((c) => mine.includes(c));
  // An allergy we have no tag for (say "sesame") still hides a dish that names it.
  const named = mine.filter((a) => !SAME[a] && namesOf(food).some((n) => hasWords(n, a)));
  if (hit.length || named.length) return { why: 'allergy', list: [...hit, ...named] };
  const eats = DIETS[profile?.diet] ?? DIETS.veg;
  if (!eats.some((t) => food.tags?.includes(t))) return { why: 'diet' };
  for (const raw of profile?.dislikes ?? []) {
    const d = String(raw).trim().toLowerCase();
    if (d && namesOf(food).some((n) => hasWords(n, d))) return { why: 'dislike' };
  }
  if (unavailable.some((u) => { const s = String(u).toLowerCase(); return s === food.id || s === food.name.en.toLowerCase(); })) return { why: 'unavailable' };
  return null;
}

export const offered = (foods, profile, unavailable = []) => foods.filter((f) => !blocked(f, profile, unavailable));

// ---------- finding a dish ----------

/** Hinglish is spelt many ways: daal/dal, paneer/panir, chhole/chole. */
export const fold = (s) => String(s).toLowerCase().normalize('NFC').replace(/[()\-.,]/g, ' ')
  .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/w/g, 'v').replace(/chh/g, 'ch').replace(/([a-z])\1/g, '$1').replace(/\s+/g, ' ').trim();

export function search(foods, query) {
  const q = fold(query);
  if (!q) return [...foods];
  const scored = [];
  for (const f of foods) {
    let best = 0;
    for (const [i, raw] of namesOf(f).entries()) {
      const n = fold(raw), main = i < 4 ? 1 : 0;
      if (n === q) best = Math.max(best, 100 + main);
      else if (n.startsWith(q)) best = Math.max(best, 80 + main);
      else if (` ${n}`.includes(` ${q}`)) best = Math.max(best, 60 + main);
      else if (q.length >= 3 && n.includes(q)) best = Math.max(best, 40 + main);
    }
    if (best) scored.push([best, f]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map(([, f]) => f);
}

// ---------- portions ----------

export const stepOf = (food) => food.serving.g / 2;
/** The weight to start from when nothing else is known. */
export const usualGrams = (food) => food.serving.g * (food.usual ?? 1);
export const maxOf = (food) => food.serving.g * (food.serving.g <= 45 ? 10 : 5);
export const limit = (food, grams) => Math.min(maxOf(food), Math.max(Math.min(food.serving.g / 2, 10), grams));

/** 1.5 -> "1½". How many household servings a weight is, to the nearest quarter. */
export function servings(grams, servingG) {
  const q = Math.round((grams / servingG) * 4) / 4;
  const whole = Math.floor(q), part = { 0.25: '¼', 0.5: '½', 0.75: '¾' }[q - whole] ?? '';
  return whole === 0 ? part || '0' : `${whole}${part}`;
}

/** Shown numbers admit they are rough: energy to the nearest 10 (5 when small), grams to the nearest whole. */
export function approx(value, kind = 'g') {
  if (value === null || value === undefined) return null;
  if (kind === 'kcal') return value < 60 ? Math.round(value / 5) * 5 : Math.round(value / 10) * 10;
  return value > 0 && value < 1 ? Math.round(value * 2) / 2 : Math.round(value);
}

// ---------- standing in for a dish ----------

/**
 * Real alternatives the person may eat: the same kind of food first, then the same place in the meal, then
 * close in energy and protein. Each comes with a portion that roughly matches the energy of the original.
 */
export function alternatives(food, foods, { profile, unavailable = [], grams = food.serving.g, n = 4, slot = null } = {}) {
  const want = portion(food, grams);
  return offered(foods, profile, unavailable)
    .filter((f) => f.id !== food.id && f.meals.length && (!slot || f.meals.includes(slot)) && f.role === food.role)
    .map((f) => {
      const servingsNeeded = want.kcal && f.per100.kcal ? want.kcal / portion(f, f.serving.g).kcal : 1;
      const count = Math.min(f.serving.g <= 45 ? 5 : 2, Math.max(0.5, Math.round(servingsNeeded * 2) / 2));
      const g = count * f.serving.g, got = portion(f, g);
      const score = (f.group === food.group ? 40 : 0) + f.meals.filter((m) => food.meals.includes(m)).length * 6
        - Math.abs((got.protein ?? 0) - (want.protein ?? 0)) * 1.5 - Math.abs((got.kcal ?? 0) - (want.kcal ?? 0)) / 20 - f.price;
      return { food: f, grams: g, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, n);
}

/** Which meal it is likely to be now, from the person's own meal times. */
export function slotAt(date, profile) {
  const at = date.getHours() * 60 + date.getMinutes();
  const min = (hm) => { const [h, m] = String(hm).split(':').map(Number); return h * 60 + (m || 0); };
  const b = min(profile.breakfast), l = min(profile.lunch), d = min(profile.dinner);
  if (at < (b + l) / 2) return 'breakfast';
  if (at < l + 120) return 'lunch';
  if (at < d - 90) return 'snack';
  return 'dinner';
}

/** Same dishes in the same amounts, whatever the order. */
export const signature = (items) => [...(items ?? [])].map((i) => `${i.food}:${Math.round(i.grams)}`).sort().join('+');
