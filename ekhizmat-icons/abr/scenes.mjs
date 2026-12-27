/* The still lifes. Grid 240 × 240, everything stands on y = 222.
   One rule for the choice of things: what a person really holds, signs, sits on or takes home. */
import { DYE as D, P, mv, rot, flip, ell, rr, poly, curve, band, ring } from './loom.mjs';
const { anor, gul, zafar, barg, firuza, nil, tut, chor, silk } = D;
const G = 222;
const round = (cx, w, y, h) => x => y + h * ((x - cx) / w) ** 2;   // a shade line that follows a round form
const above = (c, y, amp) => ({ c, y, amp, from: 'above' });
const below = (c, y, amp) => ({ c, y, amp });
const spot = (c, x, y, rx, ry, amp, shape) => ({ c, x, y, rx, ry, amp, shape });
const ball = (s, cx, cy, r, c) => s.form(ell(cx, cy, r, r), c.m, [above(c.l, round(cx, r, cy, -r * .5), r * .9), below(c.d, round(cx, r, cy + r * .95, -r * .8), r * .8)]);

/* a folded кӯрпача: a plump slab of dyed cloth with its fold on one side */
function quilt(s, x, y, w, h, [base, one, two, deep], xs, rx){
  const L = xs.flatMap(cx => [spot(one, cx, y + h / 2, rx, h * .36, h * .34), spot(two, cx, y + h / 2, rx * .5, h * .13, h * .24)]);
  s.form(rr(x, y, w, h, h * .46), base, [...L, below(deep, y + h - 1, h * .42)]);
  s.form(band(P(`M${x + 13} ${y + h / 2}L${x + w - 13} ${y + h / 2}`), 2.4), deep);
}
const goldRing = (s, cx, cy, r, w) => { s.form(ring(cx, cy, r, w), zafar.m, [above(zafar.l, round(cx, r, cy - r * .1, 10), r * .8), below(zafar.d, round(cx, r, cy + r * .9, -r * .6), r * .7)]); return s.cloth; };
const arcPiece = (cx, cy, r, w, a0, a1) => { const o = []; for (let i = 0; i <= 8; i++){ const a = (a0 + (a1 - a0) * i / 8) * Math.PI / 180; o.push([cx + (r + .6) * Math.cos(a), cy + (r + .6) * Math.sin(a)]); } for (let i = 8; i >= 0; i--){ const a = (a0 + (a1 - a0) * i / 8) * Math.PI / 180; o.push([cx + (r - w - .6) * Math.cos(a), cy + (r - w - .6) * Math.sin(a)]); } return [...o.map((p, i) => [i ? 'L' : 'M', ...p]), ['Z']]; };

function passport(s, p, x, y, w, h){
  s.form(p(rr(x, y, w, h, 10)), anor.m, [above(anor.l, y + 14, 26), below(anor.d, y + h - 2, 50)]);
  s.form(p(ring(x + w / 2, y + h * .4, w * .24, w * .06)), zafar.l); s.form(p(ell(x + w / 2, y + h * .4, w * .09)), zafar.l); s.form(p(rr(x + w * .25, y + h * .73, w * .5, 7, 3)), zafar.l);
}

export const SCENES = {};

/* Two rings on the dowry: a stack of folded кӯрпача. */
SCENES.wedding = s => {
  goldRing(s, 146, 72, 47, 12); const b = s.cloth;
  goldRing(s, 94, 72, 47, 12);
  s.again(arcPiece(146, 72, 47, 12, 108, 142), b);
  quilt(s, 30, 118, 180, 34, [gul.l, silk.l, gul.m, gul.m], [60, 120, 180], 24);
  quilt(s, 16, 152, 204, 35, [zafar.l, anor.m, silk.p, zafar.m], [16, 84, 152, 220], 27);
  quilt(s, 24, 187, 198, 35, [anor.m, silk.l, anor.d, anor.d], [56, 123, 190], 27);
};
/* The same stack, shared out: one ring on each half. */
SCENES.divorce = s => {
  goldRing(s, 62, 112, 41, 11); goldRing(s, 178, 112, 41, 11);
  quilt(s, 18, 152, 92, 35, [zafar.l, anor.m, silk.p, zafar.m], [42, 106], 26);
  quilt(s, 12, 187, 98, 35, [anor.m, silk.l, anor.d, anor.d], [46, 110], 26);
  quilt(s, 130, 152, 92, 35, [zafar.l, anor.m, silk.p, zafar.m], [134, 198], 26);
  quilt(s, 130, 187, 98, 35, [anor.m, silk.l, anor.d, anor.d], [130, 194], 26);
};
/* The гаҳвора with its cover over the carrying bar. */
SCENES.baby = s => {
  const rocker = P('M14 176C10 172 4 176 7 182C34 236 206 236 233 182C236 176 230 172 226 176C186 214 54 214 14 176Z');
  for (const x of [46, 194]){ s.form(rr(x - 7, 34, 14, 176, 7), chor.m, [above(chor.l, 80, 60), below(chor.d, 206, 40)]); }
  s.form(rocker, chor.m, [below(chor.d, x => 222 - ((x - 120) / 26) ** 2, 18)]);
  s.form(rr(36, 128, 168, 62, 20), chor.l, [below(chor.m, 186, 26)]);
  s.form(rr(48, 144, 144, 32, 8), silk.l, [72, 120, 168].flatMap(x => [spot(firuza.m, x, 160, 19, 13, 8, 'diamond'), spot(zafar.l, x, 160, 8, 4, 5)]));
  s.form(rr(18, 30, 204, 16, 7), chor.m, [above(chor.l, 38, 9)]);
  ball(s, 18, 38, 13, zafar); ball(s, 222, 38, 13, zafar);
  s.form(P('M84 18H156C164 18 168 23 169 30C172 62 182 96 194 122C199 133 189 141 179 136C169 131 160 133 151 139C141 146 130 145 120 139C110 145 99 146 89 139C80 133 71 131 61 136C51 141 41 133 46 122C58 96 68 62 71 30C72 23 76 18 84 18Z'), gul.m, [
    spot(silk.l, 120, 82, 31, 40, 20, 'diamond'), spot(anor.m, 120, 82, 18, 19, 13, 'diamond'), spot(zafar.l, 120, 82, 7, 5, 6),
    spot(silk.l, 70, 112, 15, 20, 14, 'diamond'), spot(silk.l, 170, 112, 15, 20, 14, 'diamond'), spot(anor.m, 70, 112, 7, 7, 7), spot(anor.m, 170, 112, 7, 7, 7),
    above(gul.l, 32, 22), below(gul.d, 142, 22)]);
};
/* пирамидка and the first letter. */
SCENES.kindergarten = s => {
  let y = G; [[172, zafar], [146, firuza], [120, gul], [94, barg]].forEach(([w, c]) => { y -= 36; const x = 100;
    s.form(rr(x - w / 2, y, w, 36, 16.5), c.m, [above(c.l, round(x, w / 2, y + 13, 5), 20), below(c.d, round(x, w / 2, y + 35, -8), 20)]); });
  ball(s, 100, 48, 31, anor);
  s.form(rr(158, 154, 68, 68, 11), silk.l, [below(silk.d, 216, 40)]);
  s.form(P('M174 168H211V178.500H186V183.500H196C208 183.500 215 188 215 196C215 204 208 208.500 196 208.500H174ZM186 192V200H195C200 200 203 199 203 196C203 193 200 192 195 192Z'), nil.m, [below(nil.d, 206, 26)]);
};
/* The bell of 1 September beside the Алифбо. */
SCENES.school = s => {
  s.form(rr(20, 34, 142, 188, 13), nil.d);
  s.form(rr(32, 34, 130, 188, 12), nil.m, [above(nil.l, 60, 60), below(nil.d, 214, 60)]);
  s.form(P('M50 132L82 54H106L138 132H117L110.500 114H77.500L71 132ZM83.500 97.500H104.500L94 68Z'), silk.p, [below(zafar.l, 130, 34)]);
  s.form(rr(163, 62, 22, 50, 10), chor.m, [below(chor.d, 100, 26)]);
  s.form(P('M174 98C146 98 140 126 138 152C136 178 126 188 116 198H232C222 188 212 178 210 152C208 126 202 98 174 98Z'), zafar.m, [above(zafar.l, round(174, 44, 128, 20), 40), below(zafar.d, round(174, 58, 200, -24), 44)]);
  s.form(ell(174, 211, 12, 11), chor.m, [below(chor.d, 214, 10)]);
  s.form(rr(112, 192, 124, 17, 8), zafar.m, [below(zafar.d, 204, 9)]);
  s.form(P('M172 98C160 112 150 128 142 134L160 138L166 150C172 134 176 114 178 100Z'), anor.d);
  s.form(P('M176 98C188 112 196 126 206 132L190 138L184 150C178 134 174 114 172 100Z'), anor.m, [below(anor.d, 142, 24)]);
  for (const k of [0, 1]){ const d = P('M174 94C160 70 134 66 130 82C127 96 136 112 150 110C160 109 168 102 174 94Z'); s.form(k ? flip(d, 174) : d, anor.m, [above(anor.l, 88, 18), below(anor.d, 108, 14)]); }
  s.form(ell(174, 95, 11, 11), anor.m, [below(anor.d, 100, 12)]);
};
/* The key by a carved door, the light already on. */
SCENES.home = s => {
  const arch = (x, y, w, b) => P(`M${x} ${b}V${y + w * .5}C${x} ${y + w * .24} ${x + w * .3} ${y + w * .13} ${x + w / 2} ${y}C${x + w * .7} ${y + w * .13} ${x + w} ${y + w * .24} ${x + w} ${y + w * .5}V${b}Z`);
  const leaf = (d, c, x, w) => s.inside(d, c.m, [above(c.l, 92, 46), below(c.d, 206, 60),
    ...[[96, 34], [140, 60]].map(([y, h]) => s.inside(rr(x, y, w, h, 6), firuza.d, [spot(zafar.l, x + w / 2, y + h / 2, w * .34, h * .34, 8, 'diamond')]))]);
  s.form(arch(14, 12, 172, 208), nil.m, [above(nil.l, 66, 50), below(nil.d, 206, 90)]);
  s.form(arch(34, 38, 132, 208), zafar.p, [below(zafar.l, 160, 90), below(zafar.m, 214, 60),
    leaf(P('M34 20H84V208H34Z'), firuza, 43, 32), leaf(P('M130 20H170V208H130Z'), firuza, 138, 22)]);
  s.form(rr(6, 204, 188, 18, 6), silk.m, [s.inside(P('M84 200H130L146 226H68Z'), zafar.l, [below(zafar.m, 222, 10)]), below(silk.d, 222, 8)]);
  const k = 196;
  s.form(rr(k, 176, 32, 13, 4), anor.m, [below(anor.d, 188, 9)]); s.form(rr(k, 200, 26, 13, 4), anor.m, [below(anor.d, 212, 9)]);
  s.form(rr(k - 8, 138, 15, 84, 6), anor.m, [below(anor.d, 214, 50)]);
  s.form(ring(k, 114, 33, 14), anor.m, [above(anor.l, 108, 28), below(anor.d, 146, 24)]);
};
/* The round car with its new number plate. */
SCENES.car = s => {
  for (const x of [26, 176]) s.form(rr(x, 180, 38, 42, 12), nil.d);
  for (const x of [24, 216]) s.form(ell(x, 108, 13, 10), nil.m, [below(nil.d, 112, 10)]);
  s.form(P('M50 122C54 70 72 38 120 38C168 38 186 70 190 122Z'), nil.m, [above(nil.l, round(120, 70, 58, 24), 24)]);
  s.form(P('M66 116C70 78 84 56 120 56C156 56 170 78 174 116Z'), nil.p, [above(silk.p, 82, 30), below(nil.l, 116, 26)]);
  s.form(P('M10 164C10 126 34 108 64 106C84 100 156 100 176 106C206 108 230 126 230 164V184C230 196 222 202 212 202H28C18 202 10 196 10 184Z'), nil.m, [above(nil.l, round(120, 110, 122, 26), 34), below(nil.d, 204, 44)]);
  for (const x of [48, 192]) { s.form(ell(x, 148, 21, 21), nil.d); s.form(ell(x, 148, 16, 16), zafar.l, [above(silk.p, 148, 14), below(zafar.m, 162, 12)]); }
  s.form(rr(84, 134, 72, 9, 4), nil.d); s.form(rr(84, 149, 72, 9, 4), nil.d);
  s.form(rr(66, 172, 108, 32, 8), silk.p, [below(silk.d, 204, 14)]);
  [[78, 16], [98, 26], [128, 14], [147, 15]].forEach(([x, w]) => s.form(rr(x, 182, w, 11, 3), nil.d));
};
/* The home tied in a cloth: бӯғча, the carpet and the plant from the window. */
SCENES.move = s => {
  const c = d => rot(d, -9, 62, 130);
  s.form(c(rr(34, 26, 54, 200, 12)), anor.m, [above(anor.l, 60, 40), ...[84, 132].flatMap(y => [spot(silk.l, 56, y, 20, 17, 10, 'diamond'), spot(anor.d, 56, y, 9, 6, 6)]), below(anor.d, 214, 40)]);
  s.form(c(ell(61, 30, 27, 11)), anor.d); s.form(c(ring(61, 30, 20, 4, 8)), silk.l); s.form(c(ell(61, 30, 8, 3)), silk.l);
  s.form(band(P('M186 126C186 104 184 84 188 62'), 5), barg.d);
  [[P('M188 84C168 82 154 68 152 48C172 48 188 62 188 84Z')], [P('M187 66C184 44 194 26 212 18C218 38 208 58 187 66Z')], [P('M187 104C206 104 224 92 228 74C208 72 190 84 187 104Z')]].forEach(([d]) => s.form(d, barg.m, [above(barg.l, 56, 24), below(barg.d, 96, 18)]));
  s.form(poly([[158, 112], [218, 112], [210, 180], [166, 180]], 6), zafar.d, [above(zafar.m, 124, 24)]);
  s.form(P('M44 196C44 150 78 122 124 118C172 122 206 150 206 196C206 214 196 222 180 222H70C54 222 44 214 44 196Z'), tut.m, [above(tut.l, round(125, 82, 128, 30), 34),
    spot(zafar.l, 125, 178, 36, 36, 18, 'diamond'), spot(tut.d, 125, 178, 22, 20, 12, 'diamond'), spot(silk.p, 125, 178, 9, 6, 6), spot(zafar.l, 66, 186, 13, 18, 10, 'diamond'), spot(zafar.l, 184, 186, 13, 18, 10, 'diamond'), below(tut.d, 222, 26)]);
  s.form(P('M124 118C100 116 76 104 72 84C70 74 78 72 86 76C104 84 120 98 124 118Z'), tut.m, [above(tut.l, 92, 18), below(tut.d, 116, 10)]);
  s.form(P('M126 118C150 116 172 106 178 86C181 76 173 72 164 76C146 84 130 98 126 118Z'), tut.m, [above(tut.l, 92, 18), below(tut.d, 116, 10)]);
  s.form(rr(108, 104, 34, 24, 10), tut.m, [below(tut.d, 124, 16)]);
};
/* A vacancy: an empty chair and the pass that waits on it. */
SCENES.job = s => {
  s.form(rr(110, 150, 20, 48, 6), firuza.d);
  s.form(band(P('M120 192C96 192 66 196 50 208'), 13), firuza.d); s.form(band(P('M120 192C144 192 174 196 190 208'), 13), firuza.d); s.form(rr(113, 186, 14, 26, 6), firuza.d);
  for (const x of [48, 120, 192]) s.form(ell(x, 212, 10, 10), nil.m, [below(nil.d, 216, 8)]);
  s.form(rr(58, 14, 124, 112, 34), firuza.m, [above(firuza.l, round(120, 62, 40, 16), 40), below(firuza.d, 126, 50)]);
  s.form(rr(40, 126, 160, 36, 17), firuza.m, [above(firuza.l, 138, 14), below(firuza.d, 160, 22)]);
  s.form(band(P('M146 14C140 40 154 66 166 86'), 7), anor.m, [below(anor.d, 86, 40)]); s.form(band(P('M176 26C182 46 178 68 170 86'), 7), anor.m, [below(anor.d, 86, 30)]);
  s.form(rr(160, 80, 16, 14, 5), zafar.m);
  s.form(rr(140, 90, 56, 74, 10), silk.p, [below(silk.d, 162, 30)]);
  s.form(ell(168, 112, 9.5, 9.5), nil.m); s.form(P('M150 136C150 126 158 123 168 123C178 123 186 126 186 136Z'), nil.m);
  s.form(rr(150, 144, 36, 6, 3), zafar.m);
};
/* Time for tea: the чойник, a пиёла and the тоқӣ taken off. */
SCENES.retirement = s => {
  s.form(ring(172, 138, 40, 13, 42), nil.m, [above(nil.l, 118, 20), below(nil.d, 170, 40)]);
  s.form(P('M62 160C34 158 34 124 26 104C22 94 14 92 10 92C12 80 32 76 42 88C54 102 52 124 78 122Z'), nil.m, [above(nil.l, 106, 24), below(nil.d, 158, 20)]);
  s.form(P('M78 78C82 54 98 48 116 48C134 48 150 54 154 78C146 88 86 88 78 78Z'), nil.m, [above(nil.l, 62, 14), below(nil.d, 84, 10)]);
  ball(s, 116, 38, 12, zafar);
  s.form(P('M46 146C46 98 80 74 116 74C152 74 186 98 186 146C186 178 174 200 158 214C151 220 145 222 136 222H96C87 222 81 220 74 214C58 200 46 178 46 146Z'), nil.m, [above(nil.l, round(116, 68, 98, 36), 40), below(nil.d, round(116, 68, 218, -50), 60),
    spot(silk.p, 116, 138, 38, 32, 18), spot(anor.m, 116, 138, 21, 17, 11), spot(zafar.l, 116, 138, 8, 5, 5)]);
  s.form(P('M128 188C132 158 152 144 178 144C204 144 224 158 228 188Z'), tut.d, [spot(silk.p, 178, 170, 14, 11, 9, 'diamond'), spot(silk.p, 142, 182, 9, 8, 7, 'diamond'), spot(silk.p, 214, 182, 9, 8, 7, 'diamond')]);
  s.form(rr(124, 186, 108, 36, 9), tut.d, [above(tut.m, 192, 10), ...[142, 166, 190, 214].map(x => spot(silk.p, x, 206, 9, 6, 6))]);
};
/* The first stall, the awning cut from the same cloth. */
SCENES.biz = s => {
  s.form(rr(28, 60, 184, 110, 6), barg.d);
  for (const x of [28, 202]) s.form(rr(x, 60, 10, 110, 3), chor.m, [below(chor.d, 160, 60)]);
  // bread
  [[176, 142, 27, 9], [176, 128, 27, 9], [176, 114, 27, 9]].forEach(([x, y, a, b]) => s.form(rr(x - a, y - b, 2 * a, 2 * b, 8), zafar.m, [above(zafar.l, y - 2, 8), below(chor.m, y + 9, 7)]));
  // pomegranates
  [[62, 132], [104, 132], [83, 100]].forEach(([x, y]) => { s.form(poly([[x - 9, y - 30], [x - 3, y - 24], [x, y - 31], [x + 3, y - 24], [x + 9, y - 30], [x + 6, y - 14], [x - 6, y - 14]], 1.5), anor.m); ball(s, x, y, 21, anor); });
  s.form(rr(14, 148, 212, 74, 12), chor.m, [above(chor.l, 158, 12), below(chor.d, 220, 40)]);
  s.form(rr(30, 172, 180, 36, 8), silk.l, [62, 120, 178].flatMap(x => [spot(barg.m, x, 190, 25, 15, 9, 'diamond'), spot(zafar.l, x, 190, 11, 5, 5)]));
  const w = 34; for (let i = 0; i < 6; i++){ const x = 18 + i * w, c = i % 2 ? silk : barg;
    s.form(P(`M${x} 34H${x + w}V74C${x + w} 98 ${x} 98 ${x} 74Z`), c.l === silk.l ? silk.l : barg.m, i % 2 ? [below(silk.d, 90, 22)] : [above(barg.l, 48, 22), below(barg.d, 92, 26)]); }
  s.form(rr(14, 20, 212, 20, 9), zafar.m, [below(zafar.d, 38, 11)]);
};
/* Apricots from one's own land. */
SCENES.farm = s => {
  s.form(band(P('M120 96C116 70 124 44 148 22'), t => 8 - 3 * t), chor.m, [below(chor.d, 80, 30)]);
  s.form(P('M130 56C104 60 80 46 72 18C102 12 126 28 130 56Z'), barg.m, [above(barg.l, 32, 22), below(barg.d, 56, 18)]);
  s.form(P('M136 44C146 16 172 6 200 14C196 40 166 58 136 44Z'), barg.m, [above(barg.l, 20, 18), below(barg.d, 46, 16)]);
  s.form(P('M126 78C144 62 172 62 188 80C172 98 144 98 126 78Z'), barg.m, [above(barg.l, 74, 14), below(barg.d, 92, 12)]);
  const ap = (x, y, r = 28) => { s.form(ell(x, y, r, r * .96), zafar.m, [above(zafar.l, round(x, r, y - 2, -12), 26), below(zafar.d, round(x + 6, r, y + 24, -18), 26)]); s.form(band(P(`M${x + 2} ${y - r * .86}C${x + 12} ${y - r * .4} ${x + 12} ${y + r * .2} ${x + 7} ${y + r * .6}`), t => 2.6 * (1 - t) + .4), zafar.d); };
  [[62, 112], [116, 104], [172, 114]].forEach(p => ap(...p)); [[38, 136], [90, 134], [146, 134], [202, 136]].forEach(p => ap(...p, 27));
  s.form(rr(22, 144, 196, 74, 6), chor.d);
  [146, 174, 202].forEach((y, i) => s.form(rr(12, y, 216, i === 2 ? 20 : 23, 5), chor.m, [above(chor.l, y + 7, 12), below(chor.d, y + 24, 10)]));
  for (const x of [30, 192]) s.form(rr(x, 142, 18, 80, 5), chor.l, [below(chor.m, 212, 60)]);
};
/* Mountains go along in the suitcase. */
SCENES.abroad = s => {
  s.form(P('M64 48V30C64 18 72 12 84 12H120C132 12 140 18 140 30V48H126V34C126 28 124 26 118 26H86C80 26 78 28 78 34V48Z'), chor.m, [below(chor.d, 46, 24)]);
  for (const x of [32, 146]) s.form(rr(x, 200, 24, 22, 6), nil.d);
  s.form(rr(10, 42, 186, 170, 24), nil.p, [above(firuza.l, 78, 44),
    s.inside(ell(142, 92, 20), zafar.l, [below(zafar.m, 104, 14)]),
    s.inside(P('M150 108C153 104 157 104 160 108L250 240H60Z'), nil.l, [above(silk.p, x => 128 + Math.abs(x - 155) * .35, 30), below(nil.m, 214, 60)]),
    s.inside(P('M78 82C81 77 85 77 88 82L186 240H-20Z'), nil.m, [above(silk.p, x => 108 + Math.abs(x - 83) * .35, 38), below(nil.d, 214, 80)])]);
  passport(s, d => rot(d, 9, 186, 170), 144, 116, 80, 106);
};
/* A passport coming loose from the weave. */
SCENES.lost = s => {
  s.form(rot(rr(50, 14, 140, 320, 18), -5, 120, 80), 'none', [{ ...above(anor.l, 170, 76), o: .45 }, above(anor.l, 150, 64), above(anor.m, 132, 56), above(anor.d, 24, 16)]);
  const e = d => rot(d, -5, 120, 80);
  s.form(e(ring(120, 76, 32, 8)), zafar.l, [below(zafar.m, 102, 26)]); s.form(e(ell(120, 76, 12)), zafar.l, [below(zafar.m, 84, 12)]);
};
/* One white tulip. */
SCENES.loss = s => {
  s.form(band(P('M88 126C84 78 96 34 134 28C162 24 178 40 182 62'), t => 7 - t), barg.m, [below(barg.d, 100, 60)]);
  s.form(P('M88 124C66 112 52 84 56 52C80 66 94 94 90 124Z'), barg.m, [above(barg.l, 76, 30), below(barg.d, 124, 26)]);
  const t = d => rot(d, 8, 184, 60);
  s.form(t(P('M184 56C160 60 150 84 154 116C164 122 176 116 184 106C192 116 204 122 214 116C218 84 208 60 184 56Z')), tut.p, [above(silk.p, 72, 18), below(tut.l, 108, 30)]);
  s.form(t(P('M184 56C172 68 168 92 184 120C200 92 196 68 184 56Z')), silk.p, [below(tut.p, 108, 34), below(tut.l, 122, 16)]);
  s.form(P('M74 118H104C108 118 110 121 109 125C106 144 138 158 138 190C138 210 126 222 112 222H66C52 222 40 210 40 190C40 158 72 144 69 125C68 121 70 118 74 118Z'), tut.m, [above(tut.l, round(89, 49, 142, 30), 30), below(tut.d, round(89, 49, 220, -30), 56)]);
  s.form(P('M152 216C160 202 184 198 204 208C200 222 170 228 152 216Z'), silk.l, [below(tut.l, 218, 12)]);
};
/* The chair, with the shawl kept on it. */
SCENES.mobility = s => {
  s.form(band(P('M30 30H52C62 30 67 36 69 46L86 132H176C186 132 190 136 193 146L206 190H226'), 13), nil.d);
  s.form(rr(18, 22, 34, 16, 7), anor.m, [below(anor.d, 36, 10)]);
  s.form(ell(188, 203, 19, 19), nil.d); s.form(ell(188, 203, 8, 8), zafar.l);
  s.form(rot(rr(72, 40, 30, 88, 13), -9, 87, 84), firuza.m, [above(firuza.l, 62, 36), below(firuza.d, 128, 40)]);
  s.form(P('M92 98C92 92 96 90 102 90H178C192 90 200 96 203 108L212 150C215 164 204 170 196 163C188 156 180 160 172 165C162 171 154 162 146 164C134 168 98 150 92 120Z'), anor.m, [above(anor.l, 102, 14), spot(silk.l, 146, 126, 25, 24, 13, 'diamond'), spot(zafar.l, 146, 126, 11, 8, 7, 'diamond'), spot(silk.l, 194, 130, 12, 20, 10, 'diamond'), spot(zafar.l, 194, 130, 5, 5, 5), below(anor.d, 168, 20)]);
  s.form(ring(88, 164, 58, 12), nil.m, [above(nil.l, 138, 40), below(nil.d, 206, 50)]);
  for (let a = 0; a < 5; a++) s.form(rot(rr(86.500, 114, 3, 100, 1), a * 36, 88, 164), nil.l);
  s.form(ell(88, 164, 13, 13), zafar.m, [below(zafar.d, 170, 12)]);
};
