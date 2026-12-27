/* node ekhizmat-icons/abr/build.mjs → svg/*.svg and index.html */
import { mkdirSync, writeFileSync } from 'node:fs';
import { Scene } from './loom.mjs';
import { SCENES } from './scenes.mjs';
import { FAMILIES } from './events.mjs';

const out = new URL('./svg/', import.meta.url); mkdirSync(out, { recursive: true });
for (const [id, draw] of Object.entries(SCENES)){ const s = new Scene(id); draw(s); writeFileSync(new URL(`${id}.svg`, out), s.svg()); }

const all = FAMILIES.flatMap(f => f.events), drawn = all.filter(e => e.art);
const missing = Object.keys(SCENES).filter(id => !drawn.some(e => e.art === id));
if (all.length !== 64 || missing.length) throw new Error(`events: ${all.length}, scenes without an event: ${missing}`);

const HUE = { wedding:'rose', divorce:'amber', loss:'indigo', baby:'sky', kindergarten:'rose', school:'green', job:'teal', abroad:'sky', retirement:'gray', home:'teal', move:'indigo', car:'indigo', mobility:'amber', biz:'green', farm:'green', lost:'amber' };
const img = (id, n) => `<img src="svg/${id}.svg" width="${n}" height="${n}" alt="" decoding="async">`;
const LIVE = '/apps/citizen/assets/life/', LINE = '/ekhizmat-app-illustrations/';
const BEFORE = [[LIVE + 'wedding.webp', 'wedding'], [LIVE + 'home.webp', 'home'], [LINE + 'life-moving-city.svg', 'move'], [LINE + 'life-job-search.svg', 'job']];

const page = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Абр: life event illustrations</title>
${['color', 'font', 'type', 'space', 'shape', 'motion'].map(t => `<link rel="stylesheet" href="/design-system/tokens/${t}.css">`).join('\n')}
<style>
*{box-sizing:border-box}
html{-webkit-font-smoothing:antialiased}
body{margin:0;background:var(--panel);color:var(--ink);font-family:var(--font);font-size:1rem;line-height:1.5}
main{max-width:1160px;margin:0 auto;padding:var(--s-10) var(--s-6) 128px}
header{display:flex;align-items:start;justify-content:space-between;gap:var(--s-6)}
h1{margin:0;font-size:2.25rem;line-height:1.1;font-weight:600}
h2{margin:0;font-size:1.5rem;line-height:1.2;font-weight:600}
h3{margin:0;font-size:1.125rem;line-height:1.3;font-weight:600}
p{margin:0;max-width:62ch;color:var(--ink-2);text-wrap:pretty}
.lead{margin-top:var(--s-3)}
section{margin-top:96px}
section>p{margin-top:var(--s-2)}
button{flex:none;min-height:40px;padding:0 16px;border:0;border-radius:999px;background:var(--field);color:var(--ink);font:500 .875rem/1 var(--font);cursor:pointer}
button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
img{display:block}
.set{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:var(--s-10)}
figure{margin:0;padding:24px 20px 20px;border-radius:24px;corner-shape:squircle;background:var(--tint)}
figure img{width:100%;max-width:208px;height:auto;margin:0 auto}
figcaption{margin-top:16px;font-weight:500;line-height:1.3}
figcaption span{display:block;margin-top:4px;color:var(--ink-2);font-size:.875rem;font-weight:400;line-height:1.4;text-wrap:pretty}
.two{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:32px 12px;margin-top:var(--s-8)}
.pair{display:flex;align-items:end;justify-content:center;gap:16px}
.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:40px;margin-top:var(--s-8)}
.steps p{margin-top:8px;font-size:.9375rem}
.sizes{display:flex;align-items:end;flex-wrap:wrap;gap:40px;margin-top:var(--s-8)}
.fam{display:grid;grid-template-columns:200px minmax(0,1fr);gap:24px;margin-top:56px}
.fam ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 32px;margin:0;padding:0;list-style:none}
.fam li{display:grid;grid-template-columns:56px minmax(0,1fr);gap:16px;align-items:center;min-height:56px;font-weight:500;line-height:1.3}
.fam li span{display:block;margin-top:2px;color:var(--ink-2);font-size:.875rem;font-weight:400;line-height:1.4}
.todo{width:56px;height:56px;border-radius:16px;corner-shape:squircle;background:var(--field)}
.fam h3 span{display:block;color:var(--ink-2);font-size:.875rem;font-weight:400}
@media(max-width:900px){.set,.two{grid-template-columns:repeat(2,minmax(0,1fr))}.steps,.fam,.fam ul{grid-template-columns:minmax(0,1fr)}h1{font-size:1.75rem}}
@media(max-width:560px){.two{grid-template-columns:minmax(0,1fr)}.pair{justify-content:start}.set{gap:8px}figure{padding:16px}}
</style>
</head>
<body><main>
<header><div><h1>Абр</h1><p class="lead">A drawing style for the 64 life events. Each one is a small still life of the things a person really handles on the way through it. Light and shade are dyed in, thread by thread, like the edges of adras silk.</p></div><button type="button" id="theme">Dark theme</button></header>

<div class="set">${drawn.map(e => `<figure style="--tint:var(--h-${HUE[e.art]}-bg)">${img(e.art, 208)}<figcaption>${e.tg}<span>${e.things}</span></figcaption></figure>`).join('')}</div>

<section><h2>How a picture is made</h2><div class="steps">
<div><h3>Things, never people or arrows</h3><p>Two or three objects from the chain of steps: where it begins, what it passes through, what you take home. The car already wears its plate. The chair already holds the pass.</p></div>
<div><h3>The outline of an icon</h3><p>Clean, full silhouettes with no contour line, standing on one ground line. They stay readable at 64 px.</p></div>
<div><h3>The depth of an illustration</h3><p>Every form in a picture shares one set of vertical threads. Each dye changes hue as it deepens: saffron into orange, turquoise into indigo.</p></div>
</div></section>

<section><h2>Related events share objects</h2><p>The wedding quilts come back, divided. The same will work for buying and selling a home, or opening and closing a stall. It keeps 64 pictures one family.</p>
<div class="sizes">${img('wedding', 240)}${img('divorce', 240)}</div></section>

<section><h2>Sizes in the portal</h2><p>208 on an event page, 124 on a card, 88 on a phone, 64 in a compact row.</p>
<div class="sizes">${[208, 124, 88, 64].map(n => img('move', n)).join('')}</div></section>

<section><h2>Next to the current drawings</h2><div class="two">${BEFORE.map(([a, b]) => `<div class="pair"><img src="${a}" width="112" height="112" alt="Current">${img(b, 124)}</div>`).join('')}</div></section>

<section><h2>All 64</h2><p>${drawn.length} are drawn. The portal lists 12 events today, so the other names are a draft to check against the official list.</p>
${FAMILIES.map(f => `<div class="fam"><h3>${f.tg}<span>${f.en}</span></h3><ul>${f.events.map(e => `<li>${e.art ? img(e.art, 56) : '<div class="todo"></div>'}<div>${e.tg}<span>${e.en}. ${e.things}</span></div></li>`).join('')}</ul></div>`).join('')}
</section>
</main>
<script>const b=document.getElementById('theme'),r=document.documentElement;b.onclick=()=>{const d=r.dataset.theme!=='dark';r.dataset.theme=d?'dark':'light';b.textContent=d?'Light theme':'Dark theme'}</script>
</body></html>
`;
writeFileSync(new URL('./index.html', import.meta.url), page);
console.log(`${drawn.length} of ${all.length} events drawn`);
