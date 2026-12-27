import { loadImage, Path2D } from '@napi-rs/canvas';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { W, H, INK, BONE, RED, MUTE, clamp, lerp, ramp, bez, travel, drop, settle, slow, bg, rectOf, mixR, BASE, markOf, toPx, glyph, word, string, ring, text, line, measure, advance, gname, M } from './look.mjs';
import * as A from './atlas.mjs'; import * as S from './sheets.mjs';
const here = new URL('.', import.meta.url).pathname;
export const Q = JSON.parse(readFileSync(here + 'cues.json')), DUR = Q.dur;
const NT = readFileSync('/Users/osimij/DesignLibrary/brand/dcf58fa6349349e4.svg', 'utf8').match(/ d="[^"]+"/g).map((d) => new Path2D(d.slice(4, -1)));

/* I — Six letters, six crafts. The red line holds the middle of the frame; the world changes round it */
function craft(c, t, n) { real(c, t, n, Q.crafts[n][0] - (Q.skip[n] || 0)); }
const lastMark = [834, 509, 1084, 571];

/* 5 — Six strings, six weights, one couplet */
const ROWS = ['Бӯи ҷӯи', 'Мӯлиён', 'ояд ҳаме,', 'ёди ёри', 'меҳрубон', 'ояд ҳаме.'], WG = [300, 400, 500, 600, 700, 800], TH = [5, 8, 11, 15, 19, 24];
const heavy = bez(0.7, 0, 0.84, 0);
function poem(c, t) {
  bg(c, BONE); const u = t - Q.strings, rh = H / 6; let sh = 0; for (const s of Q.poemSwap) if (t >= s) sh++;
  const from = sh ? Q.poemSwap[sh - 1] : Q.strings;
  for (let i = 0; i < 6; i++) { const on = from + i * 0.1; const k = sh && t < on ? sh - 1 : sh; if (!sh && t < Q.strings + i / 6) continue; const hit = sh ? (t >= on ? on : Q.poemSwap[sh - 2] ?? Q.strings + i / 6) : Q.strings + i / 6, w = (i + k * 2) % 6, y = (i + 1) * rh - 37;
    const g = heavy(ramp(t, Q.atlas - 0.7, Q.atlas - 0.06)), th = lerp(TH[w], 420, g); string(c, -40, W + 40, y + 46 * g - 90 * g, th, g > 0 ? 0 : ring(t - hit, 20 - w * 1.6, 4.2), t - hit, 15 - w); if (g < 0.85) { const o = { size: 158, wg: WG[w], fill: INK }; text(c, ROWS[i], 96, y - TH[w] / 2, o); text(c, String(WG[w]), W - 96, y - TH[w] / 2, { ...o, tnum: true, align: 'right' }); } }
}

/* 6 — The line becomes thread */
const FL = {}, fl = (k) => FL[k]; // decoded once: drawing from a canvas would copy it for every thread
const stepAt = (t) => { const s = Math.floor((t - Q.atlas) * 6 + 1e-6) + 1; return s > 5 ? 99 : Math.max(1, s); };
function atlas(c, t) {
  const u = t - Q.atlas, tie = slow(ramp(t, Q.bind, Q.bind + 1.3));
  A.woven(c, fl(stepAt(t)), tie, 420 + u * 46, 1080, 0.25 + 0.75 * tie);
}

/* 7 — Out in the world */
const seq = {}; async function load(n) { const d = existsSync(`${here}build/clean/${n}/`) ? `${here}build/clean/${n}/` : `${here}build/3d/${n}/`; if (existsSync(d)) seq[n] = readdirSync(d).filter((f) => f.endsWith('.png')).sort().map((f) => d + f); }
const ALL = [...Object.entries(Q.crafts).map(([n, [a]]) => [n, a - (Q.skip[n] || 0)]), ['type', Q.type], ['cloth', Q.cloth], ['fold', Q.fold], ['phone', Q.phone], ['seal', Q.end]]; for (const [n] of ALL) await load(n); let PAT;
const img = new Map(); export async function prepare(t) { if (t >= Q.atlas - 0.1 && t < Q.cloth) await A.warm(loadImage); if (t >= Q.atlas - 0.1 && t < Q.cloth) for (const k of [stepAt(t), stepAt(t + 0.05)]) if (!FL[k]) FL[k] = await loadImage(A.flat(k).toBuffer('image/png')); PAT ||= await loadImage(here + 'build/atlas.png'); for (const [n, a] of ALL) { if (t < a - 0.1 || t > a + 6) continue; const i = clamp(Math.floor((t - a) * 30 + 1e-6), 0, (seq[n]?.length || 1) - 1), f = seq[n]?.[i]; if (f && !img.has(f)) { if (img.size > 4) img.delete(img.keys().next().value); img.set(f, await loadImage(f)); } } }
function real(c, t, n, a = Q[n]) { const i = clamp(Math.floor((t - a) * 30 + 1e-6), 0, (seq[n]?.length || 1) - 1), f = seq[n]?.[i], m = f && img.get(f); bg(c, '#222'); if (m) { c.drawImage(m, 0, 0, W, H); const g = n === 'cloth' ? 0.21 * (1 - slow(ramp(t, Q.cloth, Q.cloth + 0.9))) : 0; if (g > 0.002) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = g; c.drawImage(m, 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } } else text(c, n, 100, 200, { size: 90, fill: BONE }); }

/* End — the paper again, the whole name */
function end(c, t) {
  real(c, t, 'seal', Q.end); const u = t - Q.end; if (u > 1.2) { const h = 84, y = H - 64 - h, n = { size: 36, wg: 600, fill: INK }, bw = measure('NavTech', n) + 124, bx = (W - bw) / 2;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = '#F6F1E7'; c.fillRect(bx, y, bw, h); c.restore(); text(c, 'NavTech', bx + 96, y + 55, n); c.save(); c.translate(bx + 28, y + 25); c.scale(0.14, 0.14); c.fillStyle = INK; NT.forEach((p) => c.fill(p)); c.restore(); }
  const f = ramp(t, Q.dur - 0.5, Q.dur - 0.05); if (f > 0) { c.globalAlpha = f; bg(c, '#000'); c.globalAlpha = 1; }
}
const CUT = [[Q.type, (c, t) => real(c, t, 'type')], ...Object.entries(Q.crafts).map(([n, [a]]) => [a, (c, t) => craft(c, t, n)]), [Q.alphabet, (c, t) => { if (t < Q.alphabet + 0.37) real(c, t, 'wood', Q.crafts.wood[0]); S.alphabet(c, t - Q.alphabet, 2, lastMark); }], [Q.languages, (c, t) => S.letters(c, t - Q.languages, Q.typed, Q.speed)], [Q.table, (c, t) => S.table(c, t - Q.table, PAT)], [Q.peak, (c, t) => S.peak(c, t - Q.peak)], [Q.words, (c, t) => S.words(c, t - Q.words, [0.5, 1, 1.5])], [Q.title, (c, t) => S.title(c, t - Q.title, { type: Q.named.map((x) => x - Q.title), c: Q.stretch - Q.title })], [Q.strings, poem], [Q.atlas, atlas], ...['cloth', 'fold', 'phone'].map((n) => [Q[n], (c, t) => real(c, t, n)]), [Q.free, (c, t) => S.price(c, t - Q.free, PAT)], [Q.everyone, (c, t) => S.everyone(c, t - Q.everyone, Q.each)], [Q.end, end]];
export const cuts = CUT.map((k) => k[0]);
export function draw(c, t) { t = clamp(t, 0, DUR - 1e-4); let k = 0; while (k + 1 < CUT.length && t >= CUT[k + 1][0] - 1e-6) k++; c.save(); CUT[k][1](c, t); c.restore(); }
