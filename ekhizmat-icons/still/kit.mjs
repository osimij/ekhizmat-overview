/* Life event illustrations: the drawing kit.
   Simple full shapes, soft fresh colour, a few chosen details. Parts of one object differ by
   tone. Two objects that overlap are separated by a clean gap, so they read on any card. */

const f = n => +(+n).toFixed(1);

/* ---------- colour: OKLCH in, hex out ---------- */
export function hex([L, C, h]){
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
    .map(v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, '0')).join('');
}
/* five steps, 0 lightest; `turn` moves the hue as the colour deepens */
const ramp = (h, k = 1, turn = 0) => [[.945, .03], [.87, .066], [.785, .1], [.68, .118], [.53, .11]].map(([L, C], i) => [L, C * k, h + turn * (i - 2)]);
export const C = {
  coral: ramp(28, 1.05, -3), rose: ramp(8, .95, -3), apricot: ramp(64, 1.1, -7),
  butter: [[.965, .036, 88], [.925, .075, 86], [.875, .11, 82], [.8, .13, 74], [.66, .125, 62]], leaf: ramp(152, .85, 4),
  teal: ramp(192, .72, 5), sky: ramp(240, .82, 5), iris: ramp(276, .95, 3), plum: ramp(318, .8, -4),
  cream: [[.988, .006, 85], [.962, .014, 82], [.92, .024, 78], [.86, .034, 75], [.76, .042, 70]],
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

/* ---------- the picture ---------- */
export class Still {
  constructor(id){ this.id = id; this.n = 0; this.defs = []; this.out = []; }
  /* a colour step fades a little from the light above; pass [top, bottom] to choose both ends */
  paint(col, d, k = 1){
    const pair = Array.isArray(col[0]), [x0, y0, x1, y1] = box(d), id = `${this.id}${++this.n}`;
    const a = pair ? col[0] : [Math.min(.992, col[0] + .022 * k), col[1] * .94, col[2] + 2], b = pair ? col[1] : [col[0] - .03 * k, col[1] * 1.07, col[2] - 3];
    this.defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f((x0 + x1) / 2 - (y1 - y0) * .12)}" y1="${f(y0)}" x2="${f((x0 + x1) / 2 + (y1 - y0) * .12)}" y2="${f(y1)}"><stop stop-color="${hex(a)}"/><stop offset="1" stop-color="${hex(b)}"/></linearGradient>`);
    return `url(#${id})`;
  }
  put(d, col, k = 1){ this.out.push(`<path fill-rule="evenodd" fill="${k ? this.paint(col, d, k) : hex(col)}" d="${str(d)}"/>`); return this; }
  line(d, col, w, dash = ''){ this.out.push(`<path fill="none" stroke="${hex(col)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''} d="${str(d)}"/>`); return this; }
  inside(d, fn){ const id = `${this.id}${++this.n}`; this.defs.push(`<clipPath id="${id}"><path clip-rule="evenodd" d="${str(d)}"/></clipPath>`); this.out.push(`<g clip-path="url(#${id})">`); fn(); this.out.push('</g>'); return this; }
  /* cut a clean margin for an object about to be put in front of what is drawn so far */
  gap(d, w = 5){ const id = `${this.id}${++this.n}`;
    this.defs.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240"><path fill="#fff" d="M0 0H240V240H0Z"/><path fill="#000" stroke="#000" stroke-width="${2 * w}" stroke-linejoin="round" fill-rule="evenodd" d="${str(d)}"/></mask>`);
    this.out = [`<g mask="url(#${id})">${this.out.join('')}</g>`]; return this; }
  /* the same margin, only inside one region: for links that pass over and under */
  gapIn(region, d, w = 5){ const id = `${this.id}${++this.n}`;
    this.defs.push(`<clipPath id="${id}c"><path d="${str(region)}"/></clipPath><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240"><path fill="#fff" d="M0 0H240V240H0Z"/><path clip-path="url(#${id}c)" fill="#000" stroke="#000" stroke-width="${2 * w}" fill-rule="evenodd" d="${str(d)}"/></mask>`);
    this.out = [`<g mask="url(#${id})">${this.out.join('')}</g>`]; return this; }
  /* draw something on its own first, so cuts made inside do not touch what is behind it */
  apart(fn){ const was = this.out; this.out = []; fn(); this.out = [...was, ...this.out]; return this; }
  svg(){ return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none"><defs>${this.defs.join('')}</defs>${this.out.join('')}</svg>\n`; }
}
