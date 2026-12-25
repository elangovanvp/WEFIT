import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAME, VoiceTimer, firstBreath, pitchStrength } from '../web/js/voice.js';
import { RiseTimer } from '../web/js/motion.js';
import { Caller, answerScore, bandOf, breathShare, judgeRep, readyToGo, syllablesBefore } from '../web/js/engine.js';
import { SilenceGuard, isChant, overlap, readWords } from '../web/js/guard.js';

// Repeatable random numbers, so a failure can be reproduced.
function rng(seed) {
  let s = seed;
  const u = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  return () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u());
}
const SR = 16000;
const noise = (ms, level, r) => Float32Array.from({ length: (SR * ms) / 1000 }, () => r() * level);
const voice = (ms, level, r, hz = 170) =>
  Float32Array.from({ length: (SR * ms) / 1000 }, (_, i) => {
    let v = 0;
    for (let h = 1; h <= 6; h++) v += Math.sin((2 * Math.PI * hz * h * i) / SR) / h;
    return v * level + r() * level * 0.1;
  });
const join = (...a) => { const o = new Float32Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
function run(timer, audio) {
  for (let i = 0; i + FRAME <= audio.length; i += FRAME) timer.push(audio.subarray(i, i + FRAME), (i / SR) * 1000);
  timer.finish();
  return timer.segments;
}
function timerFor(level, r) {
  const t = new VoiceTimer(), n = noise(1000, level, r), f = [];
  for (let i = 0; i + FRAME <= n.length; i += FRAME) f.push(n.subarray(i, i + FRAME));
  t.calibrate(f);
  return t;
}

test('a voice has a pitch and noise does not', () => {
  const r = rng(1);
  assert.ok(pitchStrength(voice(20, 0.1, r)) > 0.8);
  assert.ok(pitchStrength(noise(20, 0.1, r)) < 0.45);
});

test('voice start is found within 60 ms, quiet and loud voices alike', () => {
  for (const level of [0.02, 0.05, 0.3]) {
    const r = rng(2), t = timerFor(0.002, r);
    const s = run(t, join(noise(500, 0.002, r), voice(600, level, r), noise(600, 0.002, r)));
    assert.equal(s.length, 1);
    assert.ok(Math.abs(s[0].start - 500) <= 60, `start ${s[0].start}`);
    assert.ok(Math.abs(s[0].end - 1100) <= 60, `end ${s[0].end}`);
  }
});

test('panting without a voice is not an answer', () => {
  const r = rng(3), t = timerFor(0.002, r);
  assert.equal(run(t, join(noise(300, 0.002, r), noise(900, 0.08, r), noise(500, 0.002, r))).length, 0);
});

test('a breath in the middle of a line is found', () => {
  const r = rng(4), t = timerFor(0.002, r);
  const s = run(t, join(noise(200, 0.002, r), voice(900, 0.1, r), noise(700, 0.05, r), voice(500, 0.1, r), noise(500, 0.002, r)));
  const b = firstBreath(s);
  assert.equal(b.broke, true);
  assert.ok(Math.abs(b.end - 1100) <= 60);
});

test('a short pause between words is not a breath', () => {
  assert.equal(firstBreath([{ start: 0, end: 400 }, { start: 700, end: 1500 }]).broke, false);
  assert.equal(firstBreath([]), null);
});

// A squat: stand, go down `depth` metres, come up. Acceleration is taken from the position curve.
function squats(n, { depth = 0.35, period = 2.8, tilt = 0.4, jitter = 0.25, hz = 60, seed = 5 } = {}) {
  const r = rng(seed), out = [], rises = [];
  const pos = (t) => { const k = Math.floor(t / period), p = t / period - k; return k < n && p < 0.7 ? -depth * 0.5 * (1 - Math.cos((2 * Math.PI * p) / 0.7)) : 0; };
  for (let k = 0; k < n; k++) rises.push((3 + k * period + 0.35 * period) * 1000);
  for (let i = 0; i < (n * period + 5) * hz; i++) {
    const T = i / hz, t = T - 3, h = 1 / 60;
    const a = t < 0 ? 0 : (pos(t + h) - 2 * pos(t) + pos(t - h)) / (h * h);
    const g = 9.81 + a;
    out.push([T * 1000, g * Math.sin(tilt) + r() * jitter, g * Math.cos(tilt) + r() * jitter, r() * jitter]);
  }
  return { out, rises };
}

test('squats are counted at several depths, speeds, phone angles and sensor rates', () => {
  for (const o of [{}, { depth: 0.22 }, { depth: 0.5, period: 3.6 }, { period: 2.2 }, { tilt: 1.3 }, { hz: 30 }, { hz: 100, jitter: 0.5 }]) {
    const { out, rises } = squats(10, o), d = new RiseTimer(), got = [];
    for (const s of out) { const t = d.push(...s); if (t != null) got.push(t); }
    assert.ok(Math.abs(got.length - 10) <= 1, `${JSON.stringify(o)} counted ${got.length}`);
    for (const g of got) assert.ok(rises.some((x) => g - x > -200 && g - x < 1100), `${JSON.stringify(o)} rise at ${g}`);
  }
});

test('standing still, or shaking the phone, is not a rep', () => {
  const r = rng(6);
  const still = new RiseTimer(), shake = new RiseTimer();
  let a = 0, b = 0;
  for (let i = 0; i < 60 * 20; i++) {
    const t = (i * 1000) / 60;
    if (still.push(t, r() * 0.2, 9.81 + r() * 0.2, r() * 0.2) != null) a++;
    if (shake.push(t, r() * 0.3, 9.81 + 3 * Math.sin(2 * Math.PI * 5 * (t / 1000)), r() * 0.3) != null) b++;
  }
  assert.equal(a, 0);
  assert.equal(b, 0);
  assert.equal(still.moving, false);
});

test('Do Gawah: a rep needs voice and movement together', () => {
  assert.equal(judgeRep({ voiceAt: 1000, riseAt: 2050, hasMotion: true }).counted, true);
  for (const gap of [1200, 2000, 3000]) assert.equal(judgeRep({ voiceAt: 1000 + gap, riseAt: 1000, hasMotion: true }).why, 'apart', `${gap} ms apart`);
  const j = (o) => judgeRep({ hasMotion: true, voiceAt: null, riseAt: null, ...o });
  assert.equal(j({ voiceAt: 1000, riseAt: 900 }).counted, true);
  assert.deepEqual(j({ voiceAt: 1000 }), { counted: false, why: 'no-move' });
  assert.deepEqual(j({ riseAt: 1000 }), { counted: false, why: 'no-voice' });
  assert.equal(j({ voiceAt: 5000, riseAt: 1000 }).why, 'apart');
  assert.deepEqual(judgeRep({ hasMotion: false, voiceAt: 5, riseAt: null }), { counted: true, why: 'voice-only' });
});

test('breath check compares a person only with themselves', () => {
  const rest = { ms: 9000, syl: 42 };
  const s = breathShare({ rest, now: { ms: 4500, syl: 21 } });
  assert.ok(Math.abs(s.share - 0.5) < 0.01 && s.sure);
  assert.equal(bandOf(0.7), 'easy'); assert.equal(bandOf(0.5), 'working'); assert.equal(bandOf(0.2), 'hard');
  const odd = breathShare({ rest, now: { ms: 3000, syl: 42 } });
  assert.equal(odd.sure, false);
  assert.ok(odd.share < 0.4, 'when Saaras and the phone disagree, trust the phone');
  assert.equal(breathShare({ rest: { ms: 8000 }, now: { ms: 4000 } }).by, 'phone');
});

test('only the syllables before the breath are counted', () => {
  const w = [{ syl: 2, start: 0 }, { syl: 2, start: 400 }, { syl: 3, start: 2400 }];
  assert.equal(syllablesBefore(w, 1000), 4);
});

test('one bad answer changes nothing, two out of three make it easier', () => {
  const c = new Caller({ rungs: [4, 6, 8, 10], step: 2 });
  const good = { heard: true, broke: false, delayMs: 700 }, bad = { heard: true, broke: true, delayMs: 700 };
  for (const a of [good, bad, good]) c.answer(a);
  assert.equal(c.rung, 8);
  assert.equal(c.answer(bad), 'easier');
  assert.equal(c.rung, 6);
  assert.equal(c.answer(bad), 'hold', 'it waits for three fresh answers before moving again');
});

test('quick strong answers make it harder, and limits hold', () => {
  const c = new Caller({ rungs: [4, 6, 8], step: 0 });
  for (let i = 0; i < 40; i++) c.answer({ heard: true, broke: false, delayMs: 300, long: true });
  assert.equal(c.rung, 8); assert.equal(c.gapMs, 600, 'harder is a longer line, never a rush');
  for (let i = 0; i < 60; i++) c.answer({ heard: false });
  assert.equal(c.rung, 4); assert.equal(c.gapMs, 1500);
});

test('short shouts alone never make it harder', () => {
  const c = new Caller({ rungs: [4, 6, 8], step: 0 });
  for (let i = 0; i < 12; i++) c.answer({ heard: true, broke: false, delayMs: 300 });
  assert.equal(c.rung, 4);
  c.answer({ heard: true, broke: false, delayMs: 700, long: true });
  assert.equal(c.rung, 6);
});

test('a slow answer scores as struggling', () => {
  assert.equal(answerScore({ heard: true, broke: false, delayMs: 1500 }), -1);
});

test('rest ends on a full answer, not on a timer', () => {
  const ok = { heard: true, broke: false, delayMs: 600 };
  assert.equal(readyToGo({ ...ok, restMs: 5000 }), 'wait');
  assert.equal(readyToGo({ ...ok, restMs: 20000 }), 'ready');
  assert.equal(readyToGo({ ...ok, broke: true, restMs: 60000 }), 'wait');
  assert.equal(readyToGo({ heard: false, restMs: 130000 }), 'long-rest');
});

test('guard: stop and pain words win in Hindi, Tamil and English', () => {
  const L = 'आज रुकना नहीं है';
  assert.equal(readWords('रुको रुको', 'हईशा'), 'stop');
  assert.equal(readWords('घुटने में दर्द है', L), 'pain');
  assert.equal(readWords('முட்டி வலிக்குது', 'ஐலசா'), 'pain');
  assert.equal(readWords('போதும் நிறுத்து', 'ஐலசா'), 'stop');
  assert.equal(readWords('Stop please', 'हईशा'), 'stop');
});

test('guard: sweat, strength and waiting are not pain or stop', () => {
  for (const h of ['पसीने छूट गए', 'बहुत पसीने आ रहे हैं', 'வலிமை', 'I am waiting']) assert.equal(readWords(h, 'हईशा'), 'unsure', h);
  for (const h of ['पसीने आ रहे हैं और सीने में दर्द है', 'सीने में जलन', 'வலிமை இல்லை, வலிக்குது', 'தலைவலி', 'கால்வலி']) assert.equal(readWords(h, 'हईशा'), 'pain', h);
  assert.equal(readWords('सीने में जलन', 'पसीने की बारिश'), 'pain'); // a line about sweat must not hide chest pain
  assert.equal(readWords('wait', 'हईशा'), 'stop');
});

test('guard: the chant itself never stops the workout, even spelled differently', () => {
  assert.equal(readWords('आज रुकना नहीं है।', 'आज रुकना नहीं है'), 'chant');
  assert.equal(readWords('हैशा', 'हईशा'), 'chant');
  assert.equal(readWords('मम्मी आ रहा हूँ', 'आज रुकना नहीं है'), 'unsure');
  assert.equal(readWords('', 'हईशा'), 'empty');
  assert.ok(overlap('सीढ़ी बोली थक', 'सीढ़ी बोली थक जाओगे') > 0.7);
});

test('guard: the shout is known by its sound, however Saaras spells it', () => {
  // The first five are what live Saaras really wrote for "हईशा" on 24 Dec 2026.
  for (const h of ['हे शाह!', 'हयशा।', 'हैशा।', 'हैइशा', 'हईशा।', 'है शाह']) assert.equal(readWords(h, 'हईशा'), 'chant', h);
  for (const h of ['ஐலசா', 'ஐ லசா', 'ஐலேசா!']) assert.equal(readWords(h, 'ஐலசா'), 'chant', h);
  assert.ok(isChant('दम लगा के हैइशा, दम लगा के हैइशा, दम लगा के', 'दम लगा के हईशा'));
  assert.ok(isChant('सीढ़ी बोली, थक', 'सीढ़ी बोली थक जाओगे, हमने बोला देख लेना'));
  for (const h of ['कैसे हो', 'पानी', 'मम्मी आ रहा हूँ', 'थोड़ा धीरे चलाओ', 'हाँ']) assert.equal(readWords(h, 'हईशा'), 'unsure', h);
  for (const h of ['बस', 'बस बस', 'बस करो']) assert.equal(readWords(h, 'हईशा'), 'stop', h);
  assert.equal(readWords('दम लगा के हईशा', 'दम लगा के हईशा'), 'chant');
});

test('silence: one miss is fine, two asks, moving quietly only nudges', () => {
  const g = new SilenceGuard();
  assert.equal(g.answer({ heard: false, moved: false }), 'ok');
  assert.equal(g.answer({ heard: false, moved: false }), 'ask');
  assert.equal(g.answer({ heard: true }), 'ok');
  assert.equal(g.answer({ heard: false, moved: true }), 'nudge');
});
