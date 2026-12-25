import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const web = new URL('../web/', import.meta.url), read = (f) => readFileSync(new URL(f, web), 'utf8');
const js = readdirSync(new URL('js/', web)).filter((f) => f.endsWith('.js'));

test('the first page names exactly the modules it needs, so a slow phone loads them all at once', () => {
  const need = new Set(), walk = (m) => { if (need.has(m)) return; need.add(m); for (const [, x] of read(`js/${m}`).matchAll(/^import [^\n]* from '\.\/([^']+)'/gm)) walk(x); };
  walk('app.js');
  assert.deepEqual([...read('index.html').matchAll(/modulepreload" href="js\/([^"]+)"/g)].map((x) => x[1]).sort(), [...need].sort());
  assert.ok(need.size <= 10, `${need.size} files before the first tap`);
});

test('the offline copy holds every module and every font', () => {
  const sw = read('sw.js');
  for (const f of js) assert.ok(sw.includes(`'${f.slice(0, -3)}'`), f);
  for (const f of readdirSync(new URL('fonts/', web)).filter((x) => x.endsWith('.woff2'))) { const [, s, w] = f.match(/anek-(\w+)-(\d+)/); assert.ok(sw.includes(`'${s}'`) && sw.includes(w), f); }
});

test('no page asks another company for anything', () => {
  for (const f of ['index.html', 'style.css', ...js.map((x) => `js/${x}`)]) assert.doesNotMatch(read(f), /(src|href|url|import|fetch)\s*[=(]\s*["'`(]?https?:\/\//, f);
});

test('all three languages have the same words', async () => {
  const { _all } = await import('../web/js/text.js');
  const keys = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`])).sort();
  for (const l of ['hi', 'ta']) assert.deepEqual(keys(_all[l]).filter((k) => !keys(_all.en).includes(k)), [], l), assert.deepEqual(keys(_all.en).filter((k) => !keys(_all[l]).includes(k)), [], l);
});
