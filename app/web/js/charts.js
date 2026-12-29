// Pictures of the breath twin. One measure each, zero at the bottom, every value also in words.
import { esc, pct } from './ui.js';
import { t } from './text.js';

const W = 360, L = 40, R = 8;
const axis = (y, ticks) => ticks.map((v) => `<path d="M${L} ${y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('');

/** Each bar is a guess, made before you spoke. Each dot is what you did: filled inside the bar, hollow outside. */
export function reportCard(guesses, h = 'h3') {
  const g = guesses.slice(-12), H = 190, B = 14, y = (v) => 10 + (1 - Math.min(1.1, v) / 1.1) * (H - 10 - B), step = (W - L - R) / Math.max(6, g.length), w = Math.min(14, step - 8);
  const right = g.filter((x) => x.hit).length;
  const marks = g.map((x, i) => { const cx = L + step * (i + 0.5); return `<g><title>${pct(x.lo)}–${pct(x.hi)}: ${pct(x.got)}</title><rect x="${cx - step / 2}" y="0" width="${step}" height="${H}" fill="transparent"/><rect x="${cx - w / 2}" y="${y(x.hi)}" width="${w}" height="${y(x.lo) - y(x.hi)}" rx="${w / 2}" fill="var(--jade-wash)" stroke="var(--jade)" stroke-width="1.5"/><circle cx="${cx}" cy="${y(x.got)}" r="5.5" fill="${x.hit ? 'var(--text)' : 'var(--surface)'}" stroke="${x.hit ? 'var(--surface)' : 'var(--text)'}" stroke-width="${x.hit ? 2 : 2.5}"/></g>`; }).join('');
  return `<${h}>${t('tw_score', { r: right, n: g.length })}</${h}><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.map((x) => `${t(x.hit ? 'r_in' : x.got > x.hi ? 'r_over' : 'r_under', { a: pct(x.lo), b: pct(x.hi) })} ${t('of_rest', { p: pct(x.got) })}.`).join(' '))}">${axis(y, [0, 0.5, 1])}${marks}</svg><p class="small">${t('tw_score_s')}</p>`;
}

/** Breath through a whole workout, as the twin expects it: the line is its best guess, the band holds 8 in 10. */
export function curve(points, sets) {
  const H = 190, B = 20, end = points.at(-1).t, x = (ms) => L + (ms / end) * (W - L - R), y = (v) => 10 + (1 - Math.min(1.1, v) / 1.1) * (H - 10 - B);
  const line = (k) => points.map((p) => `${x(p.t).toFixed(1)} ${y(p[k]).toFixed(1)}`);
  const names = Array.from({ length: sets }, (_, i) => { const s = points.filter((p) => p.set === i + 1 && p.kind === 'rep'); return `<text x="${(x(s[0].t) + x(s.at(-1).t)) / 2}" y="${H - 3}" text-anchor="middle">${i + 1}</text>`; }).join('');
  const e = points.at(-1);
  const spots = points.filter((p) => p.kind === 'rep').map((p) => `<circle cx="${x(p.t).toFixed(1)}" cy="${y(p.share).toFixed(1)}" r="7" fill="transparent"><title>${pct(p.share)} (${pct(p.lo)}–${pct(p.hi)})</title></circle>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('tw_end', { a: pct(e.share), b: pct(e.lo), c: pct(e.hi) }))}">${axis(y, [0, 0.5, 1])}<path d="M${line('hi').join('L')}L${line('lo').reverse().join('L')}Z" fill="var(--jade-wash)"/><path d="M${line('share').join('L')}" fill="none" stroke="var(--jade)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(e.t)}" cy="${y(e.share)}" r="5.5" fill="var(--jade)" stroke="var(--surface)" stroke-width="2"/>${names}${spots}</svg>`;
}

/** The same app for three bodies: reps in each workout. `rows` is [[name, [reps...]]...]. The names stand at the ends of the lines. */
export function threeLines(rows) {
  const H = 176, end = 208, top = Math.max(...rows.flatMap(([, v]) => v)), n = rows[0][1].length;
  const x = (i) => 12 + (i * (end - 12)) / (n - 1), y = (v) => H - 26 - (v / top) * (H - 44), at = rows.map(([, v]) => y(v.at(-1)) + 5);
  for (let i = 1; i < at.length; i++) at[i] = Math.max(at[i], at[i - 1] + 19); // names never sit on each other
  const LOOK = [['var(--jade)', ''], ['var(--text)', '7 4'], ['var(--muted)', '2 5']]; // colour and dash, and each line is named at its end
  const lines = rows.map(([name, v], i) => { const [ink, dash] = LOOK[i % 3]; return `<polyline points="${v.map((r, k) => `${x(k)},${y(r)}`).join(' ')}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-dasharray="${dash}" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${end}" cy="${y(v.at(-1))}" r="5" fill="${ink}"/><text x="${end + 13}" y="${at[i]}"><tspan font-weight="800">${v.at(-1)}</tspan> ${esc(name)}</text>`; }).join('');
  const days = Array.from({ length: n }, (_, i) => `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${i + 1}</text>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(rows.map(([name, v]) => `${name}: ${v.join(', ')}`).join('. '))}"><line x1="0" x2="${end + 6}" y1="${H - 22}" y2="${H - 22}" stroke="var(--line-2)" stroke-width="1"/>${lines}${days}</svg>`;
}
