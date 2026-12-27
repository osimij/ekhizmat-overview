/* Builds the drawn sets into:
     svg/<name>.svg         one standalone file per icon (opens anywhere, pastes into Figma)
     sprite.svg             <symbol id="i-<name>"> — the same ids as design-system/assets/icons.svg,
                            so an icon is adopted by pointing its <use> at this file
     v2/svg, v2/sprite.svg  the same for pack 2, the two-tone set (icons2.mjs)
     v3/svg, v3/sprite.svg  the same for pack 3, the sculpted gouache set (icons3.mjs, catalogue.mjs)
     v4, v5                 category-only packs, Offset and Soft (categories.mjs)
     index.html             the specimen page, all five packs
   and writes the shared pictograms
   into design-system/assets/icons.svg, the sprite every platform reads.
   Run: node ekhizmat-icons/build.mjs            Pack 3 for the hero and Popular Services
        node ekhizmat-icons/build.mjs --app=v5   Soft categories with pack 3 life situations
        node ekhizmat-icons/build.mjs --app=v3   the app gets pack 3
        node ekhizmat-icons/build.mjs --app=v2   the app gets pack 2
        node ekhizmat-icons/build.mjs --app=v1   the app gets pack 1
   `--tokens` prints the --ic-* colour tokens kept in design-system/tokens/color.css. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ICONS, C, seal, star8, rhomb, bar, four } from './icons.mjs';
import { ICONS2 } from './icons2.mjs';
import { ICONS3 as PACK3, PALETTE3, START_ICONS } from './icons3.mjs';
import { CATALOGUE } from './catalogue.mjs';
import { OFFSET, PALETTE4, SOFT } from './categories.mjs';

const ICONS3 = { ...PACK3, ...CATALOGUE };
const here = dirname(fileURLToPath(import.meta.url));
/* --icon-key is the lighter tone; without it the light pieces take a paler mix of currentColor,
   so an icon in one colour (a nav item, a badge) still has its two tones */
const KEY = 'var(--icon-key,color-mix(in srgb,currentColor 45%,var(--icon-paper,#fff)))';
const STYLE = `.ic .b{fill:currentColor;fill-rule:evenodd;stroke:none}.ic .k{fill:${KEY};fill-rule:evenodd;stroke:none}` +
  '.ic .bs,.ic .ks{fill:none;stroke-linecap:round;stroke-linejoin:round}.ic .bs{stroke:currentColor}.ic .ks{stroke:' + KEY + '}' +
  /* packs 2–4: small details in paper white (dark surfaces set --icon-paper to their own panel) */
  '.ic .w{fill:var(--icon-paper,#fff);fill-rule:evenodd;stroke:none}';
const APP_FLAG = process.argv.find(arg => arg.startsWith('--app='))?.slice(6) ?? 'v3';
const sets = new Map([
  ['v1', ICONS], ['v2', ICONS2], ['v3', ICONS3],
  ['v4', { ...ICONS3, ...OFFSET }], ['v5', { ...ICONS3, ...SOFT }],
]);
const APP = sets.get(APP_FLAG);
if (!APP) throw new Error('Unknown icon pack ' + APP_FLAG);
const names = Object.keys(ICONS);
const categories = names.filter(n => n.startsWith('cat-'));
/* Icons chosen from a study (catalogue.mjs) are drawn for pack 3 only, so every app pack takes them from there. */
const added = Object.keys(ICONS3).filter(n => !names.includes(n));

/* ---------- pack 1 & 2 colour (OKLCH uniform-lightness ramp) ---------- */
const HUES = { rose: [.17, 10], terra: [.13, 45], amber: [.14, 75], olive: [.11, 115], green: [.14, 152], teal: [.10, 190], cyan: [.12, 225],
  blue: [.17, 255], indigo: [.17, 277], violet: [.17, 303], pink: [.19, 345], steel: [.07, 250], slate: [.035, 250], gray: [.008, 260] };
const hex = (L, Cc, h) => {
  const a = Cc * Math.cos(h * Math.PI / 180), bb = Cc * Math.sin(h * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * bb) ** 3, m = (L - .1055613458 * a - .0638541728 * bb) ** 3, s = (L - .0894841775 * a - 1.291485548 * bb) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  return '#' + lin.map(v => { v = Math.min(1, Math.max(0, v)); v = v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055; return Math.round(v * 255).toString(16).padStart(2, '0'); }).join('');
};
const amber = h => h === 75;
const TONE = {
  light: ([c, h]) => [hex(amber(h) ? .68 : .6, c, h), hex(.81, c * .6, h)],
  dark: ([c, h]) => [hex(.76, c * .8, h), hex(.52, c * .6, h)],
};
const PALETTE12 = {
  light: Object.fromEntries(Object.entries(HUES).map(([n, v]) => [n, TONE.light(v)])),
  dark: Object.fromEntries(Object.entries(HUES).map(([n, v]) => [n, TONE.dark(v)])),
};
const ALL_HUES = Object.keys(PALETTE3.light);
const tokensFrom = (pal, mode) => Object.entries(pal[mode]).map(([n, [a, b2]]) => `--ic-${n}:${a}; --ic-${n}-2:${b2};`).join(' ');

/* Standalone files carry plain attributes and literal colours, no classes and
   no CSS variables: Figma's SVG import reads neither. */
const PACKS = [
  ['', ICONS, PALETTE12.light, 'eKhizmat custom icons'],
  ['v2', ICONS2, PALETTE12.light, 'eKhizmat custom icons, pack 2 (two-tone)'],
  ['v3', ICONS3, PALETTE3.light, 'eKhizmat custom icons, pack 3 (sculpted gouache)'],
  ['v4', OFFSET, PALETTE4.light, 'eKhizmat category icons, pack 4 (Offset)'],
  ['v5', SOFT, PALETTE3.light, 'eKhizmat category icons, pack 5 (Soft)'],
];
for (const [dir, set, pal, what] of PACKS) {
  const subjects = set === OFFSET || set === SOFT ? categories : set === ICONS3 ? [...names, ...added] : names;
  if (subjects.some(n => !set[n]?.svg)) throw new Error(`Incomplete icon set: ${what}`);
  await mkdir(join(here, dir, 'svg'), { recursive: true });
  for (const n of subjects) {
    const [body, key] = pal[set[n].hue];
    const plain = set[n].svg
      .replaceAll('class="b"', `fill="${body}" fill-rule="evenodd"`)
      .replaceAll('class="k"', `fill="${key}" fill-rule="evenodd"`)
      .replaceAll('class="w"', `fill="#fff" fill-rule="evenodd"`)
      .replaceAll('class="bs"', `fill="none" stroke="${body}" stroke-linecap="round" stroke-linejoin="round"`)
      .replaceAll('class="ks"', `fill="none" stroke="${key}" stroke-linecap="round" stroke-linejoin="round"`);
    await writeFile(join(here, dir, 'svg', n + '.svg'),
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none">${plain}</svg>\n`);
  }
  await writeFile(join(here, dir, 'sprite.svg'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${what}. Generated by ekhizmat-icons/build.mjs: do not edit by hand. -->\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">\n  <style>${STYLE}</style>\n` +
    subjects.map(n => `  <symbol id="i-${n}" viewBox="0 0 24 24"><g class="ic">${set[n].svg}</g></symbol>`).join('\n') + '\n</svg>\n');
}

/* ---------- the canonical sprite ---------- */
const canon = join(here, '../design-system/assets/icons.svg');
let sprite = await readFile(canon, 'utf8');
const MARK = '/* ekhizmat-icons */';
const rules = `    ${MARK} ${STYLE}`;
sprite = sprite.includes(MARK)
  ? sprite.replace(new RegExp(`^.*${MARK.replace(/[/*]/g, '\\$&')}.*$`, 'm'), rules)
  : sprite.replace('</style>', `${rules}\n  </style>`);
// WebKit can omit the external sprite stylesheet for <use>. Keep paint
// on the paths themselves so a layer and its parent symbol look identical.
function paintLayer(paths) {
  const colors = { b: 'currentColor', k: KEY, w: 'var(--icon-paper,#fff)' };
  return paths.replace(/class="([bkw])"/g, (_, tone) =>
    `style="fill:${colors[tone]};fill-rule:evenodd;stroke:none"`);
}
const layerNames = {};
function drawLayers(name, layers) {
  layerNames[`i-${name}`] = Object.keys(layers);
  return Object.entries(layers).map(([part, paths]) =>
    `<g class="ic" id="i-${name}-${part}">${paintLayer(paths)}</g>`).join('');
}
for (const n of [...names, ...added]) {
  const re = new RegExp(`<symbol id="i-${n}"[\\s\\S]*?</symbol>`);
  if (!re.test(sprite)) {
    if (!added.includes(n)) throw new Error(`icons.svg has no symbol i-${n}`);
    sprite = sprite.replace(/^<\/svg>/m, `  <symbol id="i-${n}"></symbol>\n</svg>`);
  }
  // A card can address the same paths separately. Packs without layers
  // keep their original symbol and render as a single static icon.
  const { svg, layers } = APP[n] ?? ICONS3[n];
  let drawing = `<g class="ic">${svg}</g>`;
  if (layers) {
    drawing = drawLayers(n, layers);
  }
  sprite = sprite.replace(re, `<symbol id="i-${n}" viewBox="0 0 24 24">${drawing}</symbol>`);
}
// The walkthrough keeps the same two-tone artwork regardless of the catalogue pack.
for (const [name, layers] of Object.entries(START_ICONS)) {
  const symbol = `<symbol id="i-${name}" viewBox="0 0 24 24">${drawLayers(name, layers)}</symbol>`;
  const existing = new RegExp(`<symbol id="i-${name}"[^>]*>.*?</symbol>`, 's');
  sprite = existing.test(sprite) ? sprite.replace(existing, symbol) : sprite.replace(/^<\/svg>/m, `  ${symbol}\n</svg>`);
}
await writeFile(canon, sprite);
await writeFile(join(dirname(canon), 'icon-layers.json'), JSON.stringify(layerNames, null, 2) + '\n');

if (process.argv.includes('--tokens')) {
  const activePal = APP_FLAG === 'v4' ? PALETTE4 : APP === ICONS || APP === ICONS2 ? PALETTE12 : PALETTE3;
  for (const mode of ['light', 'dark']) {
    console.log(`/* ${mode} (${APP_FLAG}) */\n` + Object.entries(activePal[mode]).map(([n, [a, b2]]) => `  --ic-${n}: ${a}; --ic-${n}-2: ${b2};`).join('\n'));
  }
}

/* ---------- specimen ---------- */
const ACT = n => `<svg aria-hidden="true"><use data-n="${n}" href="v3/sprite.svg#i-${n}"/></svg>`;
const P1 = n => `<svg aria-hidden="true"><use href="sprite.svg#i-${n}"/></svg>`;
const P2 = n => `<svg aria-hidden="true"><use href="v2/sprite.svg#i-${n}"/></svg>`;
const P3 = n => `<svg aria-hidden="true"><use href="v3/sprite.svg#i-${n}"/></svg>`;
const raw = (inner, hue) => `<svg class="mark h-${hue}" viewBox="0 0 24 24" aria-hidden="true"><g class="ic">${inner}</g></svg>`;
const HOME = ['cat-passport', 'cat-family', 'cat-edu', 'cat-health', 'cat-tax', 'cat-justice', 'cat-cert', 'cat-transport', 'cat-land', 'cat-culture', 'cat-gov', 'cat-other'];
const chip = (n, draw, set, palClass) => `<div class="chip"><span class="glyph ${palClass} h-${set[n].hue}">${draw(n)}</span><span>${set[n].ru}</span></div>`;
const categoryPacks = [
  ['v4', 'Offset', OFFSET, 'A second shape peeks out on the left. The top and bottom edges slope up slightly. Pillars and book spines stay upright.'],
  ['v5', 'Soft', SOFT, 'The detail sits inside one rounded shape. The house and trophy lean in opposite directions, while faces and scales stay level.'],
];
const sheet = ([dir, title, set, description]) => `<section class="study">
    <h2>${title}${dir === APP_FLAG ? ' · In use' : ''}</h2>
    <p class="note">${description}</p>
    <div class="sheet ${set === OFFSET ? 'pal-4' : 'pal-3'}">${Object.entries(set).map(([id, { hue, ru }]) =>
      `<a lang="ru" class="glyph big h-${hue}" href="${dir}/svg/${id}.svg" title="${ru}" aria-label="${ru}"><svg aria-hidden="true"><use href="${dir}/sprite.svg#i-${id}"/></svg></a>`
    ).join('')}</div>
  </section>`;
const catalogue = ([dir, title, set]) => {
  const draw = id => `<svg aria-hidden="true"><use href="${dir}/sprite.svg#i-${id}"/></svg>`;
  return `<div><h3>${title}</h3><div class="cats">${HOME.map(n => chip(n, draw, set, set === OFFSET ? 'pal-4' : 'pal-3')).join('')}</div></div>`;
};
const dynGlyph = (n, extra = '') => `<span class="glyph ${extra} h-${ICONS3[n].hue}" data-h1="${ICONS[n].hue}" data-h3="${ICONS3[n].hue}">${ACT(n)}</span>`;
const card = n => `<li class="card">${dynGlyph(n, 'big')}
      <p class="name">${ICONS[n].ru}</p><p class="draws v1-only">${ICONS[n].draws}</p><p class="draws v2-only">${ICONS2[n].draws}</p><p class="draws v3-only">${ICONS3[n].draws}</p></li>`;
const b = (...d) => `<path class="b" d="${d.join('')}"/>`;
const MARKS = [
  [b(seal(12, 12, 8.5), C(12, 12, 2.4)), 'teal', 'Seal', 'Issued by the state. On the passport, the certificate, the accreditation.'],
  [b(C(12, 12, 8), rhomb(12, 12, 3.6)), 'amber', 'Coin', 'Money that is yours: the pension, later payments and benefits.'],
  [b(C(12, 12, 8), bar(9.4, 14.6, 14.6, 9.4, 2), C(9, 9.2, 1.5), C(15, 14.8, 1.5)), 'amber', 'Percent', 'Money the state is owed: taxes and fines.'],
  [b(C(12, 9, 6)) + b('M8.6 12.5v9l3.4-2.1 3.4 2.1v-9z'), 'slate', 'Medal', 'A permission granted: licences.'],
  [b(star8(12, 12, 8.5)), 'indigo', 'Star', 'The brand’s eight points: the lit page of a book, and “everything else”.'],
  [b(four(12, 12, 4.2, 2)), 'rose', 'Four dots', 'The small ornament from the illustrations. It appears as the icon grows: on the cradle, the counter, the toqi.'],
];
const SIZES = [16, 20, 24, 32, 48, 72];
const SIZE_ICONS = ['cat-passport', 'cat-transport', 'cat-tax', 'cat-gov', 'biz'];

const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>eKhizmat icons</title>
<link rel="stylesheet" href="/design-system/tokens/color.css">
<link rel="stylesheet" href="/design-system/tokens/type.css">
<link rel="stylesheet" href="/design-system/tokens/space.css">
<link rel="stylesheet" href="/design-system/tokens/shape.css">
<link rel="stylesheet" href="/design-system/tokens/motion.css">
<style>
${STYLE}
:root, .pal-12{${tokensFrom(PALETTE12, 'light')}}
[data-theme="dark"], [data-theme="dark"] .pal-12{${tokensFrom(PALETTE12, 'dark')} --icon-paper:var(--panel)}
[data-pack="v3"], .pal-3{${tokensFrom(PALETTE3, 'light')}}
[data-theme="dark"] [data-pack="v3"], [data-theme="dark"] .pal-3{${tokensFrom(PALETTE3, 'dark')} --icon-paper:var(--panel)}
[data-pack="v1"] .v2-only, [data-pack="v1"] .v3-only, [data-pack="v1"] .v23-only{display:none}
[data-pack="v2"] .v1-only, [data-pack="v2"] .v3-only{display:none}
[data-pack="v3"] .v1-only, [data-pack="v3"] .v2-only{display:none}
*{box-sizing:border-box}
html{-webkit-font-smoothing:antialiased}
body{margin:0; background:var(--bg); color:var(--ink); font-family:var(--font); font-size:1rem; line-height:1.5}
main{max-width:1040px; margin:0 auto; padding:var(--s-16) var(--s-6) calc(var(--s-16) * 2)}
h1{margin:0; font-size:2.25rem; line-height:1.1; font-weight:var(--weight-semibold); letter-spacing:var(--tracking)}
h2{margin:0 0 var(--s-2); font-size:1.5rem; line-height:1.2; font-weight:var(--weight-semibold)}
p{margin:0}
.lead{max-width:60ch; margin-top:var(--s-4); color:var(--ink-2); text-wrap:pretty}
.note{max-width:65ch; color:var(--ink-2); text-wrap:pretty}
section{margin-top:calc(var(--s-16) + var(--s-4))}
.controls{display:flex; gap:var(--s-3); flex-wrap:wrap; margin-top:var(--s-8)}
.seg{display:flex; flex-wrap:wrap; gap:4px; padding:4px; background:var(--field); border-radius:var(--r-pill); corner-shape:round}
.seg button{appearance:none; border:0; background:none; color:var(--ink-2); font:inherit; font-size:var(--fs-14); font-weight:var(--weight-medium);
  padding:6px 14px; border-radius:var(--r-pill); corner-shape:round; cursor:pointer; white-space:nowrap}
.seg button[aria-pressed="true"]{background:var(--panel); color:var(--ink)}
.seg button:focus-visible{outline:2px solid var(--focus); outline-offset:2px}

/* each glyph takes its service's colour; the key piece takes the lighter tone */
.glyph{display:grid; place-items:center; flex:none; width:24px; height:24px}
.glyph svg{display:block; width:24px; height:24px}
.glyph.big, .glyph.big svg{width:56px; height:56px}
.chip .glyph, .chip .glyph svg{width:28px; height:28px}
${ALL_HUES.map(h => `.h-${h}{color:var(--ic-${h}); --icon-key:var(--ic-${h}-2)}`).join('')}
.mark{width:40px; height:40px}
[data-colour="one"] .glyph, [data-colour="one"] .mark{color:var(--ink); --icon-key:currentColor}
[data-colour="one"] :is(.pal-3,.pal-4) .glyph, [data-colour="one"] :is(.pal-3,.pal-4).glyph, [data-colour="one"][data-pack="v2"] .glyph, [data-colour="one"][data-pack="v3"] .glyph{--icon-key:color-mix(in srgb, currentColor 36%, var(--panel))}

/* Category comparison. Open a glyph to get its standalone SVG. */
.study{margin-top:var(--s-10)}
.sheet{display:grid; grid-template-columns:repeat(7,1fr); justify-items:center; row-gap:var(--s-6);
  background:var(--panel); margin-top:var(--s-4); padding:var(--s-6) var(--s-4); border-radius:var(--r-l)}
.sheet a:hover{background:var(--hover); border-radius:var(--r-s)}
.sheet a:focus-visible{outline:2px solid var(--focus); outline-offset:4px}
@media(max-width:600px){
  .sheet{grid-template-columns:repeat(4,1fr); padding:var(--s-4) var(--s-2)}
  .sheet .glyph.big,.sheet .glyph.big svg{width:44px; height:44px}
  .seg{border-radius:var(--r-m); corner-shape:var(--corner)}
}

/* the home catalogue, as apps/citizen/app.css draws it */
.pair{display:grid; gap:var(--s-8); margin-top:var(--s-6)}
.pair h3{margin:0 0 var(--s-3); font-size:var(--fs-14); font-weight:var(--weight-medium); color:var(--ink-2)}
.cats{display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:var(--s-2); max-width:720px}
.chip{display:flex; align-items:center; gap:var(--s-3); min-height:56px; padding:var(--s-2) var(--s-3);
  background:var(--panel); border-radius:var(--r-m); font-size:var(--fs-14); line-height:1.3}
.chip span:last-child{max-width:7.5em; text-wrap:balance}

.set{list-style:none; margin:var(--s-6) 0 0; padding:0; display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:var(--s-2)}
.card{position:relative; padding:var(--s-6) var(--s-4) var(--s-4); background:var(--panel); border-radius:var(--r-l)}
.card .name{margin-top:var(--s-4); font-size:var(--fs-14); font-weight:var(--weight-medium)}
.card .draws{margin-top:2px; font-size:.8125rem; line-height:1.4; color:var(--ink-2); text-wrap:pretty}
.sub{margin:var(--s-10) 0 0; font-size:1.125rem; line-height:1.3; font-weight:var(--weight-semibold)}

.why{list-style:none; margin:var(--s-6) 0 0; padding:0; display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:var(--s-2)}
.why li{display:grid; grid-template-columns:28px 1fr; gap:var(--s-4); align-items:center; padding:var(--s-3) var(--s-4); background:var(--panel); border-radius:var(--r-m)}
.why .glyph, .why .glyph svg{width:28px; height:28px}
.why b{display:block; font-size:var(--fs-14); font-weight:var(--weight-medium)}
.why div span{display:block; font-size:.8125rem; line-height:1.4; color:var(--ink-2); text-wrap:pretty}
.marks{list-style:none; margin:var(--s-6) 0 0; padding:0; display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:var(--s-8) var(--s-6)}
.marks li{display:grid; grid-template-columns:40px 1fr; gap:var(--s-4); align-items:start}
.marks b{display:block; font-weight:var(--weight-medium)}
.marks span{display:block; font-size:var(--fs-14); line-height:1.4; color:var(--ink-2); text-wrap:pretty}

.sizes{margin-top:var(--s-6); display:grid; gap:var(--s-2); max-width:640px}
.sizes .row{display:grid; grid-template-columns:repeat(6, 1fr); align-items:center; justify-items:center; padding:var(--s-3) var(--s-4); background:var(--panel); border-radius:var(--r-m)}
.sizes .row.hd{background:none; padding-block:0; font-size:.8125rem; color:var(--ink-2); font-variant-numeric:tabular-nums}
.sizes .glyph{width:auto; height:auto}
.sizes .glyph svg{width:var(--sz); height:var(--sz)}
.pills{list-style:none; margin:var(--s-6) 0 0; padding:0; display:grid; grid-template-columns:repeat(5, minmax(0, 1fr)); gap:var(--s-4)}
.pills li{display:grid; place-items:center; aspect-ratio:4 / 5; background:var(--pill); border:1px solid var(--pill-line); border-radius:var(--r-pill); corner-shape:round}
.pills .glyph{width:54%; height:auto; aspect-ratio:1}
.pills .glyph svg{width:100%; height:100%}
:root{--pill:#f6f6ea; --pill-line:#d9dcc3}
[data-theme="dark"]{--pill:var(--panel); --pill-line:var(--line-in)}
.how{margin:var(--s-6) 0 0; padding:0; list-style:none; display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:var(--s-8) var(--s-6)}
.how b{display:block; font-weight:var(--weight-medium)}
.how span{display:block; font-size:var(--fs-14); line-height:1.4; color:var(--ink-2); text-wrap:pretty}
@media (max-width:410px){ .pair .cats{grid-template-columns:1fr} }
@media (max-width:820px){ .cats,.set{grid-template-columns:repeat(2, minmax(0, 1fr))} .marks,.why,.how{grid-template-columns:1fr} .pills{grid-template-columns:repeat(3, minmax(0, 1fr))} }
</style>
</head>
<body data-colour="hue" data-pack="v3">
<main>
  <h1>eKhizmat icons</h1>
  <p class="lead">Two sets for the 14 service categories. Open any icon to get its SVG.</p>
  <div class="controls">
    <div class="seg" role="group" aria-label="Colour">
      <button type="button" data-set="colour" data-v="hue" aria-pressed="true">Service colours</button>
      <button type="button" data-set="colour" data-v="one" aria-pressed="false">One colour</button>
    </div>
    <div class="seg" role="group" aria-label="Theme">
      <button type="button" data-set="theme" data-v="light" aria-pressed="true">Light</button>
      <button type="button" data-set="theme" data-v="dark" aria-pressed="false">Dark</button>
    </div>
  </div>

  ${categoryPacks.map(sheet).join('\n  ')}
  <section>
    <h2>On the home page</h2>
    <p class="note">The 12 citizen categories at 28 pixels.</p>
    <div class="pair">${categoryPacks.map(catalogue).join('')}</div>
  </section>

  <section>
    <h2>Earlier designs</h2>
    <p class="note">The original three packs include six life situations.</p>
    <div class="pair">
      <div><h3>Pack 3 · Sculpted gouache</h3><div class="cats">${HOME.map(n => chip(n, P3, ICONS3, 'pal-3')).join('')}</div></div>
      <div><h3>Pack 2 · Two-tone</h3><div class="cats">${HOME.map(n => chip(n, P2, ICONS2, 'pal-12')).join('')}</div></div>
      <div><h3>Pack 1 · Cut-out</h3><div class="cats">${HOME.map(n => chip(n, P1, ICONS, 'pal-12')).join('')}</div></div>
    </div>
  </section>

  <section>
  <h2>Earlier packs in detail</h2>
  <p class="lead v1-only">Pack 1, cut-out. Each icon is a solid shape with its details cut out of it, in the colour of its service. One piece in a lighter tone carries the meaning: the seal, the coin, the child, the dome. The colour says what kind of matter it is before the shape is read.</p>
  <p class="lead v2-only">Pack 2, two-tone. The same twenty subjects in the same service colours, made the way paper cut-outs are: two blocks of one colour, a dark tone and a light one, laid straight on each other, with the small details in white.</p>
  <p class="lead v3-only">Pack 3, sculpted gouache. Built from the ground up with organic, hand-curved silhouettes and a warm gouache palette anchored on cornflower blue, leaf green, and sunlit coral. Every subject has a bold, resonant shape and a semantic colour that carries meaning before the label is read.</p>
  <div class="controls">
    <div class="seg" role="group" aria-label="Pack">
      <button type="button" data-set="pack" data-v="v1" aria-pressed="false">Pack 1 · Cut-out</button>
      <button type="button" data-set="pack" data-v="v2" aria-pressed="false">Pack 2 · Two-tone</button>
      <button type="button" data-set="pack" data-v="v3" aria-pressed="true">Pack 3 · Sculpted</button>
    </div>
  </div>
  </section>

  <section class="v23-only">
    <h2>The pack</h2>
    <p class="note">All twenty, large, on the warm cream of the reference.</p>
    <ul class="pills">${names.map(n => `<li title="${ICONS[n].ru}">${dynGlyph(n)}</li>`).join('')}</ul>
  </section>

  <section>
    <h2>What each colour says</h2>
    <p class="note v1-only">Warm colours are people and what they own, the blues are the state and its papers, the greens are wellbeing and “all in order”. Every colour sits at one lightness, so none shouts over the others, and none is red: red already means an error here.</p>
    <p class="note v2-only">Warm colours are people and what they own, the blues are the state and its papers, the greens are wellbeing and “all in order”. Every colour sits at one lightness, so none shouts over the others, and none is red: red already means an error here.</p>
    <p class="note v3-only">Anchored on the reference triad — calm cornflower blue, fresh botanical green, and warm sunlit coral — each category takes a curated gouache pair whose hue resonates with the service itself: warm tones for people, money, and hearth; crisp greens for health and merit; calm blues and slates for civic trust and law.</p>
    <ul class="why">${categories.map(n => `<li>${dynGlyph(n)}<div><b>${ICONS[n].ru}</b><span class="v1-only">${ICONS[n].why}</span><span class="v2-only">${ICONS[n].why}</span><span class="v3-only">${ICONS3[n].why}</span></div></li>`).join('')}</ul>
  </section>

  <section>
    <h2>The set</h2>
    <h3 class="sub">Service categories</h3>
    <ul class="set">${categories.map(card).join('')}</ul>
    <h3 class="sub">Life situations</h3>
    <ul class="set">${names.filter(n => !n.startsWith('cat-')).map(card).join('')}</ul>
  </section>

  <section class="v3-only">
    <h2>How pack 3 is made</h2>
    <ul class="how">
      <li><b>Organic sculpted forms</b><span>Every silhouette is hand-curved with optical poise — arched roofs, tapered legs, undulating rosettes, and soft cushions — never stiff boxes or thin wire strokes.</span></li>
      <li><b>Gouache two-tone and crisp paper</b><span>Each icon pairs one rich gouache body colour with an airy pastel partner, keeping pure paper white for clean interior focal details like windows, arches, headlamps, and the percent sign.</span></li>
      <li><b>Resonant semantic colour</b><span>Every colour pair is curated for clarity and warmth on both light and dark surfaces, so the hue communicates the domain before the title is read.</span></li>
    </ul>
  </section>

  <section class="v2-only">
    <h2>How pack 2 is made</h2>
    <ul class="how">
      <li><b>Two tones and white</b><span>A dark and a light tone of the service colour carry the shape in big blocks. White is kept for the small things: a line of text, a door, a headlight.</span></li>
      <li><b>Laid on, not fitted</b><span>Pieces overlap like cut paper. Nothing is outlined and nothing needs a gap to be read.</span></li>
      <li><b>Soft corners</b><span>Every corner is rounded a little, so nothing ends in a hard point. Sides stay straight and circles stay round.</span></li>
    </ul>
  </section>

  <section class="v1-only">
    <h2>How the meaning carries</h2>
    <p class="note">The key piece never touches the body: a thin gap of paper always runs round it, so every icon still reads in a single colour. A few marks keep one meaning wherever they appear, so a sheet with a seal and a receipt with a percent are told apart at a glance.</p>
    <ul class="marks">${MARKS.map(([svg, hue, name, text]) => `<li>${raw(svg, hue)}<div><b>${name}</b><span>${text}</span></div></li>`).join('')}</ul>
  </section>

  <section>
    <h2>Sizes</h2>
    <p class="note">One drawing on a 24 grid. The silhouette holds at 16 and stays crisp and sculpted all the way up to 72.</p>
    <div class="sizes">
      <div class="row hd">${SIZES.map(s => `<span>${s}</span>`).join('')}</div>
      ${SIZE_ICONS.map(n => `<div class="row">${SIZES.map(s => `<span class="glyph h-${ICONS3[n].hue}" data-h1="${ICONS[n].hue}" data-h3="${ICONS3[n].hue}" style="--sz:${s}px">${ACT(n)}</span>`).join('')}</div>`).join('\n      ')}
    </div>
  </section>
</main>
<script>
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-set]'); if (!b) return;
    if (b.dataset.set === 'colour') document.body.dataset.colour = b.dataset.v;
    else if (b.dataset.set === 'pack') {
      const p = b.dataset.v;
      document.body.dataset.pack = p;
      const prefix = p === 'v1' ? '' : p + '/';
      document.querySelectorAll('use[data-n]').forEach(u => u.setAttribute('href', prefix + 'sprite.svg#i-' + u.dataset.n));
      document.querySelectorAll('[data-h1][data-h3]').forEach(el => {
        el.className = el.className.replace(/\\bh-[a-z]+\\b/, 'h-' + (p === 'v3' ? el.dataset.h3 : el.dataset.h1));
      });
    }
    else document.documentElement.dataset.theme = b.dataset.v;
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  });
</script>
</body>
</html>
`;
await writeFile(join(here, 'index.html'), html);
console.log(`built ${PACKS.length} icon packs (app sprite: ${APP_FLAG})`);
