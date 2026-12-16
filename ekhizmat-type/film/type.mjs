// NavJovid as live geometry: every letter can sit at its own width and weight.
import { readFileSync } from 'node:fs';
import { Path2D } from '@napi-rs/canvas';
const F = JSON.parse(readFileSync(new URL('./build/font.json', import.meta.url)));
export const M = F.m, ORDER = F.order, GLYPHS = F.glyphs;
export const gname = (ch) => F.cmap[ch] || '.notdef';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Weights of the nine masters at (wd, wg): bilinear inside each quadrant, as gvar does it.
function mix(wd, wg) {
  wd = clamp(wd, 75, 125); wg = clamp(wg, 300, 800);
  const wi = wd < 100 ? 0 : 1, gi = wg < 400 ? 0 : 1;
  const u = wd < 100 ? (wd - 75) / 25 : (wd - 100) / 25;
  const v = wg < 400 ? (wg - 300) / 100 : (wg - 400) / 400;
  return [[wi * 3 + gi, (1 - u) * (1 - v)], [wi * 3 + gi + 1, (1 - u) * v], [(wi + 1) * 3 + gi, u * (1 - v)], [(wi + 1) * 3 + gi + 1, u * v]];
}
const blend = (arr, m) => arr[m[0][0]] * m[0][1] + arr[m[1][0]] * m[1][1] + arr[m[2][0]] * m[2][1] + arr[m[3][0]] * m[3][1];

export const advance = (name, wd, wg) => blend(F.glyphs[name].a, mix(wd, wg));
export function kern(a, b, wd, wg) { const k = F.kern[a + b]; return k ? blend(k, mix(wd, wg)) : 0; }

export function points(name, wd, wg) {
  const g = F.glyphs[name], m = mix(wd, wg), n = g.f.length, out = [];
  for (let c = 0, i = 0; c < g.e.length; c++) {
    const pts = [];
    for (; i <= g.e[c]; i++) pts.push({ x: blend2(g, m, i * 2), y: -blend2(g, m, i * 2 + 1), on: g.f[i] === '1' });
    if (pts.length > 1) out.push(pts);
  }
  return out;
}
const blend2 = (g, m, k) => g.p[m[0][0]][k] * m[0][1] + g.p[m[1][0]][k] * m[1][1] + g.p[m[2][0]][k] * m[2][1] + g.p[m[3][0]][k] * m[3][1];

// TrueType quadratics, y down, in font units.
export function trace(path, contours) {
  for (const p of contours) {
    const n = p.length; let s = p.findIndex((q) => q.on), start;
    if (s < 0) { s = 0; start = { x: (p[0].x + p[n - 1].x) / 2, y: (p[0].y + p[n - 1].y) / 2 }; s = -1; } else start = p[s];
    path.moveTo(start.x, start.y);
    for (let k = 1; k <= n; k++) {
      const a = p[(s + k + n) % n], b = p[(s + k + 1 + n) % n];
      if (a.on) { path.lineTo(a.x, a.y); continue; }
      const e = k === n ? start : b.on ? b : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      path.quadraticCurveTo(a.x, a.y, e.x, e.y);
      if (k < n && b.on) k++;
    }
    path.closePath();
  }
  return path;
}
const cache = new Map();
export function glyphPath(name, wd, wg) {
  const a = Math.round(clamp(wd, 75, 125) * 10), b = Math.round(clamp(wg, 300, 800));
  const key = name + a + '|' + b; let p = cache.get(key);
  if (!p) { if (cache.size > 30000) cache.clear(); p = trace(new Path2D(), points(name, a / 10, b)); cache.set(key, p); }
  return p;
}

// Lay a line out. wd / wg may be numbers or (i, n) => number. Units: px at `size`.
export function line(str, { size = 100, wd = 100, wg = 500, tr = 0, tnum = false } = {}) {
  const chars = [...str], n = chars.length, s = size / 1000, items = []; let x = 0;
  for (let i = 0; i < n; i++) {
    const W = typeof wd === 'function' ? wd(i, n) : wd, G = typeof wg === 'function' ? wg(i, n) : wg;
    let name = gname(chars[i]); if (tnum && F.tnum[name]) name = F.tnum[name];
    const k = i < n - 1 && !tnum ? kern(chars[i], chars[i + 1], W, G) : 0;
    const a = advance(name, W, G) * s;
    items.push({ ch: chars[i], name, i, n, x, adv: a, wd: W, wg: G });
    x += a + k * s + tr * size;
  }
  return { items, width: x - tr * size, size, s };
}
export const measure = (str, o) => line(str, o).width;

// Draw a line. each(it) may return {dx, dy, sx, sy, rot, fill, hide}.
export function text(ctx, str, x, y, o = {}) {
  const L = typeof str === 'string' ? line(str, o) : str;
  const x0 = x - (o.align === 'center' ? L.width / 2 : o.align === 'right' ? L.width : 0);
  for (const it of L.items) {
    if (it.ch === ' ') continue;
    const e = o.each ? o.each(it) || {} : {}; if (e.hide) continue;
    ctx.save();
    ctx.translate(x0 + it.x + (e.dx || 0), y + (e.dy || 0));
    if (e.rot) { ctx.translate(it.adv / 2, -L.size * 0.35); ctx.rotate(e.rot); ctx.translate(-it.adv / 2, L.size * 0.35); }
    ctx.scale(L.s * (e.sx ?? 1), L.s * (e.sy ?? 1));
    ctx.fillStyle = e.fill || o.fill || '#000';
    ctx.fill(glyphPath(it.name, it.wd, it.wg));
    ctx.restore();
  }
  return L;
}
