// Draws every exercise once from the same 3D figure the demo uses, into web/img/moves/:
//   <id>.webp         the far end of the move, cropped tight: lists and thumbnails
//   <id>-poster.webp  the first frame of the demo, cropped to the whole movement: what the stage shows while 3D loads
// Run the server first, then: node tools/render_moves.mjs [http://localhost:8080]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { EXERCISES } from '../web/js/data/exercises.js';

const base = process.argv[2] ?? 'http://localhost:8080';
const out = new URL('../web/img/moves/', import.meta.url);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ bypassCSP: true, serviceWorkers: 'block' })).newPage();
await page.route('**/__moves.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><meta charset="utf-8"><body style="margin:0"><canvas style="width:720px;height:600px"></canvas>' }));
await page.goto(`${base}/__moves.html`);
await page.evaluate(async () => {
  const [{ createDemo }, { MOVES, viewOf }] = await Promise.all([import('./js/three/demo.js'), import('./js/three/demo-moves.js')]);
  const canvas = document.querySelector('canvas'), demo = await createDemo(canvas, { reduced: true, bare: true });
  if (!demo) throw new Error('no 3D here');
  /** The part of the canvas that has something on it, in pixels. */
  const solid = (c) => {
    const { data, width, height } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    let x0 = width, y0 = height, x1 = 0, y1 = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 90) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    return [x0, y0, x1 - x0, y1 - y0];
  };
  const copy = () => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); return c; };
  const cut = (from, [x, y, w, h], width, height) => {
    const c = document.createElement('canvas'), k = Math.min(1, width / w, height / h);
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, x, y, w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/webp', 0.82).split(',')[1];
  };
  window.still = (id, kind) => {
    demo.show(id);
    if (kind === 'thumb') demo.view(MOVES[id].thumb ?? viewOf(id, 'three-quarter')); else demo.view('three-quarter');
    demo.seek(kind === 'thumb' ? demo.stills[2] : 0);
    const shot = copy();
    if (kind === 'poster') { const b = demo.bounds; return cut(shot, [b.x0 * shot.width, b.y0 * shot.height, (b.x1 - b.x0) * shot.width, (b.y1 - b.y0) * shot.height], 560, 520); }
    const [x, y, w, h] = solid(shot), pad = Math.round(Math.max(w, h) * 0.03);
    return cut(shot, [x - pad, y - pad, w + 2 * pad, h + 2 * pad], 300, 228);
  };
});

let bytes = 0, files = 0;
for (const { id } of EXERCISES) for (const [kind, name] of [['thumb', `${id}.webp`], ['poster', `${id}-poster.webp`]]) {
  const file = Buffer.from(await page.evaluate(([id, kind]) => window.still(id, kind), [id, kind]), 'base64');
  writeFileSync(new URL(name, out), file);
  bytes += file.length; files++;
}
await browser.close();
console.log(`${files} pictures, ${Math.round(bytes / 1024)} KB`);
