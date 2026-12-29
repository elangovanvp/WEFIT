// Draws every dish once into web/img/dishes/, so phones load a small picture instead of building it in 3D.
// plate-studio.js is served to this tool only; it is not part of the app.
// Run the server first, then: node tools/render_dishes.mjs [http://localhost:8080] [apple,guava,thali]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { FOODS } from '../web/js/data/foods.js';

const base = process.argv[2] ?? 'http://localhost:8080';
const out = new URL('../web/img/dishes/', import.meta.url);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ bypassCSP: true, serviceWorkers: 'block' })).newPage();
const studio = readFileSync(new URL('./plate-studio.js', import.meta.url), 'utf8');
await page.route('**/js/three/plate-studio.js', (r) => r.fulfill({ contentType: 'text/javascript', body: studio }));
await page.goto(`${base}/manifest.webmanifest`);
await page.goto(`${base}/?ui=en#talk`);

const only = process.argv[3]?.split(','); // redraw a few, leaving the others as they are
const jobs = [['thali'], ['thali', 'light'], ...FOODS.flatMap((f) => [[f.id, 'portrait'], [f.id, 'bare']])].filter(([id]) => !only || only.includes(id));
let bytes = 0;
for (const [id, variant] of jobs) {
  const data = await page.evaluate(async ([id, variant]) => {
    const m = await import('./js/three/plate-studio.js');
    const url = await (id === 'thali' ? m.thaliImage(variant === 'light') : m.dishImage(id, variant, { urgent: true }));
    if (!url.startsWith('blob:')) throw new Error(`no 3D picture for ${id}`);
    const blob = await (await fetch(url)).blob();
    return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(blob); });
  }, [id, variant]);
  const file = Buffer.from(data, 'base64');
  bytes += file.length;
  writeFileSync(new URL(variant ? `${id}-${variant}.webp` : `${id}.webp`, out), file);
}
await browser.close();
console.log(`${jobs.length} pictures, ${Math.round(bytes / 1024)} KB`);
