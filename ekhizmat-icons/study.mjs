/* Builds one study: every idea for a list of icons, side by side with the pack it has to join.

     node ekhizmat-icons/study.mjs <study>            e.g. 2026-12-service-categories
     node ekhizmat-icons/study.mjs <study> --png DIR  also save review sheets as PNG

   Reads  studies/<study>.mjs
   Writes studies/<study>/svg/<slug>-<variant>.svg    standalone files for Figma (literal colours, no classes)
          studies/<study>/index.html                  the comparison page
   and measures every drawing against ICON-GUIDE.md. It exits with 1 when a rule is broken.
   It never touches the app's sprite. */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS3, PALETTE3 } from './icons3.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const pngAt = args.indexOf('--png');
const pngDir = pngAt >= 0 ? resolve(args[pngAt + 1] ?? '.') : null;
const name = args.find((a, i) => !a.startsWith('--') && i !== pngAt + 1 || (pngAt < 0 && i === 0));
if (!name) throw new Error('Which study? node ekhizmat-icons/study.mjs <study>');
const { STUDY, NEW_HUES = { light: {}, dark: {} } } = await import(`./studies/${name}.mjs`);
const out = join(here, 'studies', name);
const pal = { light: { ...PALETTE3.light, ...NEW_HUES.light }, dark: { ...PALETTE3.dark, ...NEW_HUES.dark } };
const PAPER = { light: '#ffffff', dark: '#1a1a1b' }; // = --icon-paper in tokens/color.css

const paint = (svg, [b, k], w) => svg
  .replaceAll('class="b"', `fill="${b}" fill-rule="evenodd"`)
  .replaceAll('class="k"', `fill="${k}" fill-rule="evenodd"`)
  .replaceAll('class="w"', `fill="${w}" fill-rule="evenodd"`);
const wrap = (inner, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none"${extra}>${inner}</svg>`;

const drawings = Object.entries(STUDY.icons).flatMap(([slug, icon]) =>
  Object.entries(icon.variants).map(([v, d]) => ({ id: `${slug}-${v}`, slug, v, hue: icon.hue, ...d })));
for (const d of drawings) if (!pal.light[d.hue] || !pal.dark[d.hue]) throw new Error(`${d.id}: no colour pair called ${d.hue}`);

await rm(join(out, 'svg'), { recursive: true, force: true });
await mkdir(join(out, 'svg'), { recursive: true });
for (const d of drawings) await writeFile(join(out, 'svg', d.id + '.svg'), wrap(paint(d.svg, pal.light[d.hue], '#fff')) + '\n');

/* ---------- the comparison page ---------- */
const vars = mode => Object.entries(pal[mode]).map(([h, [b, k]]) => `--${h}:${b};--${h}-2:${k}`).join(';');
const glyph = (svg, hue, cls = '') => `<svg class="g ${cls}" viewBox="0 0 24 24" aria-hidden="true" style="--b:var(--${hue});--k:var(--${hue}-2)">${svg}</svg>`;
const HOME = ['cat-passport', 'cat-family', 'cat-edu', 'cat-health', 'cat-tax', 'cat-justice', 'cat-cert', 'cat-transport', 'cat-land', 'cat-culture', 'cat-gov', 'cat-other'];
const first = icon => icon.pick ?? Object.keys(icon.variants)[0];
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

const page = `<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(STUDY.title)}</title>
<style>
:root{--bg:#f4f4f2;--panel:#fff;--ink:#17181a;--ink-2:#5d6167;--line:#e4e4e0;--sel:#2f6fd0;--paper:${PAPER.light};${vars('light')}}
[data-theme=dark]{--bg:#0c0c0d;--panel:#1a1a1b;--ink:#f0f0ee;--ink-2:#a8abaf;--line:#2c2c2e;--sel:#74b4ff;--paper:${PAPER.dark};${vars('dark')}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.45 NavKhat,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:1120px;margin:0 auto;padding:48px 24px 96px}
header{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap}
h1{margin:0;font-size:32px;line-height:1.15;font-weight:600;letter-spacing:-.01em}
h2{margin:64px 0 16px;font-size:22px;line-height:1.2;font-weight:600}
button{font:inherit;color:inherit}
.theme{min-height:40px;padding:0 16px;border:1px solid var(--line);border-radius:12px;background:var(--panel);font-size:14px;cursor:pointer}
:focus-visible{outline:2px solid var(--sel);outline-offset:2px}
.g{display:block;width:24px;height:24px}
.g .b{fill:var(--b);fill-rule:evenodd}.g .k{fill:var(--k);fill-rule:evenodd}.g .w{fill:var(--paper);fill-rule:evenodd}
.row{display:grid;grid-template-columns:minmax(200px,1fr) repeat(3,minmax(0,220px));gap:16px;align-items:stretch;padding:16px 0;border-top:1px solid var(--line)}
.row h3{margin:0;font-size:17px;line-height:1.3;font-weight:600}
.row p{margin:4px 0 0;font-size:14px;color:var(--ink-2);text-wrap:pretty}
.idea:nth-of-type(3n+1){grid-column:2}
.idea{display:grid;grid-template-rows:auto 1fr;gap:16px;padding:20px 16px 16px;border:1px solid transparent;border-radius:20px;background:var(--panel);text-align:left;cursor:pointer}
.idea[aria-pressed=true]{border-color:var(--sel);box-shadow:inset 0 0 0 1px var(--sel)}
.art{display:flex;align-items:flex-end;justify-content:space-between}
.art .xl{width:88px;height:88px}.art .m{width:40px;height:40px}.art .s{width:28px;height:28px}
.idea span{font-size:13px;line-height:1.35;color:var(--ink-2);text-wrap:pretty}.idea b{display:block;color:var(--ink);font-weight:600}
.cats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.cat{display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;border-radius:14px;background:var(--panel);font-size:14px;line-height:1.25}
.cat .g{flex:none;width:28px;height:28px}
.note{margin:-8px 0 16px;color:var(--ink-2);font-size:14px}
@media(max-width:820px){.row{grid-template-columns:repeat(3,minmax(0,1fr))}.row>div{grid-column:1/-1}.idea:nth-of-type(n){grid-column:auto}.cats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){main{padding-inline:16px}.row{gap:8px}.idea{padding:12px}.art .xl{width:64px;height:64px}.art .m,.art .s{display:none}}
</style>
</head>
<body>
<main>
<header><h1>${esc(STUDY.title)}</h1><button class="theme" type="button" id="theme">Dark</button></header>
<h2>Ideas</h2>
<p class="note">Choose one per row. The catalogue below updates.</p>
${Object.entries(STUDY.icons).map(([slug, icon]) => `<section class="row" data-slug="${slug}"><div><h3>${esc(icon.ru)}</h3><p>${esc(icon.why)}</p></div>
${Object.entries(icon.variants).map(([v, d]) => `<button class="idea" type="button" data-v="${v}" aria-pressed="${v === first(icon)}"><div class="art">${glyph(d.svg, d.hue ?? icon.hue, 'xl')}${glyph(d.svg, d.hue ?? icon.hue, 'm')}${glyph(d.svg, d.hue ?? icon.hue, 's')}</div><span><b>${v.toUpperCase()}</b> ${esc(d.draws)}</span></button>`).join('')}</section>`).join('\n')}
<h2>In the catalogue</h2>
<p class="note">The twelve icons already in the hero, then your choices, at the size the portal uses.</p>
<div class="cats">${HOME.map(n => `<div class="cat">${glyph(ICONS3[n].svg, ICONS3[n].hue)}<span>${ICONS3[n].ru}</span></div>`).join('')}
${Object.entries(STUDY.icons).map(([slug, icon]) => `<div class="cat" id="c-${slug}">${glyph(icon.variants[first(icon)].svg, icon.variants[first(icon)].hue ?? icon.hue)}<span>${esc(icon.ru)}</span></div>`).join('')}</div>
</main>
<script>
document.getElementById('theme').onclick = e => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'; e.target.textContent = dark ? 'Light' : 'Dark';
};
document.addEventListener('click', e => {
  const b = e.target.closest('.idea'); if (!b) return;
  const row = b.closest('.row');
  row.querySelectorAll('.idea').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  const from = b.querySelector('.g'), to = document.querySelector('#c-' + row.dataset.slug + ' .g');
  to.innerHTML = from.innerHTML; to.style.cssText = from.style.cssText;
});
</script>
</body>
</html>
`;
await writeFile(join(out, 'index.html'), page);

/* ---------- measure ---------- */
const { chromium } = await import('@playwright/test');
const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const tab = await browser.newPage({ viewport: { width: 1200, height: 900 } });
// Paint with fixed colours at 20 px per unit and count pixels: overlaps are resolved the way the eye sees them.
await tab.setContent('<canvas id="c" width="480" height="480"></canvas>');
const measured = [];
const pack = args.includes('--pack') ? Object.entries(ICONS3).map(([n, i]) => ({ id: 'pack3 ' + n, svg: i.svg })) : [];
for (const d of [...drawings, ...pack]) {
  const flat = wrap(paint(d.svg, ['#ff0000', '#00ff00'], '#0000ff')).replace('width="24" height="24"', 'width="480" height="480"');
  const m = await tab.evaluate(async src => {
    const img = new Image(); img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(src); await img.decode();
    const c = document.getElementById('c').getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, 480, 480); c.drawImage(img, 0, 0);
    const px = c.getImageData(0, 0, 480, 480).data;
    // White reachable from outside is a gap around the icon, not part of it
    const open = i => px[i * 4 + 3] < 128 || (px[i * 4 + 2] > 127 && px[i * 4] < 128 && px[i * 4 + 1] < 128), out = new Uint8Array(230400), todo = [];
    for (let k = 0; k < 480; k++) todo.push(k, 229920 + k, k * 480, k * 480 + 479);
    while (todo.length) { const i = todo.pop(); if (out[i] || !open(i)) continue; out[i] = 1; const x = i % 480;
      if (x) todo.push(i - 1); if (x < 479) todo.push(i + 1); if (i >= 480) todo.push(i - 480); if (i < 229920) todo.push(i + 480); }
    let x0 = 480, y0 = 480, x1 = 0, y1 = 0; const n = [0, 0, 0];
    for (let i = 0; i < px.length; i += 4) { if (out[i / 4] || px[i + 3] < 128) continue; const x = i / 4 % 480, y = Math.floor(i / 4 / 480);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1);
      n[px[i] > 127 ? 0 : px[i + 1] > 127 ? 1 : 2]++; }
    return { x: x0 / 20, y: y0 / 20, r: x1 / 20, b: y1 / 20, n };
  }, flat);
  const all = m.n[0] + m.n[1] + m.n[2], pct = m.n.map(v => Math.round(v / all * 100));
  const w = m.r - m.x, h = m.b - m.y, paths = (d.svg.match(/<path/g) ?? []).length, bad = [];
  // The limits are the measured range of the 20 icons in pack 3 (run with --pack to see them), opened a little for
  // slim objects (a wheat ear), a bulb's thin cap and the white ring of a © seal. They catch slips, not ugliness.
  if (/stroke|url\(|<(?!path|g|\/)/.test(d.svg)) bad.push('only filled <path> in <g>');
  if (m.x < 1.45 || m.y < 1.45 || m.r > 22.55 || m.b > 22.55) bad.push('outside the 1.5 margin');
  if (Math.max(w, h) < 18.5) bad.push('too small');
  if (w < 16 && h < 19.5) bad.push('too narrow'); // a tall object may be slim, never small
  if (Math.abs((m.x + m.r) / 2 - 12) > .85 || Math.abs((m.y + m.b) / 2 - 12) > .85) bad.push('off centre');
  if (all / 230400 < .19) bad.push('too light');
  if (all / 230400 > .58) bad.push('too heavy');
  if (pct[0] < 33) bad.push('dark tone must lead');
  if (pct[1] < 9 && !d.oneTone && d.id !== 'pack3 cat-health') bad.push('needs the light tone');
  if (pct[2] > (d.oneTone ? 30 : 26)) bad.push('too much white');
  measured.push({ icon: d.id, x: m.x, y: m.y, w: +w.toFixed(2), h: +h.toFixed(2), ink: Math.round(all / 2304) + '%', 'b/k/w': pct.join('/'), paths, check: bad.join(', ') || 'ok' });
}
console.table(measured);

if (pngDir) {
  await mkdir(pngDir, { recursive: true });
  for (const theme of ['light', 'dark']) {
    await tab.setViewportSize({ width: 1200, height: 900 });
    await tab.setContent(page.replace('data-theme="light"', `data-theme="${theme}"`));
    await tab.screenshot({ path: join(pngDir, `${name}-${theme}.png`), fullPage: true });
  }
  // the close look: every drawing at 200 px, then the catalogue at the size people see it, magnified
  const cell = d => `<figure>${wrap(paint(d.svg, pal.light[d.hue], '#fff'))}<figcaption>${d.id}</figcaption></figure>`;
  for (let i = 0; i * 12 < drawings.length; i++) {
    const sheet = await browser.newPage({ viewport: { width: 1200, height: 430 } });
    await sheet.setContent(`<style>body{margin:12px;display:grid;grid-template-columns:repeat(6,1fr);gap:12px;font:11px system-ui}figure{margin:0;min-width:0}figcaption{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;direction:rtl;text-align:left}svg{width:180px;height:180px}</style>` + drawings.slice(i * 12, i * 12 + 12).map(cell).join(''));
    await sheet.screenshot({ path: join(pngDir, `${name}-close-${i + 1}.png`) });
    await sheet.close();
  }
  for (const theme of ['light', 'dark']) {
    const real = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
    await real.setContent(page.replace('data-theme="light"', `data-theme="${theme}"`));
    await real.locator('.cats').screenshot({ path: join(pngDir, `${name}-catalogue-${theme}.png`) });
    await real.close();
  }
}
await browser.close();
const broken = measured.filter(m => m.check !== 'ok');
console.log(`${drawings.length} drawings, ${broken.length} with notes`);
if (broken.length) process.exitCode = 1;
