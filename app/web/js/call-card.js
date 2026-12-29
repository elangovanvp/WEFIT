// The shout, as one card used by Today and Train: the call and the answer on the rope, with that screen's own buttons below.
import { words } from './words.js';
import { INK, Rope } from './rope.js';
import { play, still } from './fx.js';
import { esc } from './ui.js';

const SHOUT = { hi: ['दम लगा के…', 'हईशा!'], ta: ['ஏலேலோ…', 'ஐலசா!'] };
const w = words({
  en: { voice: 'Call and answer workout', how: 'WEFIT calls in {lang}. You rise and shout back.' },
  hi: { voice: 'बोलकर जवाब वाली कसरत', how: 'WEFIT {lang} में पुकारता है। आप उठकर जवाब देते हैं।' },
  ta: { voice: 'அழைத்து பதில் சொல்லும் பயிற்சி', how: 'WEFIT {lang} மொழியில் அழைக்கும். நீங்கள் எழுந்து பதில் சொல்லுங்கள்.' },
});

/** `top` sits above the chant and `low` below the rope. */
export const shoutCard = ({ lang, name, top = '', low = '', small = false, extra = '' }) => {
  const [call, answer] = SHOUT[lang] ?? SHOUT.hi;
  return `<section class="call${small ? ' small' : ''} ${extra}" aria-label="${w('voice')}">
    <canvas class="call-rope" aria-hidden="true"></canvas>${top}
    <button type="button" class="call-chant" lang="${esc(lang)}"><span>${call}</span> <b>${answer}</b></button>
    <p class="call-how">${esc(w('how', { lang: name }))}</p>
    <div class="call-low">${low}</div></section>`;
};

/** The rope behind the chant: a knot for each day trained this week, and a small pull on every beat. Returns the tidy-up. */
export function callRope(root, done = 0) {
  const box = root.querySelector('.call'), how = box.querySelector('.call-how'), chant = box.querySelector('.call-chant'), word = chant.querySelector('b');
  const rope = new Rope(box.querySelector('canvas'), { calm: still() });
  const place = () => { const h = box.clientHeight; if (h) rope.scene({ top: INK.call, low: INK.you, line: (how.offsetTop + how.offsetHeight + (box.classList.contains('small') ? 24 : 34)) / h, gap: 0.3, now: true }); };
  rope.untagged = true; rope.begin({ total: 7 }); place();
  for (let i = 0; i < Math.min(done, 6); i++) rope.tie('both');
  const sizes = new ResizeObserver(place); sizes.observe(box);
  let seen = true;
  const eyes = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); eyes.observe(box);
  const pull = () => {
    if (still() || !seen || document.hidden) return;
    rope.pluck(rope.W * 0.72, 190);
    play(word, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.18 }, { transform: 'scale(1)' }], { channel: 'beat', duration: 620, easing: 'ease-out' });
  };
  const beat = setInterval(pull, 2600), first = setTimeout(pull, 700);
  chant.onclick = () => { rope.pluck(rope.W * 0.4, 420); pull(); };
  return () => { clearInterval(beat); clearTimeout(first); sizes.disconnect(); eyes.disconnect(); rope.close(); };
}
