// Tara's voice: Bulbul through our own server, with a level meter so her mouth can follow. Without it, a voice
// that lives on this phone, if there is one for the language. Call it only when book.prefs.voice is on.
import { ui } from './text.js';

let ctx = null, turn = 0, cut = null;

/** Stops whatever is being said, at once. */
export function hush() {
  turn++;
  cut?.(); cut = null;
  globalThis.speechSynthesis?.cancel();
}

/** Resolves when the line has been said, with false if it could not be said or was cut off. */
export async function speak(text, { onLevel = () => {}, lang = ui() } = {}) {
  hush();
  const my = turn, line = String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 240);
  if (!line) return false;
  // Made and woken before anything slow: browsers allow sound only soon after a tap.
  try { ctx ??= new AudioContext(); ctx.resume().catch(() => {}); } catch { ctx = null; }
  const stop = new AbortController(), giveUp = setTimeout(() => stop.abort(), 9000);
  cut = () => stop.abort();
  try {
    if (!ctx) throw new Error('no audio');
    const r = await fetch('api/say', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: line, lang }), signal: stop.signal });
    if (!r.ok) throw new Error(`say ${r.status}`);
    const sound = await ctx.decodeAudioData(await r.arrayBuffer());
    if (ctx.state !== 'running') await Promise.race([ctx.resume(), new Promise((ok) => setTimeout(ok, 300))]);
    if (ctx.state !== 'running') throw new Error('not allowed to play');
    if (my !== turn) return false;
    await play(sound, onLevel);
    return my === turn;
  } catch {
    return my === turn ? phoneVoice(line, lang, onLevel) : false;
  } finally { clearTimeout(giveUp); }
}

function play(sound, onLevel) {
  return new Promise((done) => {
    const src = ctx.createBufferSource(), meter = ctx.createAnalyser();
    meter.fftSize = 512;
    src.buffer = sound; src.connect(meter).connect(ctx.destination);
    const wave = new Float32Array(meter.fftSize);
    let frame = 0, over = false;
    const end = () => {
      if (over) return;
      over = true; cancelAnimationFrame(frame); clearTimeout(late); onLevel(0);
      try { src.stop(); } catch { /* it had ended */ }
      src.disconnect(); done();
    };
    const look = () => {
      meter.getFloatTimeDomainData(wave);
      let sum = 0;
      for (const x of wave) sum += x * x;
      onLevel(Math.min(1, Math.sqrt(sum / wave.length) * 4.5));
      frame = requestAnimationFrame(look);
    };
    const late = setTimeout(end, sound.duration * 1000 + 1500); // a hidden page gets no frames, and may get no "ended"
    src.onended = end; cut = end;
    src.start(); look();
  });
}

/** Only a voice that is on the phone: an online one would send the words to someone else. */
function phoneVoice(text, lang, onLevel) {
  const synth = globalThis.speechSynthesis, voice = synth?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));
  if (!voice) return false;
  return new Promise((done) => {
    const u = Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: voice.lang });
    let beat = 0, over = false;
    const end = (said) => { if (over) return; over = true; clearInterval(beat); clearTimeout(late); onLevel(0); done(said); };
    const late = setTimeout(() => end(true), 2500 + text.length * 140);
    let step = 0;
    u.onstart = () => { beat = setInterval(() => onLevel([0.55, 0.2, 0.75, 0.35, 0.1][step++ % 5]), 110); }; // it gives no sound to measure
    u.onend = () => end(true); u.onerror = () => end(false);
    cut = () => { synth.cancel(); end(false); };
    synth.speak(u);
  });
}
