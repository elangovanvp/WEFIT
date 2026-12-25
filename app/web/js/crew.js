// Toli: your own earlier shouts, and friends who recorded on this phone, answer just after you.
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
