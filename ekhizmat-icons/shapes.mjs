/* The drawing toolbox for pack 3 icons. Import everything from here.

   Each helper returns path data, so shapes of one tone can share a path. The fill rule is
   evenodd: a circle inside a circle in the SAME call is a hole; overlapping solids need
   separate calls.

   Tones     B(...d) dark   K(...d) light   W(...d) paper white
   Finish    settle optical size and centring
   Drawing   curve a silhouette through points   sym mirrors half of one   band a stem or hose along a line
   Blocks    C circle   E tilted ellipse   R rounded rect   R4 rect, one radius per corner
             pill round-ended bar   arc round-ended ring segment   poly polygon, continuous corners
   Marks     waveSeal state seal   star8Soft brand star   star5   gear   check   arrow
   Layout    group(transform, svg) moves or tilts finished paths */
import { f, C, E, pill, waveSeal, star8Soft, star5, B, K, W } from './icons3.mjs';
export { f, C, E, pill, waveSeal, star8Soft, star5, B, K, W };

export const group = (transform, svg) => `<g transform="${transform}">${svg}</g>`;
/* Settle a finished drawing on the grid: scale about the centre, then move by (dx, dy). For the optical size and centring at the end. */
export const settle = (s, dx, dy, svg) => group(`translate(${f(12 - 12 * s + dx)} ${f(12 - 12 * s + dy)}) scale(${s})`, svg);

/* A point on a circle. 0° points right, 90° points down. */
export const at = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];

/* A ring segment with round ends, running clockwise from a0 to a1. r is its middle radius. */
export const arc = (cx, cy, r, a0, a1, t) => {
  const h = t / 2, big = Math.abs(a1 - a0) > 180 ? 1 : 0;
  const p = (rr, a) => at(cx, cy, rr, a).map(f).join(' ');
  return `M${p(r + h, a0)}A${f(r + h)} ${f(r + h)} 0 ${big} 1 ${p(r + h, a1)}A${f(h)} ${f(h)} 0 0 1 ${p(r - h, a1)}` +
    `A${f(r - h)} ${f(r - h)} 0 ${big} 0 ${p(r - h, a0)}A${f(h)} ${f(h)} 0 0 1 ${p(r + h, a0)}z`;
};

/* A polygon with Apple's continuous corners: each corner eases in and out of its arc, so there is
   no visible joint where a straight side starts to bend. Points are [x, y] or [x, y, radius].
   smooth is the share of the corner spent easing (0 = plain arc, .6 = iOS). */
export const poly = (pts, r = 1, smooth = .6) => {
  const n = pts.length;
  return pts.map((c, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], rad = c[2] ?? r;
    const la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    const u = [(a[0] - c[0]) / la, (a[1] - c[1]) / la], v = [(b[0] - c[0]) / lb, (b[1] - c[1]) / lb];
    const turn = Math.PI - Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (rad <= 0 || turn < .01) return `${i ? 'L' : 'M'}${f(c[0])} ${f(c[1])}`;
    const room = Math.min(la, lb) / 2, R0 = Math.min(rad, room / Math.tan(turn / 2)), t = R0 * Math.tan(turn / 2);
    const ease = Math.max(0, Math.min(smooth, room / t - 1)), alpha = turn * ease / 2;
    const sweep = u[0] * v[1] - u[1] * v[0] < 0 ? 1 : 0;
    // along one side, measured from the corner: start of the easing, its two handles, start of the arc
    const q = t - R0 * Math.tan(alpha / 2), start = t * (1 + ease), h1 = start - (start - q) * 2 / 3;
    const side = w => {
      const other = w === u ? v : u, dot = w[0] * other[0] + w[1] * other[1];
      const nx = other[0] - dot * w[0], ny = other[1] - dot * w[1], nl = Math.hypot(nx, ny);
      const along = t - R0 * Math.sin(alpha), up = R0 * (1 - Math.cos(alpha));
      const P = (d, e = 0) => `${f(c[0] + w[0] * d + nx / nl * e)} ${f(c[1] + w[1] * d + ny / nl * e)}`;
      return { start: P(start), h1: P(h1), h2: P(q), arc: P(along, up) };
    };
    const A = side(u), Z = side(v);
    return `${i ? 'L' : 'M'}${A.start}C${A.h1} ${A.h2} ${A.arc}A${f(R0)} ${f(R0)} 0 0 ${sweep} ${Z.arc}C${Z.h2} ${Z.h1} ${Z.start}`;
  }).join('') + 'z';
};

/* Rounded rectangles, with the same continuous corners. R4 takes top-left, top-right, bottom-right, bottom-left. */
export const R4 = (x, y, w, h, tl, tr, br, bl) => poly([[x, y, tl], [x + w, y, tr], [x + w, y + h, br], [x, y + h, bl]]);
export const R = (x, y, w, h, r = 0) => r >= Math.min(w, h) / 2 - .01
  ? (w >= h ? pill(x + h / 2, y + h / 2, x + w - h / 2 + .001, y + h / 2, h) : pill(x + w / 2, y + w / 2, x + w / 2, y + h - w / 2, w))
  : R4(x, y, w, h, r, r, r, r);

/* Draw a silhouette through a few points, the way a hand would: Hobby's spline (METAFONT) finds the
   calmest curve through them, with no flat spots and no joints. This is the main drawing tool.
     [x, y]      the curve flows through
     [x, y, r]   a corner, softened over a length r (0 = sharp). Two corners in a row give a straight side
   sym(points, cx) mirrors a left half, listed from the top down, into a whole. */
export const curve = pts => {
  const n = pts.length, isC = p => p.length > 2, first = pts.findIndex(isC), segs = [];
  if (first < 0) segs.push(...hobby(pts, true));
  else for (let i = 0; i < n;) {
    const run = [pts[(first + i) % n]];
    do { i++; run.push(pts[(first + i) % n]); } while (!isC(pts[(first + i) % n]));
    const part = hobby(run, false); part[0].r = run[0][2]; segs.push(...part);
  }
  const m = segs.length, cut = segs.map(s => ({ ...s }));
  // soften the corners: trim both sides by r and bridge them with a curve that keeps their directions
  const len = s => { let L = 0, p = s.p[0]; for (let i = 1; i <= 16; i++) { const q = bez(s.p, i / 16); L += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return L; };
  const L = segs.map(len);
  segs.forEach((s, i) => { if (!s.r) return; const j = (i + m - 1) % m, r = Math.min(s.r, L[i] * .48, L[j] * .48);
    cut[i].t0 = r / L[i]; cut[j].t1 = 1 - r / L[j]; cut[i].join = r; });
  let d = '';
  cut.forEach((s, i) => {
    const p = part(s.p, s.t0 ?? 0, s.t1 ?? 1); s.out = p;
    if (!i) d += `M${f(p[0][0])} ${f(p[0][1])}`;
    d += seg(p);
    const nx = cut[(i + 1) % m];
    if (nx.join) {
      const q = part(nx.p, nx.t0, nx.t1 ?? 1), h = nx.join * .62;
      const a = unit(p[2], p[3], p[0]), b = unit(q[1], q[0], q[3]);
      d += seg([p[3], [p[3][0] + a[0] * h, p[3][1] + a[1] * h], [q[0][0] + b[0] * h, q[0][1] + b[1] * h], q[0]]);
    }
  });
  return d + 'z';
};
export const sym = (left, cx = 12) => {
  const right = left.map(([x, ...rest]) => [2 * cx - x, ...rest]).reverse();
  const on = p => Math.abs(p[0] - cx) < .001;
  return [...left, ...right.slice(on(left.at(-1)) ? 1 : 0, on(left[0]) ? -1 : undefined)];
};
/* A band that follows a line through a few points: a stem, a hose, a pen stroke. It can taper from t0 to t1.
   The ends are round and reach half a thickness past the points; round = false cuts them square, to run into another piece. */
export const band = (pts, t0, t1 = t0, round = true) => {
  if (pts.length === 2) { // a straight strut: true sides, no swelling
    const [[x0, y0], [x1, y1]] = pts, l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, a = t0 / 2, b = t1 / 2, e = round ? 1 : 0;
    return poly([[x0 - ux * a * e - uy * a, y0 - uy * a * e + ux * a, a * e], [x0 - ux * a * e + uy * a, y0 - uy * a * e - ux * a, a * e],
      [x1 + ux * b * e + uy * b, y1 + uy * b * e - ux * b, b * e], [x1 + ux * b * e - uy * b, y1 + uy * b * e + ux * b, b * e]], 0, 0);
  }
  const segs = hobby(pts, false), left = [], right = [], n = segs.length, tips = [];
  segs.forEach((s, i) => { for (const t of i === n - 1 ? [0, .5, 1] : [0, .5]) {
    const p = bez(s.p, t), a = bez(s.p, Math.max(0, t - .01)), b = bez(s.p, Math.min(1, t + .01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const w = (t0 + (t1 - t0) * (i + t) / n) / 2, dx = (b[0] - a[0]) / l * w, dy = (b[1] - a[1]) / l * w;
    left.push([p[0] - dy, p[1] + dx]); right.unshift([p[0] + dy, p[1] - dx]);
    if (!i && !t) tips.push([p[0] - dx, p[1] - dy]); if (t === 1) tips.push([p[0] + dx, p[1] + dy]); } });
  if (round) return curve([tips[0], ...left, tips[1], ...right]);
  for (const p of [left[0], left.at(-1), right[0], right.at(-1)]) p.push(0);
  return curve([...left, ...right]);
};
const unit = (from, to, fallback) => { let x = to[0] - from[0], y = to[1] - from[1]; if (Math.hypot(x, y) < 1e-6) { x = to[0] - fallback[0]; y = to[1] - fallback[1]; } const l = Math.hypot(x, y); return [x / l, y / l]; };
const seg = p => `C${p.slice(1).map(q => q.map(f).join(' ')).join(' ')}`;
const mixp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const bez = (p, t) => { const a = mixp(p[0], p[1], t), b = mixp(p[1], p[2], t), c = mixp(p[2], p[3], t); return mixp(mixp(a, b, t), mixp(b, c, t), t); };
const split = (p, t) => { const a = mixp(p[0], p[1], t), b = mixp(p[1], p[2], t), c = mixp(p[2], p[3], t), d = mixp(a, b, t), e = mixp(b, c, t), m = mixp(d, e, t); return [[p[0], a, d, m], [m, e, c, p[3]]]; };
const part = (p, t0, t1) => { let q = p; if (t1 < 1) q = split(q, t1)[0]; if (t0 > 0) q = split(q, t0 / t1)[1]; return q; };
/* Hobby's algorithm, tension 1, curl 1 at the ends of an open run */
function hobby(z, closed) {
  const N = closed ? z.length : z.length - 1, norm = a => Math.atan2(Math.sin(a), Math.cos(a)), Z = i => z[(i + z.length) % z.length];
  const d = [], ang = [];
  for (let k = 0; k < N; k++) { const a = Z(k), b = Z(k + 1); d.push(Math.hypot(b[0] - a[0], b[1] - a[1])); ang.push(Math.atan2(b[1] - a[1], b[0] - a[0])); }
  const size = closed ? N : N + 1, at_ = k => (k + size) % size, psi = k => closed ? norm(ang[at_(k)] - ang[at_(k - 1)]) : (k <= 0 || k >= N ? 0 : norm(ang[k] - ang[k - 1]));
  const M = Array.from({ length: size }, () => Array(size + 1).fill(0));
  for (let k = 0; k < size; k++) {
    if (!closed && k === 0) { M[0][0] = 1; M[0][1] = 1; M[0][size] = -psi(1); continue; }
    if (!closed && k === N) { M[N][N - 1] = 1; M[N][N] = 1; continue; }
    const p = d[at_(k - 1) % N], q = d[k % N];
    M[k][at_(k - 1)] += 1 / p; M[k][k] += 2 / p + 2 / q; M[k][at_(k + 1)] += 1 / q;
    M[k][size] = -2 * psi(k) / p - psi(closed ? at_(k + 1) : k + 1) / q;
  }
  for (let i = 0; i < size; i++) {
    let best = i; for (let j = i + 1; j < size; j++) if (Math.abs(M[j][i]) > Math.abs(M[best][i])) best = j;
    [M[i], M[best]] = [M[best], M[i]];
    if (Math.abs(M[i][i]) < 1e-12) { M[i][i] = 1; M[i][size] = 0; }
    for (let j = 0; j < size; j++) if (j !== i) { const g = M[j][i] / M[i][i]; if (g) for (let c = i; c <= size; c++) M[j][c] -= g * M[i][c]; }
  }
  const th = M.map((row, i) => row[size] / row[i]);
  const rho = (a, b) => (2 + Math.SQRT2 * (Math.sin(a) - Math.sin(b) / 16) * (Math.sin(b) - Math.sin(a) / 16) * (Math.cos(a) - Math.cos(b))) / (3 * (1 + (Math.sqrt(5) - 1) / 2 * Math.cos(a) + (3 - Math.sqrt(5)) / 2 * Math.cos(b)));
  return d.map((len, k) => {
    const a = Z(k), b = Z(k + 1), t = th[k], phi = -psi(closed ? at_(k + 1) : k + 1) - th[closed ? at_(k + 1) : k + 1];
    const u = len * rho(t, phi), v = len * rho(phi, t);
    return { p: [[a[0], a[1]], [a[0] + u * Math.cos(ang[k] + t), a[1] + u * Math.sin(ang[k] + t)], [b[0] - v * Math.cos(ang[k] - phi), b[1] - v * Math.sin(ang[k] - phi)], [b[0], b[1]]] };
  });
}

/* A gear with flat, softened teeth. Add a circle in the same call for the axle hole. */
export const gear = (cx, cy, ro, ri, teeth = 8, soft = .45) => {
  const step = 360 / teeth, pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step - 90;
    pts.push(at(cx, cy, ri, a - step * .33), at(cx, cy, ro, a - step * .2), at(cx, cy, ro, a + step * .2), at(cx, cy, ri, a + step * .33));
  }
  return poly(pts, soft);
};

/* The set's tick, centred on (cx, cy). Two pills overlap at the elbow, so it is a finished
   piece in one tone rather than path data. */
export const check = (cx, cy, s = 1, tone = W) =>
  tone(poly([[cx - 4.15 * s, cy + .2 * s], [cx - 2.65 * s, cy - 1.3 * s], [cx - .95 * s, cy + .4 * s], [cx + 2.75 * s, cy - 3.3 * s],
    [cx + 4.25 * s, cy - 1.8 * s], [cx - .95 * s, cy + 3.4 * s]], .85 * s));

/* A chunky arrow of length len pointing right from (x, y); deg turns it around its middle. */
export const arrow = (cx, cy, len, t, deg = 0) => {
  const h = t / 2, w = t * 1.55, k = t * 1.7, L = len / 2;
  const a = deg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const turn = ([x, y, r]) => [cx + x * ca - y * sa, cy + x * sa + y * ca, r];
  return poly([[-L, -h, h], [L - k, -h, .1], [L - k, -w, t * .4], [L, 0, t * .4], [L - k, w, t * .4], [L - k, h, .1], [-L, h, h]].map(turn));
};
