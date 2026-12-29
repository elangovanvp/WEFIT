import { test } from 'node:test';
import assert from 'node:assert/strict';
import { achievements, activity, balance, consistency, minutesAt, moveEnd, muscleGroup, nights, records, recoveryNote, repSeries, sleepTimes, span, spread, thisWeek, weeklyReview, weeks, windDownAt } from '../web/js/insights.js';
import { calendarFile, choose, isDue, nextAt, settings } from '../web/js/reminders.js';

const night = (day, bed, wake, awakeMin = null, quality = null, extra = {}) => ({ type: 'sleep', day, data: { bed, wake, awakeMin, quality }, ...extra });
const voice = (id, day, move, reps, marks) => ({ id, day, move, reps, sets: 2, ended: 'done', marks: marks ?? [Array(reps).fill('both')] });
const logged = (day, exercise, sets, extra = {}) => ({ type: 'exercise', day, at: `${day}T10:00:00.000Z`, data: { exercise, sets, pain: false, ...extra } });
const TODAY = '2026-12-29'; // a Tuesday

test('23:00 to 06:30 with 30 minutes awake is 7h30 in bed and 7h asleep', () => {
  assert.deepEqual(sleepTimes({ bed: '23:00', wake: '06:30', awakeMin: 30 }), { inBed: 450, awake: 30, asleep: 420 });
});
test('awake time that was not noted stays unknown, and odd input is not a night', () => {
  assert.equal(sleepTimes({ bed: '23:00', wake: '06:30' }).asleep, null);
  assert.equal(sleepTimes({ bed: '23:00', wake: '06:30', awakeMin: 0 }).asleep, 450);
  assert.equal(sleepTimes({ bed: '23:00', wake: '23:00' }), null);
  assert.equal(sleepTimes({ bed: '25:00', wake: '06:00' }), null);
  assert.equal(sleepTimes({ bed: '23:00', wake: '00:00', awakeMin: 500 }).asleep, 0);
});
test('the dial: angles, wrapping and the limits of a night', () => {
  assert.equal(span('22:30', '06:30'), 480);
  assert.equal(minutesAt(0, -1), 0);
  assert.equal(minutesAt(1, 0), 360);
  assert.equal(minutesAt(-1, 0), 1080);
  assert.equal(minutesAt(-0.001, -1), 0);
  assert.deepEqual(moveEnd({ bed: '22:30', wake: '06:30' }, 'bed', 23 * 60), { bed: '23:00', wake: '06:30' });
  assert.deepEqual(moveEnd({ bed: '22:30', wake: '06:30' }, 'wake', 22 * 60 + 45), { bed: '22:30', wake: '23:30' });
  assert.deepEqual(moveEnd({ bed: '22:30', wake: '06:30' }, 'wake', 16 * 60), { bed: '22:30', wake: '14:30' }); // too long: held at 16 hours
  assert.deepEqual(moveEnd({ bed: '22:30', wake: '06:30' }, 'wake', 20 * 60), { bed: '22:30', wake: '23:30' }); // dragged past bedtime: held at 1 hour
  assert.equal(windDownAt('22:30'), '22:00');
  assert.equal(windDownAt('00:15', true), '23:15');
});
test('seven nights end today; missing ones are unknown, never zero; corrections win', () => {
  const list = nights([night('2026-12-28', '23:00', '06:00'), night('2026-12-28', '23:00', '07:00'), night('2026-12-27', '22:00', '06:00', null, null, { gone: true })], TODAY);
  assert.equal(list.length, 7);
  assert.equal(list[0].day, '2026-12-23');
  assert.equal(list[6].day, TODAY);
  assert.equal(list[5].inBed, 480);
  assert.equal(list[4].known, false);
  assert.equal(list[4].inBed, undefined);
});
test('consistency needs three nights and treats midnight as no border', () => {
  assert.equal(spread(['23:00', '23:00']), null);
  assert.deepEqual(spread(['23:45', '00:15', '00:00']), { usual: '00:00', spread: 10 });
  assert.equal(consistency(nights([night(TODAY, '23:00', '06:00')], TODAY)).need, 2);
});
test('the recovery note only uses what was logged', () => {
  const note = (...e) => recoveryNote(nights(e, TODAY)).code;
  assert.equal(note(night('2026-12-28', '02:00', '06:00', null, 1)), 'unlogged');
  assert.equal(note(night(TODAY, '02:00', '06:00')), 'short');
  assert.equal(note(night(TODAY, '23:00', '06:00', null, 2)), 'rough');
  assert.equal(note(night(TODAY, '23:00', '06:00', 90)), 'short');
  assert.equal(note(night(TODAY, '23:00', '06:00')), 'fine');
  assert.equal(note(night('2026-12-27', '20:00', '06:00'), night('2026-12-28', '02:00', '10:00'), night(TODAY, '23:00', '07:00')), 'uneven');
});

test('activity joins voice workouts and logged sets; demos and pain notes are not training', () => {
  const items = activity([voice(1, '2026-12-28', 'squat', 10), { ...voice(2, TODAY, 'squat', 9), demo: true }], [logged(TODAY, 'glute-bridge', [{ reps: 12 }, { reps: 10 }]), logged(TODAY, 'squat', [], { pain: true })]);
  assert.deepEqual(items.map((x) => [x.kind, x.reps, x.sets]), [['voice', 10, 1], ['sets', 22, 2]]);
});
test('the week runs from Monday and the thread begins at the first logged week', () => {
  const items = activity([voice(1, '2026-12-13', 'chair', 6), voice(2, '2026-12-28', 'squat', 10), voice(3, TODAY, 'squat', 8)]);
  assert.deepEqual(thisWeek(items, TODAY, 3), { from: '2026-12-28', days: 2, goal: 3, reps: 18, met: false });
  const rows = weeks(items, TODAY, 1);
  assert.deepEqual(rows.map((r) => [r.start, r.count, r.met]), [['2026-12-28', 2, true], ['2026-12-21', 0, false], ['2026-12-14', 0, false], ['2026-12-07', 1, true]]);
  assert.equal(rows[0].cells[1].today, true);
  assert.equal(rows[0].cells[2].future, true);
  assert.equal(weeks([], TODAY, 3).length, 1);
  assert.deepEqual(repSeries(items).map((p) => p.reps), [6, 10, 8]);
});
test('records keep the best and the first day it was reached', () => {
  const list = records(activity([voice(1, '2026-12-01', 'squat', 20), voice(2, '2026-12-03', 'squat', 20), voice(3, '2026-12-05', 'squat', 12)], [logged('2026-12-02', 'row', [{ reps: 12, kg: null }, { reps: 8, kg: 10 }]), logged('2026-12-04', 'plank', [{ secs: 30 }])]));
  const by = Object.fromEntries(list.map((r) => [r.key, r]));
  assert.deepEqual([by['voice:squat'].value, by['voice:squat'].day], [20, '2026-12-01']);
  assert.deepEqual([by.row.unit, by.row.value, by.row.reps], ['kg', 10, 8]);
  assert.deepEqual([by.plank.unit, by.plank.value], ['secs', 30]);
});
test('muscle balance counts main muscles, and core only where it leads', () => {
  const lib = { squat: ['quads', 'glutes', 'core'], 'front-plank': ['core', 'shoulders'] };
  const items = activity([voice(1, TODAY, 'squat', 10, [Array(5).fill('both'), Array(5).fill('both')])], [logged(TODAY, 'front-plank', [{ secs: 20 }]), logged(TODAY, 'mystery', [{ reps: 5 }]), logged('2026-10-01', 'squat', [{ reps: 5 }])]);
  assert.deepEqual(balance(items, (id) => lib[id] ?? null, '2026-12-01'), { legs: 2, push: 1, pull: 0, core: 1, other: 1 });
  assert.equal(balance(items, () => null, '2026-12-01').legs, 2); // without the library the voice moves still map
  assert.deepEqual(['lats', 'hips', 'abductors', 'abs', 'lower back'].map(muscleGroup), ['pull', 'legs', 'legs', 'core', 'pull']);
});
test('achievements unlock only from real events, with the day it happened', () => {
  assert.ok(achievements([], [], 3).every((a) => !a.done));
  const items = activity([voice(1, '2026-12-14', 'squat', 60), voice(2, '2026-12-22', 'squat', 70), voice(3, '2026-12-28', 'squat', 4, [['voice-only', 'voice-only', 'voice-only', 'voice-only']])]);
  const got = Object.fromEntries(achievements(items, [night(TODAY, '23:00', '06:00')], 3).map((a) => [a.id, a]));
  assert.deepEqual([got.knot.day, got.reps100.day, got.beat.day, got.beat.was, got.weeks3.day], ['2026-12-14', '2026-12-22', '2026-12-22', 60, '2026-12-28']);
  assert.equal(got.together.day, '2026-12-14');
  assert.equal(got.night1.day, TODAY);
  assert.deepEqual([got.week.done, got.night7.done, got.reps500.done, got.written.done], [false, false, false, false]);
});
test('the weekly review says what it does not know', () => {
  const empty = weeklyReview({ items: [], entries: [], today: TODAY, goal: 3 });
  assert.deepEqual([empty.win.code, empty.unknown.code, empty.unknown.n, empty.change.code], ['none', 'sleep', 7, 'start']);
  const legs = weeklyReview({ items: activity([voice(1, TODAY, 'squat', 10)]), entries: [], today: TODAY, goal: 1 });
  assert.deepEqual([legs.win.code, legs.change.code], ['met', 'upper']);
  const hurt = weeklyReview({ items: [], entries: [logged(TODAY, 'squat', [], { pain: true })], today: TODAY, goal: 3 });
  assert.equal(hurt.change.code, 'hurt');
});

test('foreground alerts: next time, and due only when it has just passed', () => {
  const at = (h, m, d = 29) => new Date(2026, 11, d, h, m);
  assert.deepEqual(nextAt('22:00', at(21, 0)), at(22, 0));
  assert.deepEqual(nextAt('22:00', at(22, 0)), at(22, 0, 30));
  assert.equal(isDue('22:00', at(21, 59), at(22, 0)), true);
  assert.equal(isDue('22:00', at(22, 0), at(22, 1)), false);
  assert.equal(isDue('22:00', at(21, 0), at(23, 0)), false); // the page slept through it: say nothing late
});
test('nothing is on until the person turns it on', () => {
  const store = new Map(), storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.deepEqual(settings(storage), { winddown: false, bed: false, sound: false });
  choose({ bed: true }, storage);
  assert.equal(settings(storage).bed, true);
});
test('the calendar file is local time, daily, escaped and folded by bytes', () => {
  const file = calendarFile([{ id: 'bed', at: '22:30', title: 'Bed, soon; now' }, { id: 'winddown', at: '22:00', title: 'सोने की तैयारी '.repeat(8) }], new Date(2026, 11, 29, 23, 0));
  assert.match(file, /DTSTART:20261230T223000\r\n/);
  assert.match(file, /RRULE:FREQ=DAILY/);
  assert.match(file, /SUMMARY:Bed\\, soon\\; now/);
  assert.doesNotMatch(file, /DTSTART[^\r]*Z/);
  for (const line of file.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.ok(file.replace(/\r\n /g, '').includes('सोने की तैयारी सोने'));
});
