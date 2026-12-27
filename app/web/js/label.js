// The matchbox label of one workout. Everything on it is counted: one sun ray and one knot for
// each counted rep, one rope for each set, a loose strand where voice or body was missing.
import { INK, Rope } from './rope.js';

const W = 1080, H = 1350, M = 60;
const FAMILY = "'Anek', 'Anek Deva', 'Anek Tamil', sans-serif";

/** Cuts a line in two where both parts are about equally wide, after a comma if there is one near. */
function halves(l, wide) {
  const w = l.split(' '), cost = (i) => Math.max(wide(w.slice(0, i).join(' ')), wide(w.slice(i).join(' '))) * (/[,;]$/.test(w[i - 1]) ? 0.8 : 1);
  const at = w.slice(1).map((_, i) => i + 1).reduce((a, b) => (cost(b) < cost(a) ? b : a), 1);
  return w.length < 2 ? [l] : [w.slice(0, at).join(' '), w.slice(at).join(' ')];
}

export async function drawLabel(canvas, { chant, marks, reps, verse, facts, single = false }) {
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'), all = [chant, ...(verse ?? []), ...facts, 'WEFIT 0'].join(' ');
  await Promise.all(['500 40px', '800 40px'].map((f) => document.fonts.load(`${f} ${FAMILY}`, all))).catch(() => {});
  /** Writes one line as large as it fits. */
  const write = (text, x, y, w, size, { color = INK.ink, weight = 800, align = 'left' } = {}) => {
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    g.font = `${weight} ${size}px ${FAMILY}`;
    const s = Math.min(size, (size * w) / g.measureText(text).width);
    g.font = `${weight} ${s}px ${FAMILY}`; g.fillText(text, x, y);
    return s;
  };
  g.fillStyle = INK.body; g.fillRect(0, 0, W, H);
  const sets = marks.filter((m) => m.length).slice(-4), band = sets.length > 3 ? 104 : 130, mid = 540, low = mid + (sets.length * band) / 2, top = mid - (sets.length * band) / 2, sea = top + band / 2; // the first rope is the horizon
  const x0 = M, w0 = W - 2 * M, y0 = M, h0 = H - 2 * M - 120;
  g.save(); g.beginPath(); g.rect(x0, y0, w0, h0); g.clip();
  g.fillStyle = INK.call; g.fillRect(x0, y0, w0, h0);
  g.fillStyle = INK.you; g.fillRect(x0, sea, w0, h0);
  if (reps > 0) { // the sun rises out of the rope
    g.fillStyle = INK.voice; g.beginPath();
    for (let i = 0; i < reps; i++) { const a = Math.PI + ((i + 0.22) / reps) * Math.PI, b = Math.PI + ((i + 0.78) / reps) * Math.PI, R = 900, cx = W / 2; g.moveTo(cx, sea); g.lineTo(cx + R * Math.cos(a), sea + R * Math.sin(a)); g.lineTo(cx + R * Math.cos(b), sea + R * Math.sin(b)); g.closePath(); }
    g.fill();
    g.fillStyle = INK.you; g.beginPath(); g.arc(W / 2, sea, 296, Math.PI, 0); g.fill();
    g.lineWidth = 8; g.strokeStyle = INK.ink; g.stroke();
    write(String(reps), W / 2, sea - 72, 440, 220, { align: 'center' });
  }
  g.restore();
  g.save(); g.beginPath(); g.rect(x0, y0, w0, h0); g.clip();
  g.fillStyle = INK.ink;
  sets.forEach((m, i) => Rope.print(g, { x: x0, y: top + band * (i + 0.5), w: w0, marks: m, total: Math.max(5, ...sets.map((s) => s.length)), thick: sets.length > 3 ? 52 : 62, single }));
  g.restore();
  const wide = (l, size = 58) => { g.font = `800 ${size}px ${FAMILY}`; return g.measureText(l).width; };
  let lines = verse?.length ? verse : [];
  if (lines.some((l) => wide(l) > (w0 - 90) * 1.25)) lines = lines.flatMap((l) => halves(l, wide)); // long Tamil lines in two, so a phone can read them
  const four = lines.length > 2, start = low + Math.max(0, (y0 + h0 - low - (four ? 430 : lines.length ? 400 : 230)) / 2);
  write(chant, W / 2, start + (four ? 100 : 130), w0 - 80, four ? 130 : 170, { align: 'center' });
  // Both lines of a verse share one size: the size the longer one needs.
  if (lines.length) {
    const size = Math.min(four ? 54 : 58, ...lines.map((l) => (58 * (w0 - 90)) / wide(l)));
    lines.forEach((l, i) => write(l, W / 2, start + (four ? 185 + i * size * 1.36 + (i > 1 ? 14 : 0) : 230 + i * size * 1.6), w0, size, { align: 'center' }));
  }
  g.lineWidth = 10; g.strokeStyle = INK.ink; g.strokeRect(x0, y0, w0, h0); g.lineWidth = 4; g.strokeRect(18, 18, W - 36, H - 36);
  write(facts.join('   '), M, H - 84, w0 - 260, 44, { weight: 500 });
  write('WEFIT', W - M, H - 80, 240, 64, { align: 'right' });
}
