// Reminders, said honestly. A web page can only ring while it is open: these are foreground alerts, not
// alarms. For anything that must ring, there is a calendar file and the phone's own Clock.
import { windDownAt } from './insights.js';
import { words } from './words.js';

const KEY = 'wefit.reminders.v1', LATE = 10 * 60000;
export const OFF = { winddown: false, bed: false, sound: false };

export function settings(storage = globalThis.localStorage) {
  try { return { ...OFF, ...JSON.parse(storage?.getItem(KEY) || '{}') }; } catch { return { ...OFF }; }
}
export const anyOn = (s = settings()) => s.winddown || s.bed;
export function choose(patch, storage = globalThis.localStorage) {
  const next = { ...settings(storage), ...patch };
  try { storage?.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: until the page closes */ }
  return next;
}

const at = (day, hm) => { const [h, m] = hm.split(':').map(Number); return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m); };
/** The next time the local clock shows `hm`, strictly after `from`. */
export function nextAt(hm, from = new Date()) {
  const today = at(from, hm);
  if (today > from) return today;
  return at(new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1), hm);
}
/** Did `hm` come by between two looks at the clock, recently enough to still be worth saying? */
export function isDue(hm, since, now = new Date()) {
  const when = nextAt(hm, since);
  return when <= now && now - when < LATE;
}

// ---------- calendar file ----------
const two = (n) => String(n).padStart(2, '0');
const local = (d) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const text = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
/** Calendar lines may hold 75 bytes. Hindi and Tamil take three each, so fold by bytes, never inside a letter. */
function fold(line) {
  const size = new TextEncoder();
  let out = '', used = 0;
  for (const ch of line) {
    const n = size.encode(ch).length;
    if (used + n > 74) { out += '\r\n '; used = 1; }
    out += ch; used += n;
  }
  return out;
}
/** `events`: [{id, at:'HH:MM', title, note}]. Times are "floating": the same clock time wherever the phone is. */
export function calendarFile(events, now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WEFIT//Sleep//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:wefit-${e.id}@wefit.local`, `DTSTAMP:${stamp(now)}`, `DTSTART:${local(nextAt(e.at, now))}`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', `SUMMARY:${text(e.title)}`);
    if (e.note) lines.push(`DESCRIPTION:${text(e.note)}`);
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

// ---------- ringing while open ----------
const w = words({
  en: { winddown: 'Wind-down time. Lights low, screens soon away.', bed: 'This is the bedtime you chose.' },
  hi: { winddown: 'सोने की तैयारी का समय। रोशनी धीमी करें, फ़ोन जल्द रख दें।', bed: 'यह आपका चुना हुआ सोने का समय है।' },
  ta: { winddown: 'ஓய்வுக்குத் தயாராகும் நேரம். விளக்கைக் குறைத்து, போனை விரைவில் வைத்துவிடுங்கள்.', bed: 'இது நீங்கள் தேர்ந்த தூங்கும் நேரம்.' },
});

let audio = null;
/** Two soft notes. Resolves false when the browser would not let it sound. Call it from a tap the first time. */
export async function chime() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio) return false;
  try {
    audio ??= new Audio();
    await Promise.race([audio.resume(), new Promise((ok) => setTimeout(ok, 400))]);
    if (audio.state !== 'running') return false;
    for (const [i, hz] of [528, 396].entries()) {
      const t = audio.currentTime + i * 0.55, o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 1.15);
    }
    return true;
  } catch { return false; }
}

let timer = 0, looked = 0, watching = false;
async function look() {
  const { book } = await import('./daybook.js'), s = settings(), now = new Date(), since = new Date(looked || now);
  looked = now.getTime();
  const times = { winddown: windDownAt(book.profile.bed, book.today.constraints.sleptBadly), bed: book.profile.bed };
  for (const id of ['winddown', 'bed']) {
    if (!s[id] || !isDue(times[id], since, now)) continue;
    const { toast } = await import('./shell.js');
    toast(w(id), { ms: 60000 });
    if (s.sound) chime();
  }
}
/** Starts (or stops) watching the clock, as the settings say. Safe to call often, and at app start. */
export function resume() {
  if (!anyOn()) { clearInterval(timer); timer = 0; looked = 0; return false; }
  if (!timer) { looked = Date.now(); timer = setInterval(look, 15000); }
  if (!watching && globalThis.document) {
    watching = true;
    document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) look(); });
  }
  return true;
}
