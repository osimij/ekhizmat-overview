// The specimen: every sheet is a poster of its own, in the colours of atlas silk.
import { createCanvas, loadImage, Path2D } from '@napi-rs/canvas';
import { W, H, INK, BONE, RED, clamp, lerp, ramp, bez, travel, settle, slow, bg, rectOf, mixR, BASE, markOf, toPx, glyph, word, text, line, measure, advance, gname } from './look.mjs';
export const P = { saffron: '#F4A81D', teal: '#0C6E6B', indigo: '#1A2470', pink: '#F08CB4', green: '#17633B', plum: '#3B0E24', sky: '#A9CBE8', brick: '#C8401F' };
const snap = bez(0.2, 0.9, 0.2, 1), whip = bez(0.7, 0, 0.1, 1);
const L = { size: 34, wg: 500 }, MX = 64;
export const fit = (s, w, o) => w / measure(s, { ...o, size: 1 });
const fitWd = (s, w, size, wg) => { let a = 75, b = 125; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; measure(s, { size, wg, wd: m }) < w ? (a = m) : (b = m); } return (a + b) / 2; };
const TJ = 'ҒғӢӣҚқӮӯҲҳҶҷ';

/* 1 — the line opens into a page: the whole alphabet */
const AB = ['АаБбВвГгҒғДдЕеЁё', 'ЖжЗзИиӢӣЙйКкҚқ', 'ЛлМмНнОоПпРрСсТт', 'УуӮӯФфХхҲҳЧчҶҷ', 'ШшЪъЭэЮюЯя0123', '456789№«»&@?!…'];
export function alphabet(c, t, d, mark) {
  const g = whip(ramp(t, 0, 0.36)), r0 = mixR(mark, [-W * 0.02, -H * 0.02, W * 1.02, H * 1.02], g); if (g < 1) { rectOf(c, r0); c.beginPath(); c.rect(r0[0], r0[1], r0[2] - r0[0], r0[3] - r0[1]); c.clip(); } else bg(c, RED);
  const w = W - MX * 2, rows = AB.length, top = 62, rh = (H - top * 2 + 18) / rows;
  AB.forEach((r, j) => { const on = 0.14 + j * 0.05; if (t < on) return; const N = r.length, wv = (i) => { const x = i / N, u = t * 1.15 - x * 0.75 - j * 0.07 - 0.15; return 300 + 500 * Math.exp(-(((u - 0.55) / 0.33) ** 2)); }; const wg = (i) => lerp(wv(i), 560, 0.12);
    const k = fit(r, w, { wg, wd: 100 }), size = Math.min(k, rh * 1.13), wd = clamp(fitWd(r, w, size, wg), 75, 125), LL = line(r, { size, wg, wd }), x = MX + (w - LL.width) / 2; text(c, LL, x, top + rh * (j + 1) - rh * 0.23, { each: (i) => ({ fill: TJ.includes(i.ch) ? INK : BONE }) }); });
}

/* 2 — one letter to a friend, typed in three languages, each line as wide as the screen */
const LET = [['Дӯстам, ба ту хат менависам', 800, P.saffron, INK, RED], ['Друг мой, пишу тебе письмо', 300, P.indigo, BONE, RED], ['My friend, I am writing to you', 600, P.pink, P.plum, RED]];
export function letters(c, t, on, speed) {
  const rh = H / 3; bg(c, LET[0][2]); LET.forEach(([w, wg, f, ink, cur], i) => {
    if (i && t < on[i] - 0.22) return; const p = i ? whip(ramp(t, on[i] - 0.22, on[i] + 0.02)) : 1; if (p <= 0) return; const top = H - (H - i * rh) * p, size = 236, wd = clamp(fitWd(w, W - MX * 2, size, wg), 75, 125), sz = Math.min(size, size * (W - MX * 2 - 16) / measure(w, { size, wg, wd })), L = line(w, { size: sz, wg, wd });
    const n = clamp(Math.floor((t - on[i]) / speed + 1e-6) + 1, 0, w.length), done = on[i] + (w.length - 1) * speed, y = top + rh / 2 + sz * 0.27, X = n ? (n < w.length ? L.items[n].x : L.width) : 0, next = on[i + 1] ?? 99;
    c.fillStyle = f; c.fillRect(0, top, W, H - top + 2); L.items.slice(0, n).forEach((it, k) => w[k] !== ' ' && glyph(c, w[k], MX + it.x - sz * 0.03, y, sz, { wg, wd, fill: ink }));
    if (t < next && (t < done + 0.08 || (t - done) % 0.36 > 0.16)) rectOf(c, [MX + X, y - sz * 0.82, MX + X + 13, y + sz * 0.16], cur); });
}

/* 3 — a tea house: menu, ticket, stamp */
function card(c, x, y, w, h, rot, f, draw) { c.save(); c.translate(x, y); c.rotate(rot); c.save(); c.shadowColor = 'rgba(30,8,0,0.42)'; c.shadowBlur = 46; c.shadowOffsetY = 20; c.fillStyle = f; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); c.translate(-w / 2, -h / 2); draw(w, h); c.restore(); }
const MENU = [['Оши палов', 'биринҷ · сабзӣ · гӯшт', '40'], ['Қурутоб', 'қурут · фатир · пиёз', '35'], ['Шӯрбо', 'гӯшт · нахӯд · кашнич', '30'], ['Самбӯса', 'аз танӯр', '8'], ['Чойи кабуд', 'як чойник', '5']];
export function table(c, t, pat) {
  bg(c, '#E9431E'); if (pat) { c.save(); c.globalAlpha = 1; c.translate(W * 0.5, 0); c.drawImage(pat, 0, 0, 1920, 1080, -960, -40 - t * 14, 1920 * 1.12, 1080 * 1.12); c.restore(); c.fillStyle = 'rgba(120,12,18,0.16)'; c.fillRect(0, 0, W, H); }
  const inn = (a) => snap(ramp(t, a - 0.16, a + 0.3));
  let p = inn(0); if (p > 0) card(c, 640, lerp(-700, 548, p), 760, 1010, lerp(-0.12, -0.035, p), '#F6EEDD', (w, h) => { text(c, 'Чойхонаи маҳалла', 56, 142, { size: 68, wg: 700, fill: INK }); MENU.forEach(([a, b, d], i) => { const y = 292 + i * 142; c.fillStyle = INK; c.fillRect(56, y - 76, w - 112, 2.5); text(c, a, 56, y, { size: 62, wg: 600, fill: i === 1 ? RED : INK }); text(c, b, 58, y + 42, { size: 29, wg: 400, fill: INK }); text(c, d, w - 56, y, { size: 62, wg: 300, tnum: true, fill: i === 1 ? RED : INK, align: 'right' }); }); });
  p = inn(0.5); if (p > 0) card(c, lerp(2600, 1415, p), 372, 800, 400, lerp(0.16, 0.055, p), P.indigo, (w, h) => { c.fillStyle = P.sky; c.fillRect(0, 0, w, 92); text(c, 'Чиптаи сафар', 40, 62, { size: 40, wg: 700, fill: P.indigo }); text(c, 'Ҷойи 14Б', w - 40, 62, { size: 40, wg: 500, fill: P.indigo, align: 'right' }); text(c, 'Душанбе', 40, 208, { size: 92, wg: 700, wd: 82, fill: BONE }); text(c, 'Хуҷанд', w - 40, 208, { size: 92, wg: 700, wd: 82, fill: BONE, align: 'right' }); c.fillStyle = P.sky; c.fillRect(40, 244, w - 80, 2.5); text(c, '07:45', 40, 342, { size: 84, wg: 300, tnum: true, fill: BONE }); text(c, '08:40', w - 40, 342, { size: 84, wg: 300, tnum: true, fill: BONE, align: 'right' }); text(c, '55 дақиқа', w / 2, 330, { size: 30, wg: 500, fill: P.sky, align: 'center' }); });
  p = inn(1.0); if (p > 0) card(c, 1360, lerp(1900, 800, p), 640, 420, lerp(-0.2, -0.05, p), P.green, (w, h) => { text(c, 'Нони', 40, 170, { size: 168, wg: 800, wd: 88, fill: P.saffron }); text(c, 'гарм', 40, 316, { size: 168, wg: 800, wd: 88, fill: P.saffron }); text(c, 'Аз соати 6 саҳар', 44, 382, { size: 34, wg: 500, fill: BONE }); });
  const q = ramp(t, 1.5, 1.62); if (q > 0) { const s = lerp(1.35, 1, snap(q)); c.save(); c.translate(1672, 748); c.scale(s, s); c.rotate(0.14); c.shadowColor = 'rgba(30,8,0,0.4)'; c.shadowBlur = 30; c.shadowOffsetY = 12; c.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 2 ? 168 : 180; c[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } c.closePath(); c.fillStyle = P.pink; c.fill(); c.shadowColor = 'transparent'; text(c, 'Ройгон', 0, -14, { size: 78, wg: 800, fill: P.plum, align: 'center' }); text(c, 'барои бачаҳо', 0, 42, { size: 34, wg: 600, fill: P.plum, align: 'center' }); c.restore(); }
}

/* 4 — the highest number in the country */
const hash = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const hgt = (x, y) => { const r = Math.hypot((x - 1180) / 1100, (y - 420) / 760), ridge = (a, b) => 1 - Math.abs(2 * vn(a, b) - 1); return 1.25 - r * 1.05 + 0.34 * ridge(x / 330, y / 330) + 0.16 * ridge(x / 140 + 9, y / 140) + 0.06 * vn(x / 50, y / 50); };
let CONT; function contours() { if (CONT) return CONT; const s = 8, nx = Math.ceil(W / s) + 14, ny = Math.ceil(H / s) + 14, g = []; for (let j = 0; j <= ny; j++) { g.push([]); for (let i = 0; i <= nx; i++) g[j].push(hgt(i * s - 50, j * s - 50)); } const out = []; for (let k = 0, lv = 0.12; lv < 1.75; lv += 0.042, k++) { const p = new Path2D(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = g[j][i], b = g[j][i + 1], d = g[j + 1][i + 1], e = g[j + 1][i], X = i * s - 50, Y = j * s - 50, q = []; const ed = (u, v, x0, y0, x1, y1) => { if ((u < lv) !== (v < lv)) { const f = (lv - u) / (v - u); q.push([lerp(x0, x1, f), lerp(y0, y1, f)]); } }; ed(a, b, X, Y, X + s, Y); ed(b, d, X + s, Y, X + s, Y + s); ed(d, e, X + s, Y + s, X, Y + s); ed(e, a, X, Y + s, X, Y); for (let m = 0; m + 1 < q.length; m += 2) { p.moveTo(...q[m]); p.lineTo(...q[m + 1]); } } out.push({ p, lv, k }); } return (CONT = out); }
const up = bez(0.1, 0.75, 0.15, 1);
export function peak(c, t) {
  bg(c, P.teal); const top = lerp(0.1, 1.8, up(ramp(t, -0.05, 1.25))), z = 1.06 - 0.03 * t; c.save(); c.translate(1180, 420); c.scale(z, z); c.translate(-1180, -420); contours().forEach(({ p, lv, k }) => { if (lv > top) return; c.strokeStyle = k % 5 === 0 ? 'rgba(242,239,233,0.62)' : 'rgba(242,239,233,0.27)'; c.lineWidth = k % 5 === 0 ? 2.6 : 1.5; c.stroke(p); }); c.restore();
  const v = Math.round(7495 * up(ramp(t, 0, 1.0))), s = String(v).padStart(4, '0'), o = { wg: lerp(300, 800, up(ramp(t, 0, 1.0))), wd: 100, tnum: true }, size = fit('0000', W - MX * 2 + 60, { ...o, wg: 800 }); text(c, s, W - MX + 22, H - 70, { ...o, size, fill: BONE, align: 'right' });
  text(c, 'Қуллаи Исмоили Сомонӣ', MX, 170, { size: 128, wg: 600, wd: 92, fill: BONE }); if (t > 1.0) { c.fillStyle = RED; const x = 1180 + (1180 - 1180) * z, y = 300; c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x + 30, y + 18); c.lineTo(x - 30, y + 18); c.closePath(); c.fill(); }
}

/* 5 — words, one measure, every width and weight */
const WORDS = [['баҳор', 800], ['кӯҳсор', 300], ['дӯстӣ', 600], ['моҳтоб', 400], ['ҷӯйбор', 700], ['хуршед', 500]];
const STATES = [{ l: 0.5, h: [1, 1, 1, 1, 1, 1] }, { l: 0.64, h: [1.35, 0.8, 0.75, 1.1, 1, 1.1] }, { l: 0.36, h: [0.8, 1.3, 1.15, 0.8, 0.95, 0.95] }, { l: 0.58, h: [0.8, 0.9, 1.35, 0.9, 0.85, 1.2] }];
export function words(c, t, beats) {
  bg(c, P.pink); let k = 0; beats.forEach((b) => { if (t >= b) k++; }); const A = STATES[Math.max(0, k - 1) % 4], B = STATES[k % 4], p = k ? whip(ramp(t, beats[k - 1], beats[k - 1] + 0.36)) : 1, hs = A.h.map((a, i) => lerp(a, B.h[i], p)), full = W - MX * 2 - 44, left = full * lerp(A.l, B.l, p), CW = [left, full - left], sum = [0, 1].map((q) => hs.filter((_, i) => i % 2 === q).reduce((a, b) => a + b)), Y = [0, 0];
  WORDS.forEach(([w, g], i) => { const q = i % 2, hh = (H - 52 - 40) * hs[i] / sum[q], cw = CW[q], x = MX + (q ? left + 44 : 0), sz = Math.min(hh * 0.99, fit(w, cw, { wg: g, wd: 75 }) * 0.995), wd = fitWd(w, cw, sz, g), y0 = 52 + Y[q]; Y[q] += hh; c.fillStyle = P.plum; c.fillRect(x, y0, cw, 3); text(c, w, x - sz * 0.02, y0 + (hh - sz * 0.93) / 2 + sz * 0.735, { size: sz, wg: g, wd, fill: i === 4 ? RED : P.plum }); });
}

/* 6 — the name, set like a dictionary entry */
export function title(c, t, T) {
  bg(c, P.indigo); const y = 590, w = 'НавХат', wg = 700, full = W - MX * 2 + 4, size = Math.min(690, fit(w, full, { wg, wd: 76 })), wd = fitWd(w, full, size, wg), x = MX - 30, L = line(w, { size, wg, wd }), n = T.type.filter((b) => t >= b).length, X = (i) => x + (i < 6 ? L.items[i].x : L.width);
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); L.items.slice(0, n).forEach((it, i) => glyph(c, w[i], x + it.x, y, size, { wg, wd, fill: BONE })); c.restore();
  // the caret writes the name, drops to the baseline and draws the line it is named after
  const cw = 18, x2 = X(3) + 34, cx = Math.min(X(n) + 10, W - MX - cw + 12), top = y - 0.75 * size, bot = y + 0.06 * size, d = t > T.c - 0.3 ? whip(ramp(t, T.c - 0.3, T.c)) : 0, q = t > T.c ? whip(ramp(t, T.c, T.c + 0.42)) : 0;
  const def = (X0, X1, rows) => { c.fillStyle = P.sky; c.fillRect(X0, 712, X1 - X0, 3); rows.forEach(([s, g], i) => text(c, s, X0, 818 + i * 92, { size: 76, wg: g, fill: i ? P.sky : BONE })); };
  if (n >= 3) def(MX, x2 - 60, [['нав, сифат', 700], ['новый', 300], ['new', 300]]); if (n === 6) def(x2, W - MX, [['хат, исм', 700], ['письмо, почерк, линия', 300], ['writing, hand, line', 300]]);
  rectOf(c, q > 0 ? [lerp(cx, -60, q), 707, lerp(cx + cw, W + 60, q), 720] : [cx, lerp(top, 707, d), cx + cw, lerp(bot, 720, d)]);
}

/* 8 — the price */
export function price(c, t, pat) {
  bg(c, P.saffron); const size = 1180, nm = '0', x = 70, y = 966; c.save(); const g = line('0', { size, wg: 800, wd: 112 }); if (pat) { c.save(); c.translate(x, y); c.scale(size / 1000, size / 1000); c.clip(glyphP('0', 112, 800)); c.scale(1000 / size, 1000 / size); c.drawImage(pat, 0, 0, 1920, 1080, -120 - t * 26, -1000, 1920, 1080); c.restore(); } else text(c, g, x, y, { fill: RED }); c.restore();
  text(c, 'сомонӣ', 922, 590, { size: 268, wg: 700, wd: 84, fill: INK }); if (t > 0.5) { text(c, 'Ройгон. Бесплатно. Free.', 930, 730, { size: 78, wg: 500, fill: INK }); }
}
import { glyphPath as glyphP0 } from './look.mjs'; const glyphP = (ch, wd, wg) => glyphP0(gname(ch), wd, wg);
const FOR = ['мактаб', 'нонвой', 'китоб', 'дӯкон', 'шифохона', 'рӯзнома', 'барнома', 'чойхона', 'ту'];
export function everyone(c, t, step) {
  const last = FOR.length - 1, pal = [[P.teal, BONE], [P.pink, P.plum], [P.indigo, P.sky], [P.saffron, INK], [P.green, P.saffron], [P.sky, P.indigo], [P.plum, P.pink], ['#E9431E', BONE], [RED, BONE]], k = Math.min(last, Math.floor(t / step + 1e-6)), [f, ink] = pal[k], cw = 22, full = W - MX * 2 - cw - 22; bg(c, f);
  text(c, 'Барои', MX - 10, 300, { size: 310, wg: 300, fill: ink }); const w = FOR[k], wg = 800, size = Math.min(k === last ? 740 : 560, fit(w, full, { wg, wd: 75 })), wd = fitWd(w, full, size, wg), y = k === last ? 868 : 890, x = MX - size * 0.04; text(c, w, x, y, { size, wg, wd, fill: ink });
  const e = x + measure(w, { size, wg, wd }) + 22, u = t - last * step; if (k < last || u < 0.3 || u > 0.55) rectOf(c, [e, y - size * (k === last ? 0.6 : 0.76), e + cw, y + size * 0.1], k === last || k === 7 ? BONE : RED);
}
