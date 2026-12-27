/* Абр: the drawing engine for the life-event still lifes.
   A form is a clean silhouette. Its light and shade are dyes that meet the way they
   meet in adras silk: along the warp, thread by thread, never as a gradient or an outline.
   Every form in a picture shares one warp (vertical threads on one grid), whatever its angle.
   Paths are arrays of absolute commands so they can be turned without turning the threads. */

export const W = 2.5;            // thread width on the 240 grid
const f = n => +(+n).toFixed(1);

/* ---------- dyes: deep, main, light, pale ---------- */
export const DYE = {
  /* Each dye turns in hue as it deepens, the way a second bath does: never one colour made darker. */
  anor:   { d:'#7d1236', m:'#cb2a40', l:'#f0654f', p:'#ffb99f' }, // pomegranate
  gul:    { d:'#b0265f', m:'#ea5c83', l:'#ff9b97', p:'#ffd2c4' }, // rose
  zafar:  { d:'#d8571f', m:'#f5991d', l:'#ffc943', p:'#ffeeb0' }, // saffron
  barg:   { d:'#0c504c', m:'#1f8b5e', l:'#86bd55', p:'#d9eca0' }, // leaf
  firuza: { d:'#0e4d80', m:'#168fa8', l:'#5bcbbd', p:'#c3f0d8' }, // turquoise
  nil:    { d:'#2a2780', m:'#2d5ccd', l:'#5aa5ec', p:'#bfe3fa' }, // indigo
  tut:    { d:'#42207a', m:'#7f47b9', l:'#c184dc', p:'#efcef0' }, // mulberry
  chor:   { d:'#542a1d', m:'#9b5732', l:'#d89558', p:'#f5d2a0' }, // walnut
  silk:   { d:'#e2ba92', m:'#f2dbbb', l:'#fcf2df', p:'#fffcf5' }, // undyed silk
};

/* ---------- paths ---------- */
export function P(str){
  const tok = str.match(/[MLHVCQZ]|-?\d*\.?\d+/g), out = [];
  let i = 0, c = '', x = 0, y = 0;
  const n = () => +tok[i++];
  while (i < tok.length){
    if (/[A-Z]/.test(tok[i])) c = tok[i++];
    if (c === 'M'){ x = n(); y = n(); out.push(['M', x, y]); c = 'L'; }
    else if (c === 'L'){ x = n(); y = n(); out.push(['L', x, y]); }
    else if (c === 'H'){ x = n(); out.push(['L', x, y]); }
    else if (c === 'V'){ y = n(); out.push(['L', x, y]); }
    else if (c === 'C'){ const a = [n(), n(), n(), n(), n(), n()]; [x, y] = a.slice(4); out.push(['C', ...a]); }
    else if (c === 'Q'){ const a = [n(), n(), n(), n()]; [x, y] = a.slice(2); out.push(['Q', ...a]); }
    else if (c === 'Z') out.push(['Z']);
  }
  return out;
}
export const map = (d, fn) => d.map(([c, ...a]) => { const o = [c]; for (let i = 0; i < a.length; i += 2) o.push(...fn(a[i], a[i + 1])); return o; });
export const mv = (d, dx, dy) => map(d, (x, y) => [x + dx, y + dy]);
export const rot = (d, deg, cx, cy) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return map(d, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
export const flip = (d, cx) => map(d, (x, y) => [2 * cx - x, y]);
export const scl = (d, k, cx, cy, ky = k) => map(d, (x, y) => [cx + (x - cx) * k, cy + (y - cy) * ky]);
export const str = d => d.map(([c, ...a]) => c + a.map(f).join(' ')).join('');
export const box = d => { let a = [1e9, 1e9, -1e9, -1e9]; for (const [, ...p] of d) for (let i = 0; i < p.length; i += 2) a = [Math.min(a[0], p[i]), Math.min(a[1], p[i + 1]), Math.max(a[2], p[i]), Math.max(a[3], p[i + 1])]; return a; };

export function ell(cx, cy, rx, ry = rx){
  const k = .5523;
  return [['M', cx - rx, cy], ['C', cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry], ['C', cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy],
    ['C', cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry], ['C', cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy], ['Z']];
}
/* continuous corners, as everywhere in the portal */
export function rr(x, y, w, h, r){
  const [a, b, c, d] = (Array.isArray(r) ? r : [r, r, r, r]);
  const lim = Math.min(w, h) / 2, s = q => Math.min(q * 1.28, Math.max(lim, q)), k = q => q * .34;
  const X = x + w, Y = y + h;
  return [['M', x + s(a), y], ['L', X - s(b), y], ['C', X - k(b), y, X, y + k(b), X, y + s(b)], ['L', X, Y - s(c)], ['C', X, Y - k(c), X - k(c), Y, X - s(c), Y],
    ['L', x + s(d), Y], ['C', x + k(d), Y, x, Y - k(d), x, Y - s(d)], ['L', x, y + s(a)], ['C', x, y + k(a), x + k(a), y, x + s(a), y], ['Z']];
}
/* polygon with softened corners */
export function poly(pts, r = 4){
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const q = Array.isArray(p[2]) ? p[2] : null, rad = p[2] ?? r;
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const to = (t, lim) => { const dx = t[0] - p[0], dy = t[1] - p[1], L = Math.hypot(dx, dy), m = Math.min(lim, L / 2); return [p[0] + dx / L * m, p[1] + dy / L * m]; };
    const s = to(a, rad), e = to(b, rad);
    out.push([i ? 'L' : 'M', ...s], ['Q', p[0], p[1], ...e]);
  });
  out.push(['Z']); return out;
}
/* smooth closed or open curve through points */
export function curve(pts, closed = true, t = .5){
  const n = pts.length, g = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const out = [['M', ...pts[0]]], m = closed ? n : n - 1;
  for (let i = 0; i < m; i++){
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = t / 3 * 1;
    out.push(['C', b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]]);
  }
  if (closed) out.push(['Z']); return out;
}
/* a band of changing width along a path (handles, stems, straps) */
export function band(d, w, cap = true){
  const S = []; let x = 0, y = 0;
  for (const [c, ...a] of d){
    if (c === 'M'){ [x, y] = a; S.push([x, y]); }
    else { const p = c === 'L' ? [[x, y], [a[0], a[1]]] : c === 'Q' ? [[x, y], [a[0], a[1]], [a[2], a[3]]] : [[x, y], [a[0], a[1]], [a[2], a[3]], [a[4], a[5]]];
      const N = c === 'L' ? 2 : 14;
      for (let i = 1; i <= N; i++){ let q = p; const t = i / N; while (q.length > 1) q = q.slice(1).map((v, j) => [q[j][0] + (v[0] - q[j][0]) * t, q[j][1] + (v[1] - q[j][1]) * t]); S.push(q[0]); }
      [x, y] = S[S.length - 1]; }
  }
  const n = S.length, wf = typeof w === 'function' ? w : () => w, L = [], R = [];
  S.forEach((p, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = wf(i / (n - 1)) / 2; L.push([p[0] - dy / l * h, p[1] + dx / l * h]); R.push([p[0] + dy / l * h, p[1] - dx / l * h]); });
  R.reverse();
  const arc = (from, to, c) => { const h = Math.hypot(from[0] - to[0], from[1] - to[1]) / 2, k = 1.33; const nx = -(to[1] - from[1]) / (2 * h || 1), ny = (to[0] - from[0]) / (2 * h || 1), s = ((from[0] + nx - c[0]) ** 2 + (from[1] + ny - c[1]) ** 2) > ((from[0] - nx - c[0]) ** 2 + (from[1] - ny - c[1]) ** 2) ? 1 : -1; return ['C', from[0] + nx * s * h * k, from[1] + ny * s * h * k, to[0] + nx * s * h * k, to[1] + ny * s * h * k, ...to]; };
  const out = [['M', ...L[0]], ...L.slice(1).map(p => ['L', ...p])];
  out.push(cap ? arc(L[n - 1], R[0], S[Math.max(0, n - 3)]) : ['L', ...R[0]]);
  out.push(...R.slice(1).map(p => ['L', ...p]));
  out.push(cap ? arc(R[n - 1], L[0], S[Math.min(n - 1, 2)]) : ['Z'], ['Z']);
  return out;
}
export const ring = (cx, cy, r, w, ry = r) => [...ell(cx, cy, r, ry), ...ell(cx, cy, r - w, ry - w)];

/* ---------- the loom ---------- */
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fn = y => typeof y === 'function' ? y : () => y;

export class Scene {
  constructor(id){ this.id = id; this.r = rng(hash(id)); this.n = 0; this.defs = []; this.out = []; }
  /* threads are dyed in bundles: neighbours reach about as far as each other */
  bundle(){ const v = Array.from({ length: 40 }, (_, i) => i % 2 ? .55 + .45 * this.r() : .4 * this.r()); return k => { const q = ((k / 3.4) % 39 + 39) % 39, i = Math.floor(q), t = q - i, s = t * t * (3 - 2 * t); return v[i] + (v[i + 1] - v[i]) * s; }; }
  edge(x0, x1, y, amp, up){
    const g = this.bundle(), Y = fn(y), pts = [], a = Math.floor(x0 / W), b = Math.ceil(x1 / W);
    for (let k = a; k < b; k++){
      const x = k * W, c = x + W / 2, reach = amp * (.12 + .88 * (.74 * g(k) + .26 * this.r()));
      pts.push([x, Y(x) + up * amp * .16 * this.r()], [c - W * .17, Y(c) - up * reach], [c + W * .17, Y(c) - up * reach]);
    }
    pts.push([b * W, Y(b * W)]); return pts;
  }
  /* dye below (or above) a line */
  dye(b, { c, y, amp = 30, from = 'below', o }){
    const up = from === 'below' ? 1 : -1, e = this.edge(b[0], b[2], y, amp, up), end = up > 0 ? b[3] + 2 : b[1] - 2;
    return `<path fill="${c}"${o ? ` fill-opacity="${o}"` : ''} d="${str([['M', e[0][0], end], ...e.map(p => ['L', ...p]), ['L', e[e.length - 1][0], end], ['Z']])}"/>`;
  }
  /* a dyed spot: feathered at both ends of every thread */
  spot({ c, x, y, rx, ry, amp = 8, shape = 'oval' }){
    const h = shape === 'diamond' ? t => 1 - Math.abs(t) : shape === 'bar' ? () => 1 : t => Math.sqrt(Math.max(0, 1 - t * t));
    const H = q => ry * h(Math.max(-1, Math.min(1, (q - x) / rx)));
    const x0 = Math.round((x - rx) / W) * W, x1 = Math.round((x + rx) / W) * W;
    const t = this.edge(x0, x1, q => y - H(q), amp, 1), u = this.edge(x0, x1, q => y + H(q), amp, -1).reverse();
    return `<path fill="${c}" d="${str([['M', ...t[0]], ...t.slice(1).map(p => ['L', ...p]), ...u.map(p => ['L', ...p]), ['Z']])}"/>`;
  }
  /* a silhouette, its dye, and what is dyed into it. A layer can itself be a form (`inside`). */
  inside(d, base, layers = []){
    if (!layers.length) return `<path fill="${base}" fill-rule="evenodd" d="${str(d)}"/>`;
    const b = box(d), id = `${this.id}-${++this.n}`;
    this.defs.push(`<clipPath id="${id}"><path clip-rule="evenodd" d="${str(d)}"/></clipPath>`);
    this.cloth = (base === 'none' ? '' : `<path fill="${base}" d="M${f(b[0] - 1)} ${f(b[1] - 1)}H${f(b[2] + 1)}V${f(b[3] + 1)}H${f(b[0] - 1)}Z"/>`)
      + layers.map(l => typeof l === 'string' ? l : l.rx ? this.spot(l) : this.dye(b, l)).join('');
    return `<g clip-path="url(#${id})">${this.cloth}</g>`;
  }
  form(d, base, layers){ this.out.push(this.inside(d, base, layers)); return this; }
  /* the same cloth through another window: where one ring passes over another */
  again(d, cloth){ const id = `${this.id}-${++this.n}`; this.defs.push(`<clipPath id="${id}"><path d="${str(d)}"/></clipPath>`); this.out.push(`<g clip-path="url(#${id})">${cloth}</g>`); return this; }
  svg(){ return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs>${this.defs.join('')}</defs>${this.out.join('')}</svg>\n`; }
}
