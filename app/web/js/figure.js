// A small printed figure that shows each move. Side view, eight joints, two poses per move.
const P = (s) => s.split(' ').map((p) => p.split(',').map(Number)); // ankle knee hip shoulder head elbow hand
const MOVES = {
  squat: [P('50,112 51,85 49,58 50,30 53,14 60,45 63,33'), P('50,112 69,92 36,84 52,57 60,43 63,71 67,59')],
  chair: [P('64,112 63,85 60,58 60,30 63,14 70,45 73,33'), P('64,112 64,86 36,83 42,55 48,40 52,69 57,57')],
  march: [P('50,112 51,85 49,58 50,30 53,14 60,45 63,33'), P('66,96 73,74 49,58 50,29 53,13 60,44 63,32')], // the other leg stands
  seated: [P('64,112 64,86 36,83 38,53 41,37 51,34 47,8'), P('64,112 64,86 36,83 38,53 42,37 47,68 54,55')],
};
const CHAIR = '<path d="M20 52V86M20 86H48M24 86V112M46 86V112" fill="none" stroke="var(--line, var(--ink))" stroke-width="5" stroke-linecap="round"/>';
const STANDS = ['var(--ink)', 14, 'var(--paper)', 9].reduce((o, x, i, a) => (i % 2 ? o : `${o}<path d="M54 112L48 112L47 85L49 58" fill="none" stroke="${x}" stroke-width="${a[i + 1]}" stroke-linecap="round" stroke-linejoin="round"/>`), '');

export class Figure {
  constructor(el, move) {
    this.set = MOVES[move] ?? MOVES.squat;
    const limb = (id, w, fill) => `<path data-e="${id}" fill="none" stroke="var(--ink)" stroke-width="${w + 5}" stroke-linecap="round" stroke-linejoin="round"/><path data-l="${id}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    el.innerHTML = `<svg viewBox="6 0 88 120" aria-hidden="true">${move === 'squat' ? '' : move === 'march' ? STANDS : CHAIR}<path d="M8 117H92" stroke="var(--line, var(--ink))" stroke-width="4" stroke-linecap="round"/>${limb('leg', 9, 'var(--paper)')}${limb('trunk', 13, 'var(--paper)')}<circle data-h r="9" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.5"/><rect data-p width="7" height="13" rx="2" fill="var(--ink)"/>${limb('arm', 5, 'var(--paper)')}</svg>`;
    this.q = (s) => el.querySelectorAll(s);
    this.pose(0);
  }
  /** 0 is up, 1 is down. */
  pose(k) {
    const j = this.set[0].map((a, i) => a.map((v, n) => (v + (this.set[1][i][n] - v) * Math.min(1, Math.max(0, k))).toFixed(1)));
    const [ankle, knee, hip, shoulder, head, elbow, hand] = j, d = (...p) => `M${p.map((x) => x.join(' ')).join('L')}`;
    const put = (id, path) => this.q(`[data-e=${id}],[data-l=${id}]`).forEach((e) => e.setAttribute('d', path));
    put('leg', d([+ankle[0] + 6, ankle[1]], ankle, knee, hip)); put('trunk', d(hip, shoulder)); put('arm', d(shoulder, elbow, hand));
    const h = this.q('[data-h]')[0], p = this.q('[data-p]')[0];
    h.setAttribute('cx', head[0]); h.setAttribute('cy', head[1]);
    p.setAttribute('x', hand[0] - 1); p.setAttribute('y', hand[1] - 11);
  }
  /** Shows the move slowly, down and up, until `stop` is called. */
  play(calm) {
    if (calm) { this.pose(0.55); return; }
    const t0 = performance.now(), go = (t) => { const p = ((t - t0) / 3200) % 1; this.pose(p < 0.12 ? 0 : p < 0.45 ? ease((p - 0.12) / 0.33) : p < 0.55 ? 1 : p < 0.82 ? 1 - ease((p - 0.55) / 0.27) : 0); this.raf = requestAnimationFrame(go); };
    this.raf = requestAnimationFrame(go);
  }
  stop() { cancelAnimationFrame(this.raf); this.pose(0); }
}
const ease = (x) => x * x * (3 - 2 * x);
