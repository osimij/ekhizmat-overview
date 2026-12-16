// NavJovid at work: the real eKhizmat portal, then everyone else.
import { loadImage } from '@napi-rs/canvas';
import { W, H, C, lerp, clamp, io, ramp, move, rect, fill, squircle, outQuint } from './kit.mjs';
import { text, line, measure, gname, glyphPath } from './type.mjs';
const dir = new URL('./build/shots/', import.meta.url).pathname;
const [desk, phone, mob] = await Promise.all(['cit-d', 'cit-m', 'mob'].map((n) => loadImage(dir + n + '.png')));
const CW = 560, GAP = 32, PITCH = CW + GAP;

const fit = (x, s, y, w, o) => { const size = w / measure(s, { size: 1, ...o }); text(x, s, o.x ?? 40, y, { ...o, size }); return size; };
function rose(x, ch, cx, cy, r, n, size, c, o = {}) { for (let i = 0; i < n; i++) { x.save(); x.translate(cx, cy); x.rotate((i / n) * Math.PI * 2 + (o.rot || 0)); const a = measure(ch, { size, wg: o.wg ?? 800, wd: o.wd ?? 100 }); text(x, ch, -a / 2, -r, { size, wg: o.wg ?? 800, wd: o.wd ?? 100, fill: c }); x.restore(); } }
const P = { // every card is drawn in a 560-wide box of height h
  desk: { h: 350, img: desk }, phone: { h: 1212, img: phone }, mob: { h: 1212, img: mob },
  bread: { h: 700, bg: C.zar, d: (x) => { fit(x, 'Нони', 190, 480, { wg: 800, fill: C.zarD }); fit(x, 'гарм', 400, 480, { wg: 800, fill: C.zarD }); text(x, 'Ҳар субҳ аз соати 6:00', 40, 655, { size: 36, wg: 500, fill: C.zarD }); } },
  menu: { h: 760, bg: C.white, d: (x) => { text(x, 'Чойхона', 40, 120, { size: 92, wg: 700, fill: C.anor }); [['Оши палов', 35], ['Қурутоб', 28], ['Манту', 30], ['Самбӯса', 8], ['Шӯрбо', 25], ['Чойи кабуд', 5]].forEach(([a, b], i) => { text(x, a, 40, 250 + i * 72, { size: 44, wg: 500, fill: C.ink }); text(x, String(b), 520, 250 + i * 72, { size: 44, wg: 500, tnum: true, fill: C.ink, align: 'right' }); }); text(x, 'сомонӣ', 520, 715, { size: 30, wg: 400, fill: C.mute, align: 'right' }); } },
  navruz: { h: 760, bg: C.sabzD, d: (x) => { rose(x, 'Ӯ', 280, 300, 92, 8, 170, C.sabz); text(x, 'Наврӯз', 40, 640, { size: 130, wg: 800, fill: C.white }); text(x, '21 март', 40, 712, { size: 48, wg: 400, fill: C.sabz }); } },
  road: { h: 430, bg: '#0B57D0', d: (x) => { [['↑', 'Душанбе'], ['←', 'Хуҷанд'], ['→', 'Хоруғ']].forEach(([a, b], i) => { text(x, a, 40, 130 + i * 116, { size: 84, wg: 700, fill: C.white }); text(x, b, 165, 130 + i * 116, { size: 84, wg: 600, wd: 92, fill: C.white }); }); } },
  book: { h: 800, bg: C.anorD, d: (x) => { text(x, 'Фирдавсӣ', 40, 92, { size: 46, wg: 400, fill: C.anorL }); fit(x, 'Шоҳ', 560, 480, { wg: 800, fill: C.anor }); fit(x, 'нома', 748, 480, { wg: 800, fill: C.anor }); } },
  school: { h: 560, bg: C.lojD, d: (x) => { fit(x, 'АБВГҒ', 180, 480, { wg: 300, fill: C.lojL }); fit(x, 'ABCDE', 320, 480, { wg: 800, fill: C.white }); text(x, 'Мактаби №12', 40, 510, { size: 46, wg: 500, fill: C.lojL }); } },
  train: { h: 520, bg: C.fir, d: (x) => { fit(x, '07:45', 215, 480, { wg: 700, wd: 88, tnum: true, fill: C.firD }); text(x, 'Душанбе – Кӯлоб', 40, 400, { size: 54, wg: 600, fill: C.firD }); text(x, 'Роҳи 3', 40, 470, { size: 46, wg: 400, fill: C.firD }); } },
  pharm: { h: 470, bg: C.white, d: (x) => { rect(x, 230, 60, 100, 220, '#12A150'); rect(x, 170, 120, 220, 100, '#12A150'); text(x, 'Дорухона', 280, 405, { size: 96, wg: 700, fill: C.ink, align: 'center' }); } },
  love: { h: 700, bg: C.gul, d: (x) => { rose(x, 'ҳ', 280, 350, 96, 12, 210, C.gulD, { wg: 700 }); } },
  free: { h: 560, bg: C.ink, d: (x) => { fit(x, 'дӯстӣ', 330, 480, { wg: 800, fill: C.zar }); text(x, 'дружба', 40, 440, { size: 48, wg: 400, fill: C.white }); text(x, 'friendship', 40, 505, { size: 48, wg: 400, fill: C.white }); } },
  num: { h: 600, bg: C.loj, d: (x) => { fit(x, '12345', 220, 480, { wg: 800, fill: C.white }); fit(x, '67890', 400, 480, { wg: 800, fill: C.white }); text(x, '1 250,00 сомонӣ', 40, 535, { size: 54, wg: 500, fill: C.lojL }); } },
  water: { h: 760, bg: '#DDF6FA', d: (x) => { text(x, 'Об', 280, 440, { size: 400, wg: 300, wd: 110, fill: C.firD, align: 'center' }); text(x, 'аз чашмаи кӯҳ', 280, 560, { size: 50, wg: 500, fill: C.firD, align: 'center' }); text(x, '0,5 л', 280, 705, { size: 40, wg: 400, fill: C.firD, align: 'center' }); } },
  ticket: { h: 430, bg: C.zarD, d: (x) => { fit(x, 'Театр', 165, 480, { wg: 800, fill: C.zar }); text(x, 'Қатори 5', 40, 290, { size: 60, wg: 400, fill: C.zar }); text(x, 'Ҷойи 12', 40, 370, { size: 60, wg: 400, fill: C.zar }); text(x, '19:00', 520, 370, { size: 60, wg: 700, tnum: true, fill: C.white, align: 'right' }); } },
  rudaki: { h: 620, bg: C.white, d: (x) => { ['Бӯи ҷӯи', 'Мӯлиён', 'ояд ҳаме'].forEach((v, i) => text(x, v, 36, 140 + i * 122, { size: 118, wg: 300, wd: 92, fill: C.loj })); text(x, 'Рӯдакӣ', 40, 575, { size: 46, wg: 700, fill: C.loj }); } },
  count: { h: 640, bg: C.sabz, d: (x) => { [['Як', 300], ['ду', 500], ['се', 800]].forEach(([v, w], i) => text(x, v, 36, 190 + i * 185, { size: 220, wg: w, fill: C.sabzD })); } },
  tea: { h: 620, bg: C.lojL, d: (x) => { fit(x, 'Чой', 330, 480, { wg: 800, fill: C.lojD }); text(x, 'кабуд', 40, 470, { size: 76, wg: 300, fill: C.lojD }); text(x, 'сиёҳ', 40, 560, { size: 76, wg: 800, fill: C.lojD }); } },
  bus: { h: 500, bg: C.zar, d: (x) => { text(x, '8', 34, 330, { size: 400, wg: 800, fill: C.zarD }); text(x, 'Вокзал – Бозор', 40, 440, { size: 60, wg: 600, fill: C.zarD }); } },
  fruit: { h: 480, bg: C.anorL, d: (x) => { fit(x, 'Анор', 200, 480, { wg: 800, fill: C.anorD }); text(x, '18 сомонӣ', 40, 350, { size: 72, wg: 500, tnum: true, fill: C.anorD }); text(x, '1 кг', 40, 430, { size: 50, wg: 400, fill: C.anorD }); } },
  pat: { h: 560, bg: C.anor, d: (x) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) rose(x, 'Ҷ', 70 + i * 140, 70 + j * 140, 4, 4, 78, (i + j) % 2 ? C.white : C.anorD, { rot: (i + j) % 2 ? 0 : Math.PI / 4 }); } },
};
const COLS = [
  ['menu', 'road', 'navruz', 'num', 'ticket'], ['book', 'mob', 'train', 'pat'], ['bread', 'school', 'DESK', 'rudaki', 'water'],
  ['love', 'phone', 'free', 'road'], ['count', 'fruit', 'pharm', 'tea', 'bus'],
];
P.DESK = { h: 350, img: desk };
const LAY = COLS.map((c) => { let y = 0; const a = c.map((n) => { const r = [n, y]; y += P[n].h + GAP; return r; }); return { a, len: y }; });
const DESKY = LAY[2].a.find((v) => v[0] === 'DESK')[1] + 175;

function card(ctx, n, x, y, z) {
  const c = P[n]; ctx.save(); squircle(ctx, x, y, CW, c.h, n === 'phone' || n === 'mob' ? 64 : n === 'DESK' ? 14 : 26); ctx.clip();
  if (c.img) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c.img, x, y, CW, c.h); }
  else { rect(ctx, x, y, CW, c.h, c.bg); ctx.translate(x, y); c.d(ctx); }
  ctx.restore();
}
// One take: the portal full frame, then the camera backs away into a wall of other people's work.
function shot(ctx, t) {
  fill(ctx, '#E4E5E8');
  const pull = io(clamp((t - 2.1) / 1.9)), z0 = (W * 0.86) / CW, z = Math.exp(lerp(Math.log(z0 * (1 + 0.035 * clamp(t / 2.4))), Math.log(0.62), pull));
  const enter = 1 - move(t, 0, 0.8), roll = Math.max(0, t - 2.4), sp = roll < 1.5 ? roll * roll / 3 : roll - 0.75; // ease the columns up to speed
  ctx.save(); ctx.translate(W / 2, H / 2 + enter * 1150); ctx.scale(z, z); ctx.rotate(0);
  const cx = 2 * PITCH + CW / 2; ctx.translate(-cx, -DESKY);
  const hw = W / 2 / z + 40, hh = H / 2 / z + 40;
  LAY.forEach((L, k) => {
    const x = k * PITCH, off = (k % 2 ? 1 : -1) * sp * (k === 2 ? 120 : 190) + (k % 2 ? 260 : k === 2 ? 0 : -140);
    if (Math.abs(x + CW / 2 - cx) > hw + CW / 2) return;
    const top = DESKY - hh, n0 = Math.floor((top - off) / L.len) - 1;
    for (let r = n0; r < n0 + 5; r++) for (const [n, y0] of L.a) { const y = y0 + r * L.len + off; if (y > DESKY + hh || y + P[n].h < top) continue; card(ctx, n, x, y, z); }
  });
  ctx.restore();
}
export const productShot = shot, wall = shot;
