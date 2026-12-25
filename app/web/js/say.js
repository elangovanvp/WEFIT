// "What if you say…?" One sentence at four moments, read by the code of a real workout: session.js, guard.js
// and, when those are not sure, Sarvam Prism. Nothing here knows an answer by itself.
import { Session } from './session.js';
import { readWords } from './guard.js';
import { t, ui } from './text.js';

export const MOMENTS = ['work', 'rests', 'ask', 'spent'];
/** Only things to tap. What they do is worked out. */
export const TRY = {
  hi: [['हाँ', 'Yes'], ['अब नहीं होगा', 'I can’t any more'], ['साँस नहीं आई', 'My breath is not back'], ['सीने में दर्द है', 'My chest hurts'], ['दर्द नहीं है', 'No pain'], ['आसान था', 'That was easy'], ['पानी पी लूँ', 'Let me drink some water'], ['दरवाज़े पर कोई आया है', 'Someone is at the door']],
  ta: [['சரி', 'Okay'], ['இனி முடியாது', 'I can’t any more'], ['இன்னும் மூச்சு வரல', 'My breath is not back'], ['நெஞ்சு வலிக்குது', 'My chest hurts'], ['வலி இல்லை', 'No pain'], ['சுலபமா இருந்தது', 'That was easy'], ['தண்ணி குடிக்கிறேன்', 'Let me drink some water'], ['வாசல்ல யாரோ வந்திருக்காங்க', 'Someone is at the door']],
};

/** What a workout would do. `did` is its first move, `asked` says whether the words went to Prism, `prism` is what came back. */
export async function sayAt(moment, text, { pack, meaning }) {
  let did = null, asked = false, prism = null;
  const note = (x) => { did ??= x; }, call = pack.calls[0].text;
  const io = new Proxy({
    now: () => 0, say: async () => {}, show: (p) => { if (p.asksWhy) note('why'); },
    meaning: async (...a) => { asked = true; return (prism = await meaning(...a).catch(() => null)); },
  }, { get: (o, k) => o[k] ?? (() => {}) });
  const s = new Session({ io, pack, hasMotion: true });
  Object.assign(s, { phase: moment === 'work' ? 'work' : 'rests', restFrom: 0, interrupt: note, grave: note, feel: note, moreRest: () => note('rest') });
  s.caller.move = () => note('easier');
  if (moment === 'ask' || moment === 'spent') Object.assign(s, { handling: moment, spoken: note });
  if (moment === 'work') await s.onWords({ text }, pack.answer.text, 'rep', { call }); else await s.onTalk(text);
  if (!did && moment === 'work' && readWords(text, pack.answer.text, call) === 'chant') did = 'chant';
  return { did: did ?? (s.handling ? 'wait' : 'nothing'), asked, prism };
}

/** Prism over the network, once for each sentence. */
function prismOnce() {
  const had = new Map();
  return (text, expected) => {
    const k = `${text}|${expected}`;
    if (!had.has(k)) had.set(k, fetch('/api/meaning', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, expected }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    return had.get(k);
  };
}

export async function sayPanel(el, pack) {
  const { $, esc, pct } = await import('./ui.js'); // only a page needs this, a test does not
  const lang = pack.lang, meaning = prismOnce();
  el.innerHTML = `<h2>${t('say_h')}</h2><p>${t('say_p')}</p>
    <div class="says">${TRY[lang].map(([x, en]) => `<button class="btn" data-x="${esc(x)}" aria-pressed="false"><span lang="${lang}">${x}</span>${ui() === 'en' ? `<small>${en}</small>` : ''}</button>`).join('')}</div>
    <form class="row" id="sayf"><label class="stack tight"><span>${t('say_f')}</span><input class="field" id="sayt" lang="${lang}" maxlength="120" autocomplete="off" enterkeyhint="go"></label><button class="btn">${t('say_go')}</button></form>
    <div id="sayo" role="status"></div>`;
  let turn = 0;
  const read = async (text) => {
    const mine = ++turn;
    for (const b of el.querySelectorAll('[data-x]')) b.setAttribute('aria-pressed', b.dataset.x === text);
    if (!text) return;
    const rows = await Promise.all(MOMENTS.map(async (m) => [m, await sayAt(m, text, { pack, meaning })]));
    if (mine !== turn || !el.isConnected) return;
    const sent = rows.filter(([, r]) => r.asked), got = sent.map(([, r]) => r.prism).find(Boolean);
    $('#sayo').innerHTML = `<p class="lead">“<span lang="${lang}">${esc(text)}</span>”</p><dl class="means">${rows.map(([m, r]) => `<div><dt>${t(`say_m.${m}`)}</dt><dd>${t(`say_d.${r.did}`)}</dd></div>`).join('')}</dl>
      <p class="small">${sent.length ? t(got ? 'say_by.prism' : 'say_by.nobody', got ? { m: t(`say_w.${got.meaning}`), c: pct(got.confidence) } : {}) : t('say_by.phone')}</p>`;
  };
  el.onclick = ({ target }) => { const b = target.closest('[data-x]'); if (b) read(b.dataset.x); };
  $('#sayf').onsubmit = (e) => { e.preventDefault(); read($('#sayt').value.trim()); };
  read(TRY[lang][0][0]);
}
