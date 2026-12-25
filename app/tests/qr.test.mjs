import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { qr, qrSvg } from '../web/js/qr.js';

test('the QR code is the one a real reader (OpenCV) opened on 25 December', () => {
  const m = qr('https://wefit.onrender.com/?lang=hi');
  assert.equal(m.length, 29);
  assert.ok(m.every((row) => row.length === 29 && row.every((x) => typeof x === 'boolean')));
  assert.equal(createHash('sha1').update(m.map((r) => r.map(Number).join('')).join('\n')).digest('hex').slice(0, 12), 'd4341e6a883f');
});
test('an address that is too long gives no code instead of a wrong one', () => {
  assert.equal(qr('x'.repeat(107)), null);
  assert.equal(qrSvg('x'.repeat(107)), '');
  assert.equal(qr('x'.repeat(106)).length, 37);
});
