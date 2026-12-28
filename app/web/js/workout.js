// One workout from the first sound to the summary: opens the microphone and the sensors, builds the parts,
// and puts everything away again, whatever happens. The workout's own rules are in session.js.
import { PLANS, Session } from './session.js';
import { Coach } from './coach.js';
import { Player } from './player.js';
import { Ear } from './ear.js';
import { Crew } from './crew.js';
import { PretendPerson, TODAY, madeUpPast } from './sim.js';
import { Stage } from './stage.js';
import { Usual } from './twin.js';
import { openingOn } from './why.js';
import { dayOf, daysSince, draft } from './store.js';
import { t } from './text.js';
import { app } from './ui.js';
import { record, summary } from './summary.js';
import { getPack, go, keep, me, now, url } from './app.js';

/** Today's new lines are used only once their voice clips have arrived, so nothing ever waits. */
async function addFresh(pack, player) {
  try {
    const r = await fetch(`api/fresh/${pack.lang}`);
    if (!r.ok) return;
    const have = new Set(pack.ladder.map((l) => l.text));
    for (const l of (await r.json()).lines.filter((l) => !have.has(l.text)).slice(0, 8)) {
      if (await player.load(l.clips.normal)) { l.fresh = true; pack.ladder.push(l); }
    }
  } catch { /* the saved lines are enough */ }
}
/** `ctx` and `motionAsk` were made inside the tap, because phones allow them only there. Returns what stops the last screen. */
export async function workout({ ctx, motionAsk, demo, quiet, signal }) {
  let stream = null, coach = null, ear = null, onMotion = null, lock = null, stage = null, closed = false;
  const cleanUp = () => {
    if (closed) return;
    closed = true;
    signal.removeEventListener('abort', cleanUp);
    if (onMotion) removeEventListener('devicemotion', onMotion);
    document.removeEventListener('visibilitychange', awake);
    stage?.close(); coach?.close(); ear?.close(); stream?.getTracks().forEach((x) => x.stop()); lock?.release?.().catch(() => {}); ctx.close().catch(() => {});
    now.live = null;
    delete window.wefit;
  };
  const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { lock = l; if (closed) l.release(); }).catch(() => {}); };
  const fail = (key) => { if (closed) return; cleanUp(); go('home', { error: t(key), back: true }); };
  signal.addEventListener('abort', cleanUp, { once: true });
  try { return await run(); } catch (e) { if (!closed) { console.error(e); fail('broke'); } }

  async function run() {
    let pack;
    try { pack = await getPack(me.lang); } catch { return fail('pack_no'); }
    if (closed) return;
    // Daily and personal lines belong to this session only, including late replies after Back.
    pack = { ...pack, ladder: [...pack.ladder] };
    const player = new Player(ctx), move = demo ? url.get('move') || 'squat' : me.move, act = demo && JSON.parse(url.get('act') || '{"lazy":3}');
    // The demo plays someone who comes back for the fourth time, on a hard day. Their body and their past are made up, and the screen says so.
    const person = demo ? new PretendPerson({ ctx, player, pack, body: url.get('nobody') !== '1', act, known: true }) : null;
    let source;
    if (demo) { if (!(await person.ready())) return fail('demo_no'); source = person.out; } else if (quiet) { // no microphone at all
      source = new ConstantSourceNode(ctx, { offset: 0 }); source.start();
    } else {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
        if (closed) return void stream.getTracks().forEach((x) => x.stop());
        source = ctx.createMediaStreamSource(stream);
      } catch { return fail('mic_no'); }
    }
    await motionAsk;
    if (closed) return;
    // A demo may be shown to other people. Never replay the owner's saved shouts in it.
    const crew = new Crew(player, { lang: me.lang, on: me.crewOn && !demo, saving: me.saveVoice && !demo });
    if (crew.on) await crew.load();
    if (closed) return;
    const id = Date.now(), show = (p) => {
      stage?.show(p);
      if (p.phase === 'result' && !demo) draft.put({ rec: { ...record(session.sum, { id, n: sessions.length + 1, lang: me.lang }), ended: 'stopped', next: session.target, facts: twin.facts() }, twin, usual });
    };
    if (!quiet) ear = new Ear(me.lang, { onStatus: (s) => show({ ear: s }) });
    coach = new Coach({ ctx, player, ear, pack, show, choose: (kind, ms, words) => stage.choose(kind, ms, (x) => coach.wait(x), words), crew, sim: person });
    if (!demo) { onMotion = (e) => coach.onMotion(e); addEventListener('devicemotion', onMotion); }
    await coach.openMic(source);
    if (closed) return coach.close();

    // Load the first voice lines while the room is being measured.
    const urls = (list) => list.map((s) => s?.url).filter(Boolean), say = pack.say, calls = pack.calls.map((c) => c.clips.normal);
    const first = Promise.all([...urls(demo ? [say[PLANS[move].start], say.breath] : [say.hello, say.practice, say.rest_breath]), ...calls.slice(0, 3)].map((u) => player.load(u)));
    const room = await coach.calibrate();
    await Promise.race([first, coach.wait(6000)]);
    if (closed) return;
    (async () => {
      for (const u of [...urls(Object.values(say)), ...calls, ...pack.ladder.slice(0, 6).map((l) => l.clips.normal)]) {
        if (closed) return;
        await player.load(u);
      }
      if (!closed && !quiet && !url.get('nofresh')) await addFresh(pack, player);
    })();
    awake(); document.addEventListener('visibilitychange', awake);

    // What we know about this person: their twin, their usual breath, and how today should open.
    if (quiet && !coach.moved) { me.quiet = false; keep(); return fail('quiet_no'); } // never a dead end: the next tap uses the voice again
    const hasMotion = !!coach.moved, day = dayOf(), restMs = demo ? await person.restMs() : null;
    const past = demo ? madeUpPast(move, restMs) : null;
    const sessions = demo ? past.sessions : me.sessions, days = daysSince(sessions.at(-1)?.day);
    const next = openingOn({ twin: demo ? past.twin.toJSON() : me.twin, move, past: sessions, active: me.active, gentle: me.gentle, sore: me.sore === dayOf(), hurt: me.hurt === dayOf() }), twin = next.twin;
    const open = demo ? { sets: 2, reps: TODAY.reps, why: 'last', aim: 0.5, max: 12 } : next.open, usual = demo ? past.usual : new Usual(me.usual);
    if (open.slow) twin.begin({ move: `${move}_slow${open.slow > 1 ? 2 : ''}`, days });
    if (closed) return;
    let session = null;
    stage = new Stage(app, { lang: me.lang, pack, motion: hasMotion, quiet, press: move === 'seated', move, demo, session: () => session, onStop: () => session?.interrupt('stop') });
    coach.onVoice = (x) => stage.voice(x); coach.onBody = (speed, lift) => stage.body(speed, lift);
    show({ ear: ear?.status });
    ctx.onstatechange = () => { if (!closed) stage.paused(ctx.state === 'running' ? null : () => ctx.resume()); };
    if (room.tooNoisy) { show({ phase: 'intro', say: t('noisy') }); await coach.say('noisy'); }
    session = new Session({
      io: coach, pack, move, hasMotion, quiet, twin, day, ask: me.ask !== false, sit: !!me.sway, opening: open, demo: demo && !url.get('full'),
      usual: demo && !url.get('full') ? { ms: restMs, syl: null } : null, // a real person is measured every day
      learnRest: demo ? null : (ms) => usual.add(ms, days || 1),
    });
    now.live = { session, coach, stage, state: stage.state };
    window.wefit = now.live;
    const sum = await session.run();
    if (closed) return;
    cleanUp();
    if (!demo) {
      draft.drop();
      if (sum.asked) { me.silent = sum.topic ? 0 : (me.silent ?? 0) + 1; if (me.silent > 1) { me.ask = false; me.silent = 0; } }
      me.twin = twin.toJSON(); me.usual = usual.toJSON(); keep();
    }
    window.wefitSummary = sum;
    return summary(sum, { demo, pack, twin, past: sessions, active: me.active, id });
  }
}
