/* Is the set complete and in the guide's limits?  node check.mjs */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { HUES } from './kit.mjs';
const here = f => new URL(f, import.meta.url), app = '../../apps/citizen/', art = app + 'assets/life-scenes/', wrong = [], say = (id, what) => wrong.push(`${id}: ${what}`);
globalThis.window = globalThis; (0, eval)(readFileSync(here(app + 'services-data.js'), 'utf8')); const { LIFE } = await import(here(app + 'js/life-data.js'));
const sky = JSON.parse(readFileSync(here(art + 'sky.json'))), drawn = readdirSync(here('cards')).map(f => f.replace('.mjs', ''));
/* width and height from a webp's own header */
const size = f => { const b = readFileSync(here(f)); return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
for (const { id } of LIFE) if (!drawn.includes(id)) say(id, 'a situation without a card: write cards/' + id + '.mjs');
for (const id of drawn){
  if (!LIFE.some(l => l.id === id)){ say(id, 'a card without a situation in life-data.js'); continue; }
  const { default: K } = await import(here(`./cards/${id}.mjs`)), inks = Object.keys(K.inks);
  if (inks.length > 6) say(id, `${inks.length} inks, six at most`);
  if (!(K.ground in HUES)) say(id, `ground "${K.ground}" is not one of ${Object.keys(HUES).join(', ')}`);
  if (K.glow && !inks.includes(K.glow)) say(id, `glow "${K.glow}" is not one of its inks`);
  for (const f of ['', '-dark', '-page', '-page-dark']) if (!existsSync(here(art + id + f + '.webp'))) say(id, `no ${id + f}.webp: run render.mjs and pack.py`);
  if (!sky[id] || !sky[id + '-dark']) say(id, 'not in sky.json: run pack.py');
  if (existsSync(here(art + id + '-page.webp'))){ const [w, h] = size(art + id + '-page.webp'), tall = (h - 16) / w; if (tall > .825) say(id, `the thing is ${tall.toFixed(2)} of the card's width tall, .82 at most: the words stand above it`); }
}
/* neighbours in the list, four in a row on a computer */
for (const audience of ['person', 'biz']){ const row = LIFE.filter(l => l.audience === audience && drawn.includes(l.id)); const grounds = await Promise.all(row.map(async l => (await import(here(`./cards/${l.id}.mjs`))).default.ground));
  grounds.forEach((g, i) => { for (const back of [1, 2, 3]) if (i >= back && grounds[i - back] === g) say(row[i].id, `${g} again, ${back} after ${row[i - back].id}`); }); }
console.log(wrong.length ? wrong.join('\n') : `${drawn.length} cards, all in order`); process.exit(wrong.length ? 1 : 0);
