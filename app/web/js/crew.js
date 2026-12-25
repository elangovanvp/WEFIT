// Toli: your own earlier shouts, and friends who recorded here or sent a voice note, answer just after you.
import { clips, dayOf } from './store.js';

const DELAY = 0.6; // seconds. In our bench test this gap kept the crew from being counted as you.
const SEATS = [[0, -0.6], [0.07, 0.6], [0.13, -0.2], [0.18, 0.25]];

export class Crew {
  constructor(player, { lang, on, saving }) {
    Object.assign(this, { player, lang, on, saving, kept: 0, voices: [] });
  }
  async load() {
    const all = (await clips.all()).filter((c) => c.lang === this.lang);
    const friends = all.filter((c) => c.name), mine = all.filter((c) => !c.name).reverse();
    this.voices = [...friends.slice(-2), ...mine].slice(0, SEATS.length).map((c) => this.toClip(c.pcm));
    return this.voices.length;
  }
  toClip(pcm) {
    const buffer = this.player.ctx.createBuffer(1, pcm.length, 16000);
    let peak = 0.01;
    for (const v of pcm) peak = Math.max(peak, Math.abs(v));
    buffer.getChannelData(0).set(pcm.map((v) => (v / peak) * 0.8)); // every voice gets the same volume
    return { buffer, from: 0, to: buffer.duration };
  }
  answer(onsetMs) {
    if (!this.on) return;
    const at = Math.max(this.player.ctx.currentTime + 0.01, onsetMs / 1000 + DELAY);
    this.voices.forEach((v, i) => this.player.start(v, { at: at + SEATS[i][0], pan: SEATS[i][1], gain: 0.5 }));
  }
  /** At most two shouts are kept per workout, and six in all. */
  async keep(pcm) {
    if (this.kept >= 2 || pcm.length < 16000 * 0.25) return;
    this.kept++;
    await clips.add({ lang: this.lang, day: dayOf(), name: '', pcm });
    const mine = (await clips.all()).filter((c) => !c.name);
    for (const c of mine.slice(0, -6)) await clips.remove(c.id);
    if (this.voices.length < SEATS.length) this.voices.push(this.toClip(pcm));
  }
}

/**
 * One shout out of a voice note: the loudest stretch without a gap, about 2.2 seconds at most.
 * Works on 16 kHz sound. Gives null when nobody speaks.
 */
export function firstShout(pcm) {
  const W = 160, n = Math.floor(pcm.length / W), level = new Float32Array(n);
  for (let i = 0; i < n; i++) { let e = 0; for (let k = i * W; k < (i + 1) * W; k++) e += pcm[k] * pcm[k]; level[i] = Math.sqrt(e / W); }
  const top = Math.max(0, ...level), quiet = n < 300 ? 0 : [...level].sort((a, b) => a - b)[Math.floor(n / 20)]; // under 3 seconds it may be nothing but the shout
  if (top < 0.01 || top < quiet * 3) return null; // silence, or one even noise
  const loud = Math.max(top * 0.12, quiet * 2.5);
  let best = null, from = -1, last = -1, sum = 0;
  const close = () => { if (from >= 0 && last - from >= 24 && (!best || sum > best.sum)) best = { from, last, sum }; };
  for (let i = 0; i < n; i++) if (level[i] >= loud) { if (from < 0 || i - last > 18) { close(); from = i; sum = 0; } last = i; sum += level[i]; }
  close();
  if (!best) return null;
  const a = Math.max(0, best.from - 3) * W, b = Math.min(n, best.last + 5, best.from + 220) * W, out = pcm.slice(a, b), fade = Math.min(800, out.length);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade; // a cut never clicks
  return out;
}
/** Plain sound file (WAV, 16 kHz) that every phone can open. */
export function wav(pcm, rate = 16000) {
  const v = new DataView(new ArrayBuffer(44 + pcm.length * 2)), text = (at, x) => [...x].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  pcm.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return v.buffer;
}
