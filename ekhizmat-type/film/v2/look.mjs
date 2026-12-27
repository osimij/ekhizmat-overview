import { Path2D, createCanvas } from '@napi-rs/canvas';
import { glyphPath, gname, advance, points, line, text, measure, M } from '../type.mjs';
export { glyphPath, gname, advance, points, line, text, measure, M };
export const W = 1920, H = 1080, INK = '#0B0A0A', BONE = '#F2EFE9', RED = '#E5222C', MUTE = '#8B8680';
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ramp = (t, a, b) => clamp((t - a) / (b - a));
// cubic-bezier easing, the way an editor draws it
export function bez(x1, y1, x2, y2) { const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3; return (x) => { x = clamp(x); let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; f(x1, x2, m) < x ? (lo = m) : (hi = m); } return f(y1, y2, (lo + hi) / 2); }; }
export const travel = bez(0.72, 0, 0.12, 1), drop = bez(0.6, 0, 0.9, 0.55), settle = bez(0.16, 1, 0.3, 1), slow = bez(0.45, 0, 0.2, 1);
export const bg = (c, f) => { c.fillStyle = f; c.fillRect(0, 0, W, H); };
export const rectOf = (c, r, f = RED) => { c.fillStyle = f; c.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
export const mixR = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
// The one line inside each Tajik letter, as a rectangle in font units (y down), and where its base letter sits
export const BASE = { 'Ғ': 'Г', 'ғ': 'г', 'Ӣ': 'И', 'ӣ': 'и', 'Қ': 'К', 'қ': 'к', 'Ӯ': 'У', 'ӯ': 'у', 'Ҳ': 'Х', 'ҳ': 'х', 'Ҷ': 'Ч', 'ҷ': 'ч' };
export function markOf(ch, wd = 100, wg = 600) {
  const P = points(gname(ch), wd, wg), B = points(gname(BASE[ch]), wd, wg), all = P.flat(), min = (a, k) => Math.min(...a.map((p) => p[k])), max = (a, k) => Math.max(...a.map((p) => p[k]));
  if ('ӢӣӮӯ'.includes(ch)) { const m = P.reduce((a, c) => (min(c, 'y') < min(a, 'y') ? c : a)); return { r: [min(m, 'x'), min(m, 'y'), max(m, 'x'), max(m, 'y')], dx: 0 }; }
  if ('Ғғ'.includes(ch)) { const x0 = min(all, 'x'), l = all.filter((p) => Math.abs(p.x - x0) < 2), y0 = min(l, 'y'), y1 = max(l, 'y'), r = all.filter((p) => Math.abs(p.y - y0) < 2 || Math.abs(p.y - y1) < 2), b0 = Math.min(...B.flat().map((p) => p.x)), foot = all.filter((p) => p.y > -2); return { r: [x0, y0, max(r, 'x'), y1], dx: min(foot, 'x') - b0 }; }
  const d = all.filter((p) => p.y > 10), x1 = max(d, 'x'), top = min(all.filter((p) => Math.abs(p.x - x1) < 2), 'y'); return { r: [min(d, 'x'), top, x1, max(d, 'y')], dx: 0 };
}
export const toPx = (r, x, y, s) => [x + r[0] * s, y + r[1] * s, x + r[2] * s, y + r[3] * s];
export function glyph(c, ch, x, y, size, o = {}) { c.save(); c.translate(x, y); c.scale(size / 1000, size / 1000); c.fillStyle = o.fill || BONE; c.fill(glyphPath(o.name || gname(ch), o.wd ?? 100, o.wg ?? 600)); c.restore(); }
// A word whose Tajik letter is drawn as base letter + line. `on` = the line belongs to it now.
export function word(c, str, x, y, size, { wg = 600, wd = 100, fill = BONE, mark = -1, open = 1, line: red = true, n = 99, showMark = true } = {}) {
  const ch = [...str], s = size / 1000; let X = x; const out = [];
  ch.forEach((l, i) => { const isM = i === mark, base = isM ? BASE[l] : l, aB = advance(gname(base), wd, wg), aT = advance(gname(l), wd, wg), a = isM ? lerp(aB, aT, open) : aT; const m = isM ? markOf(l, wd, wg) : null;
    if (i < n) { if (m && showMark) rectOf(c, toPx(m.r, X, y, s), red === true ? RED : red); glyph(c, base, X + (m ? m.dx * s * open : 0), y, size, { wg, wd, fill }); }
    out.push({ x: X, adv: a * s, mark: m && toPx(m.r, X, y, s) }); X += a * s; });
  return { items: out, end: X, width: X - x };
}
// A plucked string: the line bows, sounds, and dies away
export function string(c, x0, x1, y, th, amp, t, f = 13, fill = RED, at = 0.28) {
  if (amp < 0.15) return rectOf(c, [x0, y - th / 2, x1, y + th / 2], fill);
  const N = 120, a = [Math.sin(Math.PI * at), Math.sin(2 * Math.PI * at) / 2, Math.sin(3 * Math.PI * at) / 3]; c.beginPath();
  for (let k = 0; k <= N; k++) { const u = k / N; let d = 0; for (let m = 0; m < 3; m++) d += a[m] * Math.sin((m + 1) * Math.PI * u) * Math.cos(2 * Math.PI * f * (m + 1) * t) * Math.exp(-t * m * 2.2); const X = lerp(x0, x1, u); k ? c.lineTo(X, y + d * amp) : c.moveTo(X, y + d * amp); }
  c.strokeStyle = fill; c.lineWidth = th; c.lineCap = 'butt'; c.lineJoin = 'round'; c.stroke();
}
export const ring = (t, a, k = 2.4) => (t < 0 ? 0 : a * Math.exp(-t * k));
