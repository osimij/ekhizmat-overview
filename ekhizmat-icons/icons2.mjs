/* eKhizmat custom icons — pack 2, two-tone.
   The same twenty subjects and the same service colours as icons.mjs, drawn
   the way paper cut-outs are: two big blocks of one colour, a dark tone and a
   light tone, laid straight on each other, with the small details in white.
   Nothing is outlined. Every shape goes through soften.mjs, which rounds its
   corners a little and leaves its sides as drawn. (A first version also bowed
   the sides to look hand-cut; it read as a rendering fault and was dropped.)

   Each icon is a list of pieces in painting order:
     D  dark tone (currentColor)      L  light tone (--icon-key)      W  white
   One piece is one path. Give a piece several shapes only when they do not
   overlap, or when the later ones are holes in the first (fill-rule: evenodd).

   Build: node ekhizmat-icons/build.mjs  →  v2/svg/*.svg, v2/sprite.svg */
import { ICONS, C, R, bar, line, arc, seal, star8, rhomb, four, heart, CAR, CAR_GLASS, CAR_LAMPS } from './icons.mjs';
import { soften } from './soften.mjs';

const D = (...d) => ['b', d.join('')], L = (...d) => ['k', d.join('')], W = (...d) => ['w', d.join('')];
const poly = pts => 'M' + pts.map(p => p.join(' ')).join('L') + 'z';
const arch = (x, y, w, h) => `M${x} ${y}v${-(h - w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z`;

const DRAW = {
  'cat-passport': ['A passport, the state seal on its cover',
    D(R(4, 2.25, 16, 19.5, 3.2)), L(seal(12, 8.9, 4.3)), W(C(12, 8.9, 1.5)), W(R(8, 15, 8, 1.8, .9)), W(R(9.6, 18.1, 4.8, 1.8, .9))],
  'cat-family': ['A parent, and the child beside them',
    D(C(7.35, 6.25, 3.3)), D('M1.75 19.9v-3.05a5.6 5.6 0 0 1 11.2 0v3.05a1.1 1.1 0 0 1-1.1 1.1H2.85a1.1 1.1 0 0 1-1.1-1.1z'), W(heart(7.35, 16.6, 3.6)),
    L(C(18.1, 11.6, 2.5)), L('M13.95 20v-.65a4.15 4.15 0 0 1 8.3 0V20a1 1 0 0 1-1 1h-6.3a1 1 0 0 1-1-1z')],
  'cat-edu': ['An open book, one page lit by the star',
    D('M11.3 6.1C9.6 4.9 7.3 4.25 4.6 4.25A1.85 1.85 0 0 0 2.75 6.1v10.3a1.85 1.85 0 0 0 1.85 1.85c2.7 0 5 .55 6.7 1.75z'),
    W(bar(5.5, 8, 8.8, 8.65, 1.4)), W(bar(5.5, 11, 8.8, 11.65, 1.4)), W(bar(5.5, 14, 7.6, 14.4, 1.4)),
    L('M12.7 6.1c1.7-1.2 4-1.85 6.7-1.85A1.85 1.85 0 0 1 21.25 6.1v10.3a1.85 1.85 0 0 1-1.85 1.85c-2.7 0-5 .55-6.7 1.75z'), D(star8(17, 11.3, 3))],
  'cat-health': ['The medical cross with a heart at its centre',
    D('M8.25 4.5a2 2 0 0 1 2-2h3.5a2 2 0 0 1 2 2v3.75h3.75a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-3.75v3.75a2 2 0 0 1-2 2h-3.5a2 2 0 0 1-2-2v-3.75H4.5a2 2 0 0 1-2-2v-3.5a2 2 0 0 1 2-2h3.75z'),
    L(heart(12, 12.3, 8.2))],
  'cat-tax': ['A torn-off receipt and the percent owed',
    D('M5 2.5H13.5A2.5 2.5 0 0 1 16 5V21.5l-2.25-1.6-2.25 1.6-2.25-1.6L7 21.5l-2.25-1.6L2.5 21.5V5A2.5 2.5 0 0 1 5 2.5z'),
    W(R(5.4, 6.4, 7.2, 1.7, .85)), W(R(5.4, 9.9, 4.4, 1.7, .85)),
    L(C(17, 16.9, 5)), D(bar(15.5, 18.4, 18.5, 15.4, 1.5)), D(C(15.15, 15.2, 1.05)), D(C(18.85, 18.6, 1.05))],
  'cat-justice': ['Scales, level, under a finial',
    L(C(12, 4.1, 2.1)), D(R(11, 5.5, 2, 15, .5)), D(R(6.5, 19.5, 11, 2.5, 1.25)), D(bar(3.9, 7.5, 20.1, 7.5, 2.2)),
    D(bar(4.9, 8, 3, 13.6, 1.3)), D(bar(4.9, 8, 6.8, 13.6, 1.3)), D(bar(19.1, 8, 17.2, 13.6, 1.3)), D(bar(19.1, 8, 21, 13.6, 1.3)),
    L('M1.7 13.4h6.4a3.2 3.2 0 0 1-6.4 0z'), L('M15.9 13.4h6.4a3.2 3.2 0 0 1-6.4 0z')],
  'cat-cert': ['A sheet with the seal set on its corner',
    D(R(2.5, 2.5, 14, 19, 2.5)), W(R(5.4, 6.2, 8.2, 1.7, .85)), W(R(5.4, 9.5, 8.2, 1.7, .85)), W(R(5.4, 12.8, 3.6, 1.7, .85)), L(seal(17, 17, 5)), W(C(17, 17, 1.6))],
  'cat-transport': ['A small round car, seen from the front',
    D(CAR), L(CAR_GLASS), W(CAR_LAMPS), D(C(2.86, 9.05, 1.15)), D(C(21.14, 9.05, 1.15))],
  'cat-land': ['A house under its roof, and a poplar on its land',
    D('M3.75 10.5H14.75V21H11V16.6a1.75 1.75 0 0 0-3.5 0V21H3.75z'), L(poly([[1.75, 11.7], [9.25, 3.1], [16.75, 11.7]])), D(C(9.25, 8.3, 1.1)),
    D(R(19.25, 13, 1.3, 8, .65)), L('M19.9 5.5c1.55 2.1 2.3 4.2 2.3 6a2.3 2.3 0 0 1-4.6 0c0-1.8.75-3.9 2.3-6z')],
  'cat-culture': ['A theatre mask with a medal pinned to it',
    D('M4 5h13.5v7c0 5-3.4 8.5-7.5 9.5C5.9 20.5 2.5 17 2.5 12V6.5A1.5 1.5 0 0 1 4 5z'),
    W(arc(7, 11.4, 1.7, 205, 335, 1.4)), W(arc(13, 11.4, 1.7, 205, 335, 1.4)), W(arc(10, 13.4, 3.7, 28, 152, 1.5)), L(C(18.4, 5.9, 3.5)), D(star8(18.4, 5.9, 1.7))],
  'cat-gov': ['The state building: a dome over arches',
    L('M6.6 11a5.4 5.4 0 0 1 10.8 0z'), D(R(11.4, 2.5, 1.2, 4, .4)), D(poly([[12.4, 2], [16.4, 3.5], [12.4, 5]])),
    D(R(3.5, 11, 17, 9.3, .6)), L(R(2.75, 10.5, 18.5, 2, 1)), W(arch(5.75, 20, 3, 5.4)), W(arch(10.5, 20, 3, 5.4)), W(arch(15.25, 20, 3, 5.4)), D(R(2, 19.4, 20, 2.4, 1))],
  'cat-other': ['Three tiles and the eight-pointed star: everything else',
    D(R(2.75, 2.75, 7.9, 7.9, 2.4)), L(R(13.35, 2.75, 7.9, 7.9, 2.4)), L(R(2.75, 13.35, 7.9, 7.9, 2.4)), D(star8(17.3, 17.3, 4.9))],
  'cat-license': ['A permit, its medal hanging on a ribbon',
    D(R(2.25, 3, 19.5, 12.75, 2.5)), W(R(5.2, 6.2, 8, 1.7, .85)), W(R(5.2, 9.7, 4.6, 1.7, .85)),
    D('M15.3 16.5v6l2.2-1.4 2.2 1.4v-6z'), L(C(17.5, 14.8, 3.9)), W(C(17.5, 14.8, 1.3))],
  'cat-accred': ['The seal itself, checked',
    D(seal(12, 12, 10)), L(C(12, 12, 6.3)), D(line([[9.2, 12.2], [11.2, 14.2], [14.9, 9.9]], 1.7))],
  'baby': ['A gahvora, the rocking cradle, with the baby in it',
    D(C(9.6, 8.4, 2.2)), L('M5 10.4h14V13a3.8 3.8 0 0 1-3.8 3.8H8.8A3.8 3.8 0 0 1 5 13z'), W(four(14.6, 13.5, 1.3, .62)),
    D(bar(3.2, 4, 20.8, 4, 2)), D(R(4, 4, 2, 14.6, .5)), D(R(18, 4, 2, 14.6, .5)), D(arc(12, 1.57, 19.03, 60.9, 119.1, 2.1))],
  'rings': ['Two rings, one set with a stone',
    D(C(8.3, 15.2, 6.3), C(8.3, 15.2, 3.8)), L(C(15.7, 15.2, 6.3), C(15.7, 15.2, 3.8)), D(poly([[12.7, 5.2], [14.3, 2.5], [17.1, 2.5], [18.7, 5.2], [15.7, 9.7]])), W(poly([[14.4, 4.9], [15.7, 3.6], [17, 4.9], [15.7, 6.9]]))],
  'move': ['A car with the household on its roof',
    L(R(7.5, 2.6, 5.6, 4.4, 1.1)), L(C(15.3, 4.9, 2.1)), W(C(15.3, 4.9, .7)),
    D('M3.5 18.5a1.75 1.75 0 0 1-1.75-1.75V13.5A2.25 2.25 0 0 1 4 11.25h.9L7.2 8.2a1.5 1.5 0 0 1 1.25-.7h6.3a1.5 1.5 0 0 1 1.15.53l2.7 3.22H20a2.25 2.25 0 0 1 2.25 2.25v3.25a1.75 1.75 0 0 1-1.75 1.75H20a3 3 0 0 0-6 0h-4a3 3 0 0 0-6 0z'),
    L('M8.55 9h2.85v2.25H6.9z'), L('M12.6 9h2l1.9 2.25h-3.9z'), D(C(7, 18.9, 2.15)), D(C(17, 18.9, 2.15))],
  'job': ['A briefcase under a lens',
    D(R(7.6, 3, 6.8, 6, 2.2), R(9.4, 4.8, 3.2, 4.4, .8)), D(R(2.25, 6.75, 17.5, 13, 2.75)), W(R(9.6, 10.4, 2.8, 2.6, .7)),
    L(bar(20.3, 19.9, 21.3, 20.9, 2.2)), L(C(17.2, 16.8, 4.9)), W(C(17.2, 16.8, 2.6))],
  'retire': ['An elder in a toqi, white-bearded, and his coin',
    D('M2.75 21.5a7.25 7.6 0 0 1 14.5 0z'), L(R(6.3, 5.4, 7.4, 8.8, 3.5)),
    W('M7.3 10.5c1.7.7 3.7.7 5.4 0 .1 2.6-.9 4.7-2.7 5.9-1.8-1.2-2.8-3.3-2.7-5.9z'), D(C(8.55, 8.75, .6), C(11.45, 8.75, .6)),
    D('M6.3 7l.55-3.5a1.2 1.2 0 0 1 1.18-1h3.94a1.2 1.2 0 0 1 1.18 1L13.7 7z'), W(rhomb(10, 4.75, 1)),
    L(C(17.6, 17.4, 4.6)), D(rhomb(17.6, 17.4, 2.2))],
  'biz': ['A bazaar stall, fruit on the counter',
    D(R(3.6, 8, 1.7, 10, .4)), D(R(18.7, 8, 1.7, 10, .4)),
    L('M4.6 3.25h14.8l2.1 5.1a2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0z'),
    L(C(8.5, 15.6, 1.75), C(12, 15.6, 1.75), C(15.5, 15.6, 1.75)), D(R(2.5, 17.25, 19, 4.5, 1.2)), W(four(12, 19.5, 1.05, .55))],
};

/* the meaning, the colour and its reason are the first pack's: only the drawing changes */
export const ICONS2 = Object.fromEntries(Object.entries(DRAW).map(([name, [draws, ...pieces]]) => [name, {
  ...ICONS[name], draws,
  svg: pieces.map(([cls, d]) => `<path class="${cls}" d="${soften(d)}"/>`).join(''),
}]));
