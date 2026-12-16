import { loadImage } from '@napi-rs/canvas';
import { W, H, E, BAR, C, clamp, lerp, ramp, outExpo, outQuint, outCubic, inCubic, inExpo, io, ioSine, spring, move, fill, rect, squircle, clip } from './kit.mjs';
import { text, line, measure, points, glyphPath, gname, advance, trace, M, ORDER, GLYPHS } from './type.mjs';
import { wall, productShot } from './wall.mjs';
import { Path2D } from '@napi-rs/canvas';

const PAD = 72;
// The one caption system: Tajik left, Russian right.
function caption(ctx, t, tg, ru, c, c2 = c, out = 1e9) {
  const y = H - PAD, p = move(t, 0, 0.6), q = move(t, 0.08, 0.6), o = move(t, out, 0.35, inCubic);
  clip(ctx, 0, y - 48, W, 68, () => {
    text(ctx, tg, PAD, y + (1 - p) * 60 + o * 60, { size: 46, wg: 600, fill: c });
    if (ru) text(ctx, ru, W - PAD, y + (1 - q) * 60 + o * 60, { size: 46, wg: 400, fill: c2, align: 'right' });
  });
}

/* 1 — The missing letter ------------------------------------------------ */
const WORD = [...'Тоҷикистон'], KEYS = [0.8, 1.0, 1.2, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0];
const DEL = 4.2, HIT = 4.8, ZOOM = 6.0;
function s1(ctx, t) {
  fill(ctx, C.white);
  const size = 290, s = size / 1000, y = 632, hit = t >= HIT, u = t - HIT;
  const full = WORD.reduce((a, c) => a + advance(gname(c), 100, 500), 0) * s, left = (W - full) / 2;
  const box = 0.6 * size;
  let x = left; const pos = [];
  for (let i = 0; i < WORD.length; i++) {
    const d = Math.abs(i - 2), k = hit ? Math.exp(-Math.max(0, u - d * 0.03) * 5.5) * Math.cos(Math.max(0, u - d * 0.03) * 11) : 0;
    const wd = i === 2 ? 100 + 25 * k : 100 - 25 * k * Math.max(0.25, 1 - d * 0.11), wg = i === 2 ? 760 + 40 * k : 500 + 60 * k;
    const nm = gname(WORD[i]); let a = advance(nm, wd, wg) * s;
    if (i === 2 && !hit) a = t < DEL ? box : box * (1 - move(t, DEL, 0.22, outQuint));
    pos.push({ x, a, wd, wg, nm }); x += a;
  }
  const shift = hit ? (W - (x - left)) / 2 - left : 0;
  const typed = KEYS.filter((k) => t >= k).length;
  let caretX = left;
  // zoom through the stem of ҷ
  const z = move(t, ZOOM, BAR, (q) => q ** 3.2);
  ctx.save();
  if (z > 0) {
    const p = pos[2], fx = p.x + shift + (p.a - 0.115 * size), fy = y - 0.28 * size, k = Math.exp(Math.log(120) * z);
    ctx.translate(lerp(fx, W / 2, Math.min(1, z * 1.6)), lerp(fy, H / 2, Math.min(1, z * 1.6))); ctx.scale(k, k); ctx.translate(-fx, -fy);
  }
  for (let i = 0; i < WORD.length; i++) {
    const p = pos[i]; if (i >= typed) break;
    if (i === 2 && !hit) {
      if (t < DEL) {
        const sel = t >= 3.6, err = t - 1.2, sh = err < 0.4 ? Math.sin(err * 60) * 9 * Math.exp(-err * 9) : 0;
        if (sel) rect(ctx, p.x, y - 0.86 * size, p.a, 1.12 * size, C.anorL);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 9; const m = 0.075 * size;
        ctx.strokeRect(p.x + m + sh, y - 0.707 * size, p.a - 2 * m, 0.707 * size);
      }
      caretX = p.x + p.a; continue;
    }
    ctx.save();
    if (i === 2) { const q = ramp(t, HIT, HIT + 0.1), r = 1 + 0.5 * (1 - outCubic(q)); ctx.translate(p.x + shift + p.a / 2, y - 0.26 * size); ctx.scale(r, r); ctx.translate(-p.a / 2, 0.26 * size); }
    else ctx.translate(p.x + shift, y);
    ctx.scale(s, s); ctx.fillStyle = i === 2 ? C.anor : C.ink; ctx.fill(glyphPath(p.nm, p.wd, p.wg)); ctx.restore();
    caretX = p.x + p.a;
  }
  if (t >= 3.4 && t < DEL) caretX = pos[2].x + pos[2].a;
  if (t >= DEL && !hit) caretX = pos[2].x + pos[2].a;
  const steady = KEYS.some((k) => t >= k && t < k + 0.3) || (t >= 3.4 && t < 4.5), on = steady || (t % 0.8) < 0.45;
  if (!hit && on) rect(ctx, caretX + (typed === WORD.length && t < 3.4 ? 8 : 0) - 3, y - 0.82 * size, 8, 1.02 * size, C.anor);
  ctx.restore();
  if (z > 0.93) fill(ctx, C.anor);
}

/* 2 — New. Eternal. ------------------------------------------------------ */
function rise(ctx, str, y, t, o) { // letters climb out of the baseline, light to heavy
  const n = [...str].length, L = line(str, { ...o, wg: (i) => lerp(300, o.wg ?? 800, move(t, i * 0.035, 0.7)), wd: (i) => lerp(82, o.wd ?? 100, move(t, i * 0.035, 0.7)) });
  clip(ctx, 0, y - o.size * 0.98, W, o.size * 1.24, () => text(ctx, L, o.x ?? W / 2, y, { align: o.align ?? 'center', fill: o.fill, each: (it) => ({ dy: (1 - move(t, it.i * 0.035, 0.5)) * o.size * 1.25 + (o.out ? move(t, o.out + it.i * 0.015, 0.22, inCubic) * -o.size * 1.3 : 0) }) }));
}
const CY = [...'НавҶовид'], LA = [...'NavJovid'];
function s2(ctx, t) {
  fill(ctx, C.anor);
  if (t < BAR * 2) {
    const k = t < BAR ? 0 : 1, u = t - k * BAR;
    rise(ctx, ['Нав', 'Ҷовид'][k], 700, u, { size: k ? 560 : 640, fill: C.white, out: 1.0 });
    caption(ctx, u, ['new', 'eternal'][k], ['новый', 'вечный'][k], C.white, C.white, 0.95);
    return;
  }
  const u = t - 2 * BAR, size = 346, y = 640, wg = 760;
  const A = line('НавҶовид', { size, wg }), B = line('NavJovid', { size, wg });
  const ax = (W - A.width) / 2, bx = (W - B.width) / 2, gap = (1 - move(u, 0, 0.55)) * 900;
  clip(ctx, 0, y - size * 0.92, W, size * 1.2, () => {
    for (let i = 0; i < 8; i++) {
      const same = CY[i] === 'а' || CY[i] === 'о', st = BAR + i * 0.04, p = move(u, st, 0.5, io), q = move(u, BAR, 0.6, io);
      const a = A.items[i], b = B.items[i], off = i < 3 ? -gap : gap, xa = ax + a.x + off, xb = bx + b.x + off;
      const br = u > 2.1 * BAR ? Math.sin(clamp((u - 2.1 * BAR) / 0.9 - i * 0.06) * Math.PI) : 0;
      const put = (nm, dy, f, x = lerp(xa, xb, q)) => { ctx.save(); ctx.translate(x, y + dy); ctx.scale(size / 1000, size / 1000); ctx.fillStyle = f; ctx.fill(glyphPath(nm, 100, wg - 380 * br)); ctx.restore(); };
      const hold = same && u > BAR - 0.05 && u < BAR + 1.0;
      if (same) put(a.name, 0, hold ? C.anorL : C.white);
      else { if (p < 1) put(a.name, -p * size * 1.15, C.white, xa); if (p > 0) put(b.name, (1 - p) * size * 1.15, C.white, xb); }
    }
  });
  if (u > 2 * BAR) caption(ctx, u - 2 * BAR, 'Барои тоҷикӣ, русӣ ва англисӣ', 'Для таджикского, русского и английского', C.white);
}

/* 3 — Six letters --------------------------------------------------------- */
const SIX = [
  ['Ғ', 'Г', 'ғазал', C.zar, C.zarD], ['Ӣ', 'И', 'некӣ', C.gulD, C.gul], ['Қ', 'К', 'қалам', C.sabz, C.sabzD],
  ['Ӯ', 'У', 'кӯҳ', C.lojD, '#8391FF'], ['Ҳ', 'Х', 'ҳарф', C.fir, C.firD], ['Ҷ', 'Ч', 'ҷаҳон', C.anor, C.anorD],
];
function letter(ctx, k, u) {
  const [T, B, word, bg, fg] = SIX[k], mac = k === 1 || k === 3, size = mac ? 1010 : 1160, s = size / 1000, y = mac ? 1004 : 872, x = mac ? 150 : 110;
  fill(ctx, bg);
  const v = u - 0.6, hitWg = v > 0 ? 800 - 120 * Math.exp(-v * 7) * Math.sin(v * 16) : 800, sq = v > 0 ? Math.exp(-v * 9) * Math.sin(v * 24) * 0.02 : 0;
  const inn = 1 - move(u, 0, 0.55);
  ctx.save(); ctx.translate(x, y + inn * 260); ctx.scale(s, s * (1 - sq));
  if (v > -0.12) { // the mark arrives, behind its base letter
    const p = outCubic(ramp(v, -0.12, 0.02)), bounce = v > 0 ? Math.exp(-v * 8) * Math.sin(v * 22) * 22 : 0;
    ctx.save(); ctx.beginPath();
    if (T === 'Ӣ' || T === 'Ӯ') { ctx.translate(0, -(1 - p) * 700 - bounce); ctx.rect(-50, -1000, 900, 1000 - 760); }
    else if (T === 'Ғ') { ctx.translate(-(1 - p) * 900 + bounce, 0); ctx.rect(-50, -398, 900, 153); }
    else { ctx.rect(-50, -152, 900, 400); }
    ctx.clip();
    if (!'ӢӮҒ'.includes(T)) ctx.translate(0, -(1 - p) * 320 + bounce);
    ctx.fillStyle = C.white; ctx.fill(glyphPath(gname(T), 100, 800)); ctx.restore();
  }
  ctx.translate(T === 'Ғ' ? 57 : 0, 0); ctx.fillStyle = fg; ctx.fill(glyphPath(gname(B), 100, hitWg)); ctx.restore();
  // the letter at work in a word
  const ws = Math.min(230, 880 / measure(word, { size: 1, wg: 600 })), L = line(word, { size: ws, wg: 600 });
  clip(ctx, 900, 560, 1020, 520, () => {
    if (v > -0.05) text(ctx, L, W - PAD, 872, { align: 'right', fill: fg, each: (it) => ({ dy: (1 - move(v, it.i * 0.03, 0.4)) * 420, fill: it.ch.toUpperCase() === T ? C.white : fg }) });
  });
}
function s3(ctx, t) {
  const k = Math.min(5, Math.floor(t / BAR + 1e-6)), u = t - k * BAR;
  const p = k ? move(u, 0, 0.42) : 1; // each field pushes the last one off, turning a quarter each time
  if (p < 1) { const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][k % 4];
    ctx.save(); ctx.translate(d[0] * p * W, d[1] * p * H); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); letter(ctx, k - 1, u + BAR); ctx.restore();
    ctx.save(); ctx.translate(-d[0] * (1 - p) * W, -d[1] * (1 - p) * H); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); letter(ctx, k, u); ctx.restore();
  } else letter(ctx, k, u);
}
function s3b(ctx, t) { // all six, breathing
  fill(ctx, C.white);
  const lo = [...'ғӣқӯҳҷ'], h = lerp(H, H - 190, move(t, 0.6, 0.7, io));
  const w = lo.map((_, i) => 1 + 0.75 * Math.exp(-(((t * 3.6 - 0.5) % 8.2 - i) ** 2) / 0.9)), sum = w.reduce((a, b) => a + b); let x = 0;
  lo.forEach((c, i) => {
    const cw = (w[i] / sum) * W, p = move(t, i * 0.05, 0.5), k = (w[i] - 1) / 0.75;
    clip(ctx, x, 0, cw + 0.6, h, () => {
      rect(ctx, x, (1 - p) * H, cw + 1, H, SIX[i][3]);
      const size = 430, wd = lerp(82, 125, k), wg = lerp(340, 800, k), a = advance(gname(c), wd, wg) * size / 1000;
      text(ctx, c, x + cw / 2 - a / 2, h / 2 + 120 + (1 - p) * H, { size, wd, wg, fill: SIX[i][4] });
    }); x += cw;
  });
  if (t > 0.9) {
    const y = H - 68; clip(ctx, 0, h, W, H - h, () => { const p = move(t, 0.9, 0.6), q = move(t, 0.98, 0.6);
      text(ctx, 'Шаш ҳарфи тоҷикӣ', PAD, y + (1 - p) * 120, { size: 76, wg: 700, fill: C.ink }); text(ctx, 'Шесть таджикских букв', W - PAD, y + (1 - q) * 120, { size: 76, wg: 300, fill: C.ink, align: 'right' }); });
  }
}

/* 4 — Drawn ---------------------------------------------------------------- */
const lenCache = new Map();
function contourLen(p) { let L = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; L += Math.hypot(a.x - b.x, a.y - b.y); } return L; }
function s4(ctx, t) {
  fill(ctx, C.lojD);
  const word = 'ҷавон', zoom = move(t, 3.6, 1.1, io), size = lerp(1330, 560, zoom), s = size / 1000;
  const wgOf = (tt) => tt < 2.4 ? 300 : tt < 3.0 ? lerp(300, 800, io((tt - 2.4) / 0.6)) : tt < 3.6 ? lerp(800, 520, io((tt - 3) / 0.6)) : lerp(520, 700, io((tt - 3.6) / 0.9));
  const wg = wgOf(t), L = line(word, { size, wg });
  const x = lerp((W - advance(gname('ҷ'), 100, 400) * s) / 2 + 0, (W - L.width) / 2, zoom), y = lerp(835, 640, zoom);
  const lineA = (yy, d) => { const p = move(t, d, 0.9, outQuint); rect(ctx, 0, yy - 1, W * p, 2, 'rgb(66 76 200)'); };
  const rows = [[M.x, 0.1], [0, 0.2], [-156, 0.3]];
  for (const [v, d] of rows) lineA(y - v * s, d);
  if (zoom < 0.02) for (const [v, d] of rows) { const p = move(t, d + 0.3, 0.5); clip(ctx, 0, y - v * s - 46, 400, 45, () => text(ctx, String(v).replace('-', '−'), PAD, y - v * s - 12 + (1 - p) * 46, { size: 32, wg: 500, fill: C.lojL })); }
  L.items.forEach((it, gi) => {
    const pts = points(it.name, 100, wg), d0 = gi === 0 ? 0.35 : 3.75 + gi * 0.08, p = gi === 0 ? move(t, d0, 2.0, io) : move(t, d0, 0.8, io); if (p <= 0) return;
    ctx.save(); ctx.translate(x + it.x, y); ctx.scale(s, s);
    const f = move(t, 4.8 + gi * 0.1, 0.5, io); // ink rises through the outline
    if (f > 0) { ctx.save(); ctx.beginPath(); ctx.rect(-100, 200 - 1000 * f, 1200, 1000); ctx.clip(); ctx.fillStyle = C.white; ctx.fill(trace(new Path2D(), pts)); ctx.restore(); }
    if (f < 1) {
      for (const c of pts) {
        const len = contourLen(c); ctx.setLineDash([len * p, len * 2]); ctx.lineWidth = lerp(4.5, 3.5, zoom) / s; ctx.strokeStyle = C.lojL; ctx.stroke(trace(new Path2D(), [c]));
        // the Tajik part, drawn in saffron
        if (gi === 0 && t > 1.9) { ctx.setLineDash([]); const q = move(t, 1.9, 0.5, io), ds = c.filter((v) => v.y > 1 || (v.y < -80 && v.y > -190 && v.x > 470)); const x0 = Math.min(...ds.map((v) => v.x)), x1 = Math.max(...ds.map((v) => v.x)), y1 = Math.max(...ds.map((v) => v.y)), top = Math.min(...ds.map((v) => v.y));
          const path = [[x0, 0], [x0, y1], [x1, y1], [x1, top]], tot = (y1) + (x1 - x0) + (y1 - top); ctx.setLineDash([tot * q, tot * 2]); ctx.lineWidth = 9 / s; ctx.strokeStyle = C.zar; ctx.beginPath(); path.forEach((v, i) => (i ? ctx.lineTo(...v) : ctx.moveTo(...v))); ctx.stroke(); }
      }
      ctx.setLineDash([]);
      const np = c => c.length; let k = 0; const tot = pts.reduce((a, c) => a + np(c), 0), r = (gi === 0 ? lerp(11, 6, zoom) : 6) / s;
      for (const c of pts) c.forEach((v, i) => {
        if (k++ / tot > p) return; const hot = gi === 0 && t > 2.1 && (v.y > 1 || (v.y < -80 && v.y > -190 && v.x > 470));
        if (!v.on) { const a = c[(i - 1 + c.length) % c.length]; ctx.strokeStyle = 'rgb(92 104 220)'; ctx.lineWidth = 2.5 / s; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(v.x, v.y); ctx.stroke(); ctx.fillStyle = C.lojD; ctx.beginPath(); ctx.arc(v.x, v.y, r * 0.85, 0, 7); ctx.fill(); ctx.strokeStyle = C.lojL; ctx.lineWidth = 3 / s; ctx.stroke(); }
        else { ctx.fillStyle = hot ? C.zar : C.white; ctx.fillRect(v.x - r, v.y - r, 2 * r, 2 * r); }
      });
    }
    ctx.restore();
  });
  if (t > 2.4 && t < 3.9) { const o = move(t, 3.6, 0.3, inCubic); clip(ctx, 1300, 880, 620, 200, () => text(ctx, String(Math.round(wg)), W - PAD, H - PAD + o * 160 + (1 - move(t, 2.4, 0.4)) * 160, { size: 150, wg, tnum: true, fill: C.zar, align: 'right' })); }
  if (t > 4.7) caption(ctx, t - 4.7, 'Ҳар ҳарф дар ҷои худ', 'Каждая буква на своём месте', C.white, C.lojL);
}

/* 5 — Two axes ---------------------------------------------------------------- */
const NAMES = [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'SemiBold'], [700, 'Bold'], [800, 'ExtraBold']];
function s5a(ctx, t) { // weight: six names, six eighths
  fill(ctx, C.zar);
  const st = Math.min(5, Math.floor(t / E + 1e-6)), wave = t >= BAR, u = t - BAR;
  const G = wave ? (i) => { const p = ioSine(clamp(u / 1.0 - i * 0.06)); return lerp(800, 300, Math.sin(clamp(u / 0.95 - i * 0.13) * Math.PI)); } : () => NAMES[st][0] - 100 * Math.exp(-(t - st * E) * 30) * (st ? 1 : 0);
  const size = 690, L = line('Вазн', { size, wg: G }); text(ctx, L, W / 2, 730, { align: 'center', fill: C.zarD });
  const ws = NAMES.map(([w, nm]) => measure(nm, { size: 50, wg: w })), gp = (W - 2 * PAD - ws.reduce((a, b) => a + b)) / 5; let xx = PAD - gp;
  NAMES.forEach(([w, nm], i) => { xx += gp; const x1 = xx; xx += ws[i]; if (!wave && i > st) return;
    text(ctx, nm, x1, H - PAD, { size: 50, wg: w, fill: C.zarD }); });
}
function s5b(ctx, t) { // width
  fill(ctx, C.firD);
  const u = t - BAR, size = 392, y = 640, str = 'Паҳноӣ';
  const g = t < BAR ? (t < 0.6 ? lerp(75, 125, spring(t, 1.9, 0.55)) : lerp(125, 75, spring(t - 0.6, 1.9, 0.55))) : 0;
  const D = t < BAR ? g : (i) => 75 + 50 * Math.exp(-((u * 8.6 - 1.2 - i) ** 2) / 1.1);
  const L = line(str, { size, wd: D, wg: 760 }), l = (W - L.width) / 2;
  const m = 34; rect(ctx, 0, 0, l - m, H, C.fir); rect(ctx, l + L.width + m, 0, W, H, C.fir);
  text(ctx, L, l, y, { fill: C.fir });
  const v = Math.round(t < BAR ? clamp(g, 75, 125) : Math.max(...L.items.map((i) => i.wd)));
  text(ctx, v + '%', W / 2, H - PAD, { size: 44, wg: 600, tnum: true, fill: C.fir, align: 'center' });
}

/* 6 — The Pamirs, set in type --------------------------------------------------- */
const PLACES = 'Помир Ҳисор Фон Зарафшон Рашт Рӯшон Шуғнон Язғулом Ванҷ Дарвоз Исфара Варзоб Лахш Мурғоб Ишкошим Бохтар Хуҷанд Кӯлоб '.repeat(3);
const CH = [...PLACES];
const hsh = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hsh(i), hsh(i + 1), u); };
const ridge = (x, sd) => { let a = 1, f = 1, s = 0, n = 0; for (let o = 0; o < 5; o++) { s += a * (1 - Math.abs(2 * noise(x * f + sd * 17.3 + o * 9.1) - 1)); n += a; a *= 0.5; f *= 2.03; } return (s / n) ** 1.55; };
function s6(ctx, t) {
  fill(ctx, C.lojD);
  const rows = 44, rh = H / rows, cw = 17.5, cols = Math.ceil(W / cw), drift = t * 0.05;
  // far, middle, near: peaks [x, y, steepness], parallax, lit ink, shaded ink
  const layers = [
    [[[0.1, 0.36, 1.25], [0.3, 0.24, 1.5], [0.47, 0.37, 1.3], [0.66, 0.16, 1.45], [0.86, 0.31, 1.35], [1.06, 0.26, 1.4], [1.25, 0.35, 1.3]], 0.35, '#3D49FF', '#1C23A8', 11],
    [[[-0.04, 0.5, 1.2], [0.19, 0.43, 1.5], [0.43, 0.58, 1.1], [0.57, 0.47, 1.35], [0.8, 0.56, 1.1], [1.0, 0.42, 1.4], [1.22, 0.52, 1.2]], 0.7, '#A9B3FF', '#3A46F0', 23],
    [[[0.05, 0.72, 1.0], [0.37, 0.62, 1.35], [0.62, 0.8, 0.9], [0.91, 0.66, 1.25], [1.2, 0.7, 1.1], [1.42, 0.74, 1.0]], 1.2, C.white, '#6573FF', 37],
  ];
  const up = layers.map((_, i) => move(t, i * 0.18, 1.2, outQuint));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const ch = CH[(j * 53 + i) % CH.length]; if (ch === ' ') continue;
    const u = (i * cw) / W, v = (j + 0.5) / rows; let b = 0, ink = null;
    for (let q = 2; q >= 0 && !ink; q--) {
      const [pk, par, lit, dark, sd] = layers[q], X = u + drift * par, yy = v - (1 - up[q]) * 1.1; let top = 9, near = null;
      const rough = (noise(X * 26 + sd) - 0.5) * 0.055 + (noise(X * 61 + sd) - 0.5) * 0.02;
      for (const m of pk) { const h = m[1] + Math.abs(X - m[0]) * m[2] + rough; if (h < top) { top = h; near = m; } }
      if (yy <= top) continue;
      const d = yy - near[1], spine = near[0] + (noise(d * 17 + sd + near[0] * 40) - 0.5) * 0.1 * Math.min(1, d * 9) - d * 0.06; // the crest line wanders down the face
      const sun = X < spine, gully = noise(X * 44 + d * 30 + sd) , snow = Math.exp(-(yy - top) * 5);
      b = sun ? clamp(0.5 + 0.5 * snow - 0.28 * (gully > 0.62 ? 1 : 0)) : clamp(0.42 + 0.2 * snow - 0.2 * (gully > 0.7 ? 1 : 0)); ink = sun ? lit : dark;
    }
    if (!ink) { const st = hsh(i * 3.17 + j * 71.7); if (st < 0.965) continue; b = 0.12 + 0.22 * Math.abs(Math.sin(t * 2.2 + i * 1.7 + j)); ink = C.white; }
    const sz = lerp(9, 36, b ** 0.75), wg = Math.round(lerp(300, 800, b) / 25) * 25, wd = Math.round(lerp(78, 112, b) / 2) * 2, nm = gname(ch), a = advance(nm, wd, wg) * sz / 1000;
    ctx.save(); ctx.translate(i * cw + (cw - a) / 2, (j + 0.5) * rh + sz * 0.28); ctx.scale(sz / 1000, sz / 1000); ctx.fillStyle = ink; ctx.fill(glyphPath(nm, wd, wg)); ctx.restore();
  }
}

/* 7 — One family, three languages -------------------------------------------------- */
const HI = [['Салом', C.white, C.ink], ['Привет', C.sabz, C.sabzD], ['Hello', C.gulD, C.gul]];
function s7(ctx, t) {
  const tm = [0, BAR, 2 * BAR, 3 * BAR], at = (i) => { // share of the height each row holds
    const key = [[5, 1, 1], [1, 5, 1], [1, 1, 5], [2, 2, 2]]; let v = key[0][i]; for (let k = 1; k < 4; k++) v = lerp(v, key[k][i], move(t, tm[k], 0.7, io)); return v; };
  const w = [0, 1, 2].map(at), sum = w[0] + w[1] + w[2]; let y = 0;
  const settle = move(t, 3 * BAR, 0.8, io);
  w.forEach((v, i) => {
    const h = (v / sum) * H, [str, bg, fg] = HI[i], big = clamp((v - 1) / 4), wd = lerp(82, 108, big), wg = Math.round(lerp(440, 800, clamp(big * 1.4 + settle * 0.9)));
    const size = Math.min(h * lerp(1.04, 0.98, settle), (W - 2 * PAD) / measure(str, { size: 1, wd, wg }));
    clip(ctx, 0, y, W, h + 0.6, () => {
      rect(ctx, 0, y, W, h + 1, bg);
      const L = line(str, { size, wd, wg }), step = L.width + size * 0.28, dir = i % 2 ? 1 : -1;
      const base = y + h / 2 + size * 0.35, x0 = PAD - size * 0.05 * big + t * 150 * dir * (1 - settle) * (1 - clamp(big * 2.5)), from = Math.floor(-x0 / step) - 1;
      const lang = ['Тоҷикӣ', 'Русский', 'English'][i];
      for (let k = from; x0 + k * step < W; k++) { const px = x0 + k * step; if (settle > 0 && k !== 0) { const dx = (k > 0 ? 1 : -1) * settle * W * 1.1; text(ctx, L, px + dx, base, { fill: fg }); } else text(ctx, L, px, base, { fill: fg }); }
      if (settle > 0.3) { const p = move(t, 3 * BAR + 0.45 + i * 0.07, 0.6); text(ctx, lang, W - PAD, base + (1 - p) * h, { size: size * 0.36, wg: 300, fill: fg, align: 'right' }); }
    }); y += h;
  });
}

/* 8 — Eight hundred and sixty-five ---------------------------------------------------- */
function s8a(ctx, t) {
  fill(ctx, C.white);
  const v = 865 * io(clamp(t / 1.9)), size = 900, s = size / 1000, dig = [100, 10, 1], aw = advance('zero', 100, 700), cell = measure('0', { size, wg: 700, tnum: true }), y = 800, x0 = (W - cell * 3) / 2;
  const land = t - 1.9, wg = land > 0 ? 700 + 100 * Math.exp(-land * 5) * Math.cos(land * 14) : 700;
  clip(ctx, 0, 130, W, 720, () => dig.forEach((d, k) => {
    const low = v / d, f = low % 1, frac = d === 1 ? f : clamp((v % d) / d * d - (d - 1)), cur = Math.floor(low) % 10, gap = size * 0.86;
    for (const [n, dy] of [[cur, -frac * gap], [(cur + 1) % 10, (1 - frac) * gap]]) text(ctx, String(n), x0 + k * cell, y + dy, { size, wg, tnum: true, fill: C.ink });
  }));
  caption(ctx, t - 0.2, 'аломат', 'глифов', C.ink, C.ink);
}
const ALL = ORDER.filter((n) => GLYPHS[n].e.length && !['logo', '.notdef', 'uni25CC'].includes(n)), COLS = 45; // 855 = 45 × 19
function s8b(ctx, t) {
  fill(ctx, C.ink);
  const cw = W / COLS, rowsN = Math.ceil(ALL.length / COLS), ch = H / rowsN, hero = ALL.indexOf(gname('ҷ'));
  const hx = (hero % COLS + 0.5) * cw, hy = (Math.floor(hero / COLS) + 0.5) * ch;
  const z = Math.exp(lerp(Math.log(15), 0, io(clamp(t / 2.1)))), k = (z - 1) / 14, cx = lerp(W / 2, hx, Math.min(1, k * 3)), cy = lerp(H / 2, hy, Math.min(1, k * 3));
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
  ALL.forEach((n, i) => {
    const x = (i % COLS + 0.5) * cw, y = (Math.floor(i / COLS) + 0.5) * ch; if (Math.abs(x - cx) * z > W / 2 + 80 * z || Math.abs(y - cy) * z > H / 2 + 80 * z) return;
    const r = Math.hypot(x - hx, y - hy), pulse = (t0) => Math.exp(-(((t - t0) * 1500 - r) ** 2) / 26000), p = clamp(pulse(1.2) + pulse(2.4)), wg = Math.round(lerp(480, 800, p) / 10) * 10, sz = lerp(33, 50, p), a = advance(n, 100, wg) * sz / 1000;
    ctx.save(); ctx.translate(x - a / 2, y + sz * 0.3); ctx.scale(sz / 1000, sz / 1000); ctx.fillStyle = i === hero ? C.anor : C.white; ctx.fill(glyphPath(n, 100, wg)); ctx.restore();
  });
  ctx.restore();
}

/* 9 — Free ------------------------------------------------------------------------------ */
function s10(ctx, t) {
  const cuts = [[0, 'Ройгон', C.anor, C.white], [BAR, 'Бесплатно', C.zar, C.zarD], [BAR * 1.5, 'Free', C.lojD, '#8391FF']];
  if (t < 2 * BAR) {
    const c = cuts.filter((v) => t >= v[0] - 1e-6).pop(), u = t - c[0]; fill(ctx, c[2]);
    const p = spring(u, 2.4, 0.6), w1 = measure(c[1], { size: 1, wd: 100, wg: 800 }), size = (W - 2 * PAD) / w1 * 0.97, sz = Math.min(size, 760);
    const L = line(c[1], { size: sz, wd: (i) => 78 + 22 * spring(u - i * 0.012, 2.2, 0.55), wg: 800 }); text(ctx, L, W / 2, H / 2 + sz * 0.345, { align: 'center', fill: c[3] }); return;
  }
  const u = t - 2 * BAR; fill(ctx, C.sabz);
  rise(ctx, 'Барои ҳама', 640, u, { size: 306, fill: C.sabzD });
  caption(ctx, u - 0.35, 'Истифода баред. Дигар кунед. Паҳн кунед.', 'Используйте. Меняйте. Делитесь.', C.sabzD);
}

/* 10 — Name ------------------------------------------------------------------------------- */
function s11(ctx, t) {
  fill(ctx, C.white);
  const size = 330, y = 600, n = 8, str = 'NavJovid', K = (i) => i * E / 2;
  const typed = Math.min(n, Math.floor(t / (E / 2) + 1e-6) + 1), full = line(str, { size, wg: 700 }), x0 = (W - full.width) / 2;
  const b = t - BAR * 1.5, L = line(str, { size, wg: (i) => b > 0 ? lerp(700, 300, Math.sin(clamp(b / 1.1 - i * 0.07) * Math.PI)) : 700, wd: (i) => b > 0 ? lerp(100, 112, Math.sin(clamp(b / 1.1 - i * 0.07) * Math.PI)) : 100 });
  const l = typed < n ? x0 : (W - L.width) / 2, shown = L.items.slice(0, typed), last = shown[shown.length - 1];
  text(ctx, L, l, y, { fill: C.ink, each: (it) => ({ hide: it.i >= typed }) });
  const cx = l + last.x + last.adv, on = t < 1.2 || (t % 0.8) < 0.45; if (on) rect(ctx, cx + 12, y - 0.82 * size, 11, 1.02 * size, C.anor);
  const SAY = [[1.2, 'A free typeface for every kind of work'], [2.4, 'Свободный шрифт для любого дела'], [3.6, 'Шрифти озод барои ҳар кор']];
  clip(ctx, 0, 684, W, 92, () => SAY.forEach(([t0, str], i) => { const p = move(t, t0, 0.6), o = i < 2 ? move(t, SAY[i + 1][0], 0.6) : 0; if (p > 0 && o < 1) text(ctx, str, W / 2, 748 + (1 - p) * 96 - o * 96, { size: 60, wg: 400, fill: C.ink, align: 'center' }); }));
  if (t > 1.6) caption(ctx, t - 1.6, 'NavTech барои eKhizmat', 'SIL Open Font License 1.1', C.ink, C.ink);
}

const CUES = [
  [0, s1], [7.2, s2], [13.2, s3], [20.4, s3b], [22.8, s4], [28.8, s5a], [31.2, s5b], [33.6, s6], [37.2, s7], [43.2, s8a], [45.6, s8b],
  [49.2, (c, t) => (t < 2.4 ? productShot : wall)(c, t)], [56.4, s10], [61.2, s11],
];
export const DUR = 67.2;
export function draw(ctx, t) {
  t = Math.min(t, DUR - 1e-4); let k = 0; while (k + 1 < CUES.length && t >= CUES[k + 1][0] - 1e-6) k++;
  ctx.save(); CUES[k][1](ctx, Math.max(0, t - CUES[k][0])); ctx.restore();
}
