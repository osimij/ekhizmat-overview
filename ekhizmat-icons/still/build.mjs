/* node ekhizmat-icons/still/build.mjs → light/*.svg, dark/*.svg and index.html */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Still, palette } from './kit.mjs';
import { SCENES } from './scenes.mjs';
import { FAMILIES } from './events.mjs';

for (const theme of ['light', 'dark']){
  const out = new URL(`./${theme}/`, import.meta.url); mkdirSync(out, { recursive: true });
  for (const [id, { hue, k, draw }] of Object.entries(SCENES)){ const s = new Still(id); draw(s, palette(hue, k, theme)); writeFileSync(new URL(`${id}.svg`, out), s.svg()); }
}
const all = FAMILIES.flatMap(f => f.events), drawn = all.filter(e => e.art);
const missing = Object.keys(SCENES).filter(id => !drawn.some(e => e.art === id));
if (all.length !== 64 || missing.length) throw new Error(`events: ${all.length}, scenes without an event: ${missing}`);

const HUE = { wedding:'rose', divorce:'rose', loss:'indigo', baby:'sky', kindergarten:'rose', school:'green', job:'teal', abroad:'sky', retirement:'gray', home:'teal', move:'indigo', car:'indigo', mobility:'sky', biz:'green', farm:'green', lost:'amber' };
const img = (id, n) => ['light', 'dark'].map(t => `<img class="${t}" src="${t}/${id}.svg" width="${n}" height="${n}" alt="">`).join('');

writeFileSync(new URL('./index.html', import.meta.url), `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Life event illustrations, quiet version</title>
${['color', 'font', 'type', 'space', 'shape', 'motion'].map(t => `<link rel="stylesheet" href="/design-system/tokens/${t}.css">`).join('\n')}
<style>
*{box-sizing:border-box}
html{-webkit-font-smoothing:antialiased}
body{margin:0;background:var(--panel);color:var(--ink);font-family:var(--font);font-size:1rem;line-height:1.5}
main{max-width:1160px;margin:0 auto;padding:var(--s-10) var(--s-6) 128px}
header{display:flex;align-items:center;justify-content:space-between;gap:var(--s-6)}
h1{margin:0;font-size:2rem;line-height:1.15;font-weight:600}
h2{margin:96px 0 0;font-size:1.5rem;line-height:1.2;font-weight:600}
h3{margin:0;font-size:1.125rem;line-height:1.3;font-weight:600}
button{flex:none;min-height:40px;padding:0 16px;border:0;border-radius:999px;background:var(--field);color:var(--ink);font:500 .875rem/1 var(--font);cursor:pointer}
button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
img{display:block}
[data-theme=light] .dark,[data-theme=dark] .light{display:none}
.set{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:var(--s-8)}
figure{margin:0;padding:24px 20px 20px;border-radius:24px;corner-shape:squircle;background:var(--tint)}
figure img{width:100%;max-width:188px;height:auto;margin:0 auto}
figcaption{margin-top:20px;font-weight:500;line-height:1.3}
.sizes{display:flex;align-items:end;flex-wrap:wrap;gap:40px;margin-top:var(--s-8)}
.fam{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px;margin-top:56px}
.fam ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 32px;margin:0;padding:0;list-style:none}
.fam li{display:grid;grid-template-columns:56px minmax(0,1fr);gap:16px;align-items:center;min-height:56px;font-weight:500;line-height:1.3}
.fam span{display:block;margin-top:2px;color:var(--ink-2);font-size:.875rem;font-weight:400;line-height:1.4}
.todo{width:56px;height:56px;border-radius:16px;corner-shape:squircle;background:var(--field)}
@media(max-width:900px){.set{grid-template-columns:repeat(2,minmax(0,1fr))}.fam,.fam ul{grid-template-columns:minmax(0,1fr)}h1{font-size:1.5rem}}
@media(max-width:560px){.set{gap:8px}figure{padding:16px}}
</style>
</head>
<body><main>
<header><h1>Life events, quiet version</h1><button type="button" id="theme">Dark theme</button></header>
<div class="set">${drawn.map(e => `<figure style="--tint:var(--h-${HUE[e.art]}-bg)">${img(e.art, 188)}<figcaption>${e.tg}</figcaption></figure>`).join('')}</div>
<h2>Sizes in the portal</h2>
<div class="sizes">${[208, 124, 88, 64].map(n => img('home', n)).join('')}</div>
<h2>All 64</h2>
${FAMILIES.map(f => `<div class="fam"><h3>${f.tg}<span>${f.en}</span></h3><ul>${f.events.map(e => `<li>${e.art ? `<div>${img(e.art, 56)}</div>` : '<i class="todo"></i>'}<div>${e.tg}<span>${e.en}. ${e.things}</span></div></li>`).join('')}</ul></div>`).join('\n')}
</main>
<script>
const b = document.getElementById('theme'), r = document.documentElement;
b.onclick = () => { r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; b.textContent = r.dataset.theme === 'dark' ? 'Light theme' : 'Dark theme'; };
</script>
</body></html>
`);
console.log(`${Object.keys(SCENES).length} drawn, light and dark`);
