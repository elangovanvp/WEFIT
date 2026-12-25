import test from 'node:test';
import assert from 'node:assert/strict';
import { Ear } from '../web/js/ear.js';

globalThis.location = { href: 'https://x/some/folder/?lang=hi#rope' };
const lines = [];
globalThis.WebSocket = class { constructor() { lines.push(this); this.readyState = 1; this.sent = []; } send(x) { this.sent.push(x); } close() { this.onclose?.(); } };
const say = (ws, m) => ws.onmessage({ data: JSON.stringify(m) });

test('it keeps knocking for the whole workout, but slowly', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); lines.length = 0;
  const ear = new Ear('hi');
  for (let s = 0; s < 480; s++) { const ws = lines.at(-1); if (!ws.done) { ws.done = true; ws.onclose(); } t.mock.timers.tick(1000); }
  assert.ok(lines.length >= 8 && lines.length <= 14, `${lines.length} tries in 8 minutes`);
  const ws = lines.at(-1); say(ws, { t: 'ready' });
  assert.equal(ear.status, 'ready'); // back again after a long outage
  ear.close(); const n = lines.length; t.mock.timers.tick(1e6);
  assert.equal(lines.length, n, 'and it stops when the workout is over');
});

test('when the day is used up it does not knock again and again', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); lines.length = 0;
  new Ear('ta');
  say(lines[0], { t: 'offline', why: 'daily limit reached: listen_seconds' }); lines[0].onclose();
  t.mock.timers.tick(480000);
  assert.equal(lines.length, 1);
});

test('an answer that is open when the line drops is given up at once, not after 15 seconds', async () => {
  lines.length = 0;
  const ear = new Ear('hi'); say(lines[0], { t: 'ready' });
  const words = ear.start(1); lines[0].onclose();
  assert.equal(await words, null);
  ear.close();
});
