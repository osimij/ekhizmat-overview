export const W = 1920, H = 1080;
export const E = 0.2, BAR = 1.2;            // 6/8: an eighth is 12 frames at 60 fps
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const outExpo = (t) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - 2 ** (-10 * t));
export const outQuint = (t) => 1 - (1 - clamp(t)) ** 5;
export const outCubic = (t) => 1 - (1 - clamp(t)) ** 3;
export const inCubic = (t) => clamp(t) ** 3;
export const inExpo = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (10 * t - 10));
export const io = (t) => { t = clamp(t); return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2; };
export const ioSine = (t) => 0.5 - Math.cos(Math.PI * clamp(t)) / 2;
// 0 → 1 with a little overshoot; f = cycles per second, z = damping
export const spring = (t, f = 2.2, z = 0.5) => { if (t <= 0) return 0; const w = f * 2 * Math.PI, d = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t)); };
export const move = (t, a, d, e = outExpo) => e(ramp(t, a, a + d));

export const C = {
  ink: '#0E0E10', white: '#FBFBFA', mute: '#8B8C90',
  anor: '#E8143C', anorD: '#2F0210', anorL: '#FF9DB0',
  zar: '#FFAA1D', zarD: '#2C1500',
  loj: '#2A35FF', lojD: '#06083A', lojL: '#B9C4FF',
  sabz: '#1FDB87', sabzD: '#00291A',
  fir: '#2BD4EA', firD: '#002A33',
  gul: '#FFA3D4', gulD: '#380022',
};
export function fill(ctx, c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
export function rect(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
// Continuous (Apple-style) corners
export function squircle(ctx, x, y, w, h, r) {
  const p = Math.min(r * 1.5, w / 2, h / 2), q = p / 1.5, c = (2.344 * q - p) / 3, R = x + w, B = y + h;
  ctx.beginPath(); ctx.moveTo(x + p, y); ctx.lineTo(R - p, y); ctx.bezierCurveTo(R - c, y, R, y + c, R, y + p);
  ctx.lineTo(R, B - p); ctx.bezierCurveTo(R, B - c, R - c, B, R - p, B); ctx.lineTo(x + p, B); ctx.bezierCurveTo(x + c, B, x, B - c, x, B - p);
  ctx.lineTo(x, y + p); ctx.bezierCurveTo(x, y + c, x + c, y, x + p, y); ctx.closePath();
}
export function clip(ctx, x, y, w, h, fn) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); fn(); ctx.restore(); }
