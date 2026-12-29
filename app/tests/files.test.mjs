import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const web = new URL('../web/', import.meta.url), read = (f) => readFileSync(new URL(f, web), 'utf8');
const under = (dir, end) => readdirSync(new URL(dir, web), { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith(end));
const js = under('js/', '.js'), css = ['style.css', 'ui.css', ...under('css/', '.css').map((f) => `css/${f}`)];

test('the first page names exactly the modules it needs, so a slow phone loads them all at once', () => {
  const need = new Set(), walk = (m) => { if (need.has(m)) return; need.add(m); for (const [, x] of read(`js/${m}`).matchAll(/^import [^\n]* from '\.\/([^']+)'/gm)) walk(x); };
  walk('app.js');
  assert.deepEqual([...read('index.html').matchAll(/modulepreload" href="js\/([^"]+)"/g)].map((x) => x[1]).sort(), [...need].sort());
  assert.ok(need.size <= 14, `${need.size} files before the first tap`); // 10 before the tab bar, the daybook and the motion system joined the start
});

test('the offline copy holds every module and every font', () => {
  const sw = read('sw.js');
  for (const f of js) assert.ok(sw.includes(`'${f.slice(0, -3)}'`), f);
  for (const f of [...css, ...under('vendor/', '.js').map((x) => `vendor/${x}`)]) assert.ok(sw.includes(`'${f}'`), f);
  for (const f of readdirSync(new URL('fonts/', web)).filter((x) => x.endsWith('.woff2'))) { const [, s, w] = f.match(/anek-(\w+)-(\d+)/); assert.ok(sw.includes(`'${s}'`) && sw.includes(w), f); }
});

test('each voice URL in the bundled language packs resolves to a non-empty recording', () => {
  for (const lang of ['hi', 'ta']) {
    const urls = new Set(read(`pack/${lang}.json`).match(/[^"]+\.mp3/g));
    assert.ok(urls.size > 0);
    for (const url of urls) {
      assert.match(url, /^\.\.\/clips\/[0-9a-f]{16}\.mp3$/);
      assert.ok(readFileSync(new URL(url, web)).length, url);
    }
  }
});

test('Data Saver downloads only the two essential demo voices per language', async () => {
  const location = new URL('https://example.org/project/app/web/sw.js');
  const added = [], audio = { match: async () => null, add: async (path) => added.push(path) };
  const self = { location, navigator: { connection: { saveData: true } }, addEventListener() {} };
  const save = runInNewContext(read('sw.js') + '\nkeepDemo', { self, URL, caches: { open: async () => audio } });
  const packs = { match: async (path) => ({ json: async () => JSON.parse(read(path)) }) };
  const expected = [];
  for (const lang of ['hi', 'ta']) {
    const p = JSON.parse(read(`pack/${lang}.json`));
    for (const l of [p.answer, p.refrain]) expected.push(new URL(l.clips.normal, location).pathname);
    await save(packs, lang);
  }
  assert.deepEqual(added.sort(), expected.sort());
});

test('no page asks another company for anything', () => {
  for (const f of ['index.html', ...css, ...js.map((x) => `js/${x}`)]) assert.doesNotMatch(read(f), /(src|href|url|import|fetch)\s*[=(]\s*["'`(]?https?:\/\//, f);
});

test('all three languages have the same words', async () => {
  const { _all } = await import('../web/js/text.js');
  const keys = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${at}${k}.`) : [`${at}${k}`])).sort();
  for (const l of ['hi', 'ta']) assert.deepEqual(keys(_all[l]).filter((k) => !keys(_all.en).includes(k)), [], l), assert.deepEqual(keys(_all.en).filter((k) => !keys(_all[l]).includes(k)), [], l);
});
