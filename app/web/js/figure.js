// A small printed figure that shows each move. Side view, eight joints, two poses per move.
const P = (s) => s.split(' ').map((p) => p.split(',').map(Number)); // ankle knee hip shoulder head elbow hand
const MOVES = {
  squat: [P('50,112 51,85 49,58 50,30 53,14 60,45 63,33'), P('50,112 69,92 36,84 52,57 60,43 63,71 67,59')],
  chair: [P('64,112 63,85 60,58 60,30 63,14 70,45 73,33'), P('64,112 64,86 36,83 42,55 48,40 52,69 57,57')],
  split: [P('68,112 66,86 52,60 52,32 55,16 62,47 65,35 30,109 41,87'), P('68,112 70,87 52,82 52,54 55,38 62,69 65,57 30,109 43,107')], // the last two joints are the other leg: foot, knee
  march: [P('50,112 51,85 49,58 50,30 53,14 60,45 63,33 49,112 47,85'), P('66,96 73,74 49,58 50,29 53,13 60,44 63,32 49,112 47,85')],
  seated: [P('64,112 64,86 36,83 38,53 41,37 51,34 47,8'), P('64,112 64,86 36,83 38,53 42,37 47,68 54,55')],
};
const CHAIR = '<path d="M20 52V86M20 86H48M24 86V112M46 86V112" fill="none" stroke="var(--line, var(--ink))" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>';
const LIGHT = 'transform="translate(-1.1 -1.1)" fill="none" stroke="#fff" stroke-opacity=".55" stroke-linecap="round" stroke-linejoin="round"'; // light from the upper left

export class Figure {
  constructor(el, move) {
    this.set = MOVES[move] ?? MOVES.squat;
    const limb = (id, w, fill) => `<path data-e="${id}" fill="none" stroke="var(--ink)" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/><path data-l="${id}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path data-s="${id}" stroke-width="${(w * 0.28).toFixed(1)}" ${LIGHT}/>`;
    const far = 'color-mix(in srgb, var(--paper) 68%, var(--ink))'; // the leg behind is a little in the shade
    el.innerHTML = `<svg viewBox="6 0 88 120" aria-hidden="true">${['chair', 'seated'].includes(move) ? CHAIR : ''}<ellipse cx="50" cy="117" rx="34" ry="3" fill="#000" fill-opacity=".28"/><path d="M8 117H92" stroke="var(--line, var(--ink))" stroke-width="2.5" stroke-linecap="round"/>${this.set[0][7] ? limb('back', 9, far) : ''}${limb('leg', 9, 'var(--paper)')}${limb('trunk', 13, 'var(--paper)')}<circle data-h r="9" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/><circle data-g r="2.6" fill="#fff" fill-opacity=".65"/><rect data-p width="7" height="13" rx="2" fill="#3fb68c" stroke="var(--ink)" stroke-width="1.5"/>${limb('arm', 5, 'var(--paper)')}</svg>`;
    this.q = (s) => el.querySelectorAll(s);
    this.pose(0);
  }
  /** 0 is up, 1 is down. */
  pose(k) {
    const j = this.set[0].map((a, i) => a.map((v, n) => (v + (this.set[1][i][n] - v) * Math.min(1, Math.max(0, k))).toFixed(1)));
    const [ankle, knee, hip, shoulder, head, elbow, hand, foot2, knee2] = j, d = (...p) => `M${p.map((x) => x.join(' ')).join('L')}`;
    const put = (id, path) => this.q(`[data-e=${id}],[data-l=${id}],[data-s=${id}]`).forEach((e) => e.setAttribute('d', path));
    if (foot2) put('back', d([+foot2[0] + 6, foot2[1]], foot2, knee2, hip));
    put('leg', d([+ankle[0] + 6, ankle[1]], ankle, knee, hip)); put('trunk', d(hip, shoulder)); put('arm', d(shoulder, elbow, hand));
    const h = this.q('[data-h]')[0], p = this.q('[data-p]')[0];
    h.setAttribute('cx', head[0]); h.setAttribute('cy', head[1]);
    const g = this.q('[data-g]')[0];
    g.setAttribute('cx', head[0] - 3); g.setAttribute('cy', head[1] - 3);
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
