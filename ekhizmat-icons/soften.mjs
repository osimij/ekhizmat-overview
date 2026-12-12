/* Soften: takes a clean path and returns the same shape with every corner
   gently rounded, the way a paper cut-out has no hard points. Straight sides
   stay straight and circles stay round.

   The result is a plain path (no SVG filter), so it imports into Figma as a
   vector and looks the same everywhere.

   soften(d, opts) → d     every subpath must be closed */
const f = n => +(+n).toFixed(2);

/* ---------- path → polylines ---------- */
function arcPoints(x1, y1, rx, ry, phi, fa, fs, x2, y2, step) {
  if (!rx || !ry) return [[x2, y2]];
  rx = Math.abs(rx); ry = Math.abs(ry);
  const p = phi * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, x1p = cp * dx + sp * dy, y1p = -sp * dx + cp * dy;
  const lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const co = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI; else if (fs && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(2, Math.ceil(Math.abs(dt) * Math.max(rx, ry) / step)), out = [];
  for (let i = 1; i <= n; i++) {
    const t = t1 + dt * i / n, ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    out.push([cp * ex - sp * ey + cx, sp * ex + cp * ey + cy]);
  }
  return out;
}
export function flatten(d, step = .06) {
  const tok = d.match(/[MmLlHhVvCcSsQqTtAaZz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g) || [];
  const subs = []; let cur = null, x = 0, y = 0, sx = 0, sy = 0, i = 0, cmd = '', px = 0, py = 0, prev = '';
  const num = () => +tok[i++];
  const curve = (pts, fn) => { const len = pts.reduce((s, p, k) => k ? s + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0, 0), n = Math.max(2, Math.ceil(len / step)); for (let k = 1; k <= n; k++) cur.push(fn(k / n)); };
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++];
    const up = cmd.toUpperCase(), rel = cmd !== up, ox = rel ? x : 0, oy = rel ? y : 0;
    if (up === 'Z') { if (cur) { subs.push(cur); cur = null; } x = sx; y = sy; prev = up; continue; }
    if (up === 'M') { if (cur) subs.push(cur); x = sx = ox + num(); y = sy = oy + num(); cur = [[x, y]]; cmd = rel ? 'l' : 'L'; prev = 'M'; continue; }
    if (up === 'L') { x = ox + num(); y = oy + num(); cur.push([x, y]); }
    else if (up === 'H') { x = ox + num(); cur.push([x, y]); }
    else if (up === 'V') { y = oy + num(); cur.push([x, y]); }
    else if (up === 'C' || up === 'S') {
      let x1, y1;
      if (up === 'C') { x1 = ox + num(); y1 = oy + num(); } else { x1 = /[CS]/.test(prev) ? 2 * x - px : x; y1 = /[CS]/.test(prev) ? 2 * y - py : y; }
      const x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num(), x0 = x, y0 = y;
      curve([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], t => { const u = 1 - t; return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]; });
      px = x2; py = y2; x = x3; y = y3;
    } else if (up === 'Q' || up === 'T') {
      let x1, y1;
      if (up === 'Q') { x1 = ox + num(); y1 = oy + num(); } else { x1 = /[QT]/.test(prev) ? 2 * x - px : x; y1 = /[QT]/.test(prev) ? 2 * y - py : y; }
      const x2 = ox + num(), y2 = oy + num(), x0 = x, y0 = y;
      curve([[x0, y0], [x1, y1], [x2, y2]], t => { const u = 1 - t; return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2]; });
      px = x1; py = y1; x = x2; y = y2;
    } else if (up === 'A') {
      const rx = num(), ry = num(), phi = num(), fa = num(), fs = num(), x2 = ox + num(), y2 = oy + num();
      cur.push(...arcPoints(x, y, rx, ry, phi, fa, fs, x2, y2, step)); x = x2; y = y2;
    } else throw new Error('handcut: unknown command ' + cmd);
    prev = up;
  }
  if (cur) subs.push(cur);
  return subs;
}

/* ---------- closed polyline tools ---------- */
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const perimeter = p => p.reduce((s, q, i) => s + dist(q, p[(i + 1) % p.length]), 0);
function resample(p, ds) {
  const P = perimeter(p), n = Math.max(12, Math.round(P / ds)), out = [], seg = P / n;
  let i = 0, acc = 0, a = p[0], b = p[1 % p.length], l = dist(a, b);
  for (let k = 0; k < n; k++) {
    const t = k * seg;
    while (acc + l < t && i < p.length - 1) { acc += l; i++; a = p[i]; b = p[(i + 1) % p.length]; l = dist(a, b); }
    const u = l ? (t - acc) / l : 0;
    out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  return out;
}
function smooth(p, sigma, ds) {
  const r = Math.ceil(3 * sigma / ds), w = [], n = p.length; let sum = 0;
  for (let k = -r; k <= r; k++) { const v = Math.exp(-((k * ds) ** 2) / (2 * sigma * sigma)); w.push(v); sum += v; }
  return p.map((_, i) => { let x = 0, y = 0; for (let k = -r; k <= r; k++) { const q = p[((i + k) % n + n) % n], v = w[k + r] / sum; x += q[0] * v; y += q[1] * v; } return [x, y]; });
}
/* Dense closed outline → a few cubic curves. Each curve leaves its ends along
   the outline's own direction and is stretched as far as it stays within eps. */
function fit(r, P, eps) {
  const N = r.length, h = P / N, at = i => r[(i % N + N) % N];
  const tan = i => { const a = at(i - 2), b = at(i + 2), l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const curve = (i, j) => { const a = at(i), b = at(j), ta = tan(i), tb = tan(j), l = (j - i) * h / 3; return [a, [a[0] + ta[0] * l, a[1] + ta[1] * l], [b[0] - tb[0] * l, b[1] - tb[1] * l], b]; };
  const ok = (i, j) => {
    const [a, c1, c2, b] = curve(i, j);
    for (let k = i + 1; k < j; k++) {
      const t = (k - i) / (j - i), u = 1 - t, q = at(k);
      const x = u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], y = u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1];
      if (Math.hypot(x - q[0], y - q[1]) > eps) return false;
    }
    return true;
  };
  const max = Math.max(2, Math.round(7 / h)), out = [];
  for (let i = 0; i < N;) {
    let lo = i + 1, hi = Math.min(N, i + max);
    while (lo < hi) { const mid = lo + hi + 1 >> 1; if (ok(i, mid)) lo = mid; else hi = mid - 1; }
    out.push(curve(i, lo)); i = lo;
  }
  return out;
}
/* ---------- the pass ---------- */
export function soften(d, { soft = .24, eps = .015 } = {}) {
  return flatten(d).map(sub => {
    if (dist(sub[0], sub[sub.length - 1]) < 1e-6) sub = sub.slice(0, -1);
    let p = resample(sub, .08);
    const P = perimeter(p);
    /* small pieces are rounded less, so a dot stays a dot */
    p = smooth(p, soft * Math.max(.45, Math.min(1, P / 22)), P / p.length);
    const segs = fit(p, P, eps);
    let out = `M${f(segs[0][0][0])} ${f(segs[0][0][1])}`;
    for (const [, c1, c2, e] of segs) out += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(e[0])} ${f(e[1])}`;
    return out + 'z';
  }).join('');
}
