import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestCue, CUES, ics, settle, standing, timeOf } from '../web/js/plan.js';

test('only a planned day that has come tells us anything about the plan', () => {
  const plan = (day) => ({ day, cue: 'tea', mine: true }), me = { plan: plan('2026-12-27'), kept: {} };
  settle(me, '2026-12-26'); // two days running, before the plan: no verdict, and the plan is used up
  assert.deepEqual([me.kept, me.plan], [{}, null]);
  me.plan = plan('2026-12-27'); settle(me, '2026-12-27');
  me.plan = plan('2026-12-29'); settle(me, '2026-12-31');
  assert.deepEqual(me.kept, { tea: [1, 2] });
  settle(me, '2027-01-02'); // no plan, nothing to say
  me.plan = { day: '2027-01-03', cue: 'tea' }; settle(me, '2027-01-03'); // we offered it, and nobody tapped: that is not your choice
  assert.deepEqual(me.kept, { tea: [1, 2] });
});

test('the moment that brought you back most often is offered first, and one lucky day is not enough', () => {
  assert.equal(bestCue({}, null), 'tea');
  assert.equal(bestCue({}, 'work'), 'work');
  assert.equal(bestCue({ work: [1, 1] }, 'bath'), 'bath');
  assert.equal(bestCue({ work: [3, 4], tea: [1, 4] }, 'tea'), 'work');
  assert.equal(bestCue({ work: [0, 3] }, 'work'), 'work'); // nothing better is known
  assert.equal(bestCue({ '<b>': [9, 9] }, 'x'), 'tea');
});

test('the start page says the plan without blame, and forgets it after a week', () => {
  const plan = { day: '2026-12-27', cue: 'tea' };
  assert.deepEqual(['2026-12-25', '2026-12-27', '2026-12-28', '2027-01-03', '2027-01-04'].map((d) => standing(plan, d)), ['soon', 'today', 'late', 'late', null]);
  assert.equal(standing(null), null);
  assert.equal(standing({ day: '"><b>', cue: 'tea' }), null);
});

test('the calendar entry is a whole file with an alarm at that moment', () => {
  const at = timeOf({ day: '2026-12-27', cue: 'tea' }), now = timeOf({ day: '2026-12-27', cue: 'now' }, new Date(2026, 11, 25, 21, 5));
  assert.deepEqual([at.getDate(), at.getHours(), at.getMinutes(), now.getHours(), now.getMinutes()], [27, 7, 30, 21, 5]);
  const file = ics({ at, minutes: 4, title: 'WEFIT: tea, then; go', link: 'https://x.test' });
  assert.match(file, /^BEGIN:VCALENDAR\r\n[\s\S]*BEGIN:VALARM[\s\S]*END:VCALENDAR$/);
  assert.match(file, /SUMMARY:WEFIT: tea\\, then\\; go\r\n/);
  assert.ok(Object.keys(CUES).length === 5);
});
