// Renders the live palace frame by frame.  node film.mjs OUTDIR W H SAMPLES script.js [frames]
import { chromium } from '/Users/osimij/Desktop/eKhizmat-overview/node_modules/playwright/index.mjs';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const [,, out, W, H, S, script, only] = process.argv; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--headless=new', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 700 } }); p.on('console', m => m.type() === 'error' && console.log('page:', m.text())); p.on('pageerror', e => console.log('page error', e.message));
await p.goto('http://localhost:5192/stage.html?preset=N&solo'); await p.evaluate(() => window.stage.ready);
console.log(await p.evaluate(() => { const g = stage.lab().renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
await p.addScriptTag({ content: readFileSync(script, 'utf8') });
const n = await p.evaluate(() => window.filmCount); const pick = only ? only.split(',').map(Number) : Array.from({ length: n }, (_, i) => i); const t0 = Date.now();
for (const i of pick) {
  const u = await p.evaluate(async ([i, W, H, S]) => (await window.filmFrame(i, W, H, S)).toDataURL('image/png').split(',')[1], [i, +W, +H, +S]);
  writeFileSync(`${out}/${String(i + 1).padStart(4, '0')}.png`, Buffer.from(u, 'base64'));
}
console.log(pick.length, 'frames', ((Date.now() - t0) / 1000).toFixed(1), 's'); await b.close();
