/* The service categories added to pack 3 from a study: the new portal's catalogue (docs/portal-catalogue).
   Each was drawn as a study (studies/2026-12-service-categories.mjs) and chosen by the user on 2026-12-23.
   Drawn with shapes.mjs; the colours are in PALETTE3 (icons3.mjs). build.mjs puts them in the app's sprite as #i-<name>.
   «Труд, занятость и пенсии» and «Бизнес и торговля» have no drawing here: they use `job` and `biz` from icons3.mjs. */
import { C, E, R, pill, B, K, W, group, settle, arc, poly, waveSeal, curve, sym, band } from './shapes.mjs';

/* A lightning bolt, point-symmetric; 11.2 tall at scale 1 */
export const bolt = (cx, cy, s) => poly([[1.6, -5.6, .4], [-3.7, .7, .55], [-.5, .9, .1], [-1.5, 5.6, .4], [3.7, -.9, .55], [.6, -1.1, .1]].map(([x, y, r]) => [cx + x * s, cy + y * s, r * s]));
/* A water drop hanging from (cx, top) */
const drip = (cx, top, h, w) => curve(sym([[cx, top, h * .035], [cx - w * .29, top + h * .3], [cx - w * .5, top + h * .62], [cx - w * .36, top + h * .9], [cx, top + h]], cx));
/* A plane from above, nose up, centred on 0 0 and 19 long, stout enough to hold its shape at 24 px */
const jet = curve(sym([[0, -9.8], [-1.95, -7.3], [-2.05, -3.2, .4], [-9.4, 3, .7], [-9.4, 5.4, .7], [-2.05, 2.7, .4], [-1.8, 6, .3], [-4.8, 7.8, .6], [-4.8, 9.9, .6], [0, 9, .4]], 0));
const fly = (x, y, s, art) => group(`translate(${x} ${y}) rotate(45) scale(${s})`, art);
/* The user's own sketch: an upright page, a bar at the top, one plane, the last two cut out in paper white. A tilted plane's own centre is not its visual one:
   12.6 12.8 leaves equal space left and right */
const visa = B(R(4.7, 1.6, 14.6, 20.8, 2.9)) + W(R(8.6, 3.9, 6.8, 1.8, .9)) + fly(12.6, 12.8, .493, W(jet));

export const CATALOGUE = {
  'cat-visas': {
    ru: 'Визы и пребывание иностранцев', hue: 'teal', // the colour is not final: the user is choosing between teal, amber and pink
    why: 'Teal says in order, verified: a visa that was granted.',
    draws: 'A visa page with a plane',
    svg: visa,
  },
  'cat-utilities': {
    ru: 'Коммунальные услуги и энергетика', hue: 'cyan',
    why: 'Water blue. In amber the tap and the drop looked like oil.',
    draws: 'A drop of water charged with current',
    svg: settle(1, .5, 0, K(drip(15.4, 5, 16, 11.6)) + W(drip(9.2, .85, 21.7, 14.2)) + B(drip(9.2, 1.9, 20, 13)) + W(bolt(8.9, 14.2, .86))),
  },
  'cat-finance': {
    ru: 'Финансы и страхование', hue: 'emerald',
    why: 'The treasury emerald of «Налоги», because both are about money.',
    draws: 'A safe',
    svg: settle(0.94, 0, -.3, K(R(4.4, 19.4, 3.6, 3, 1), R(16, 19.4, 3.6, 3, 1)) + B(R(2.2, 2.2, 19.6, 18.4, 3)) + K(R(4.8, 4.8, 14.4, 13.2, 1.4)) + group('rotate(45 12.6 11.4)', B(R(12, 6.2, 1.2, 10.4, .6)) + B(R(7.4, 10.8, 10.4, 1.2, .6))) + B(C(12.6, 11.4, 3.5)) + W(C(12.6, 11.4, 1.3)) + B(R(4.8, 7, 1.5, 2.6, .5), R(4.8, 13.2, 1.5, 2.6, .5))),
  },
  'cat-customs': {
    ru: 'Таможня, экспорт и импорт', hue: 'terra',
    why: 'The rust red of a freight container.',
    draws: 'A container ship under way',
    svg: settle(0.97, 0, -1, K(R(4.4, 8.4, 5, 4, .9), R(14.8, 8.4, 4.6, 4, .9)) + B(R(4.4, 3.6, 5, 4, .9)) + B(R(10.2, 8.4, 3.8, 4, .9)) + 
    B(curve([[1.7, 13.4, .9], [22.4, 13.4, .9], [21.4, 16.6], [19.4, 19.4, .4], [4.6, 19.4, .4], [2.6, 16.6]])) + W(pill(6, 16.2, 9.4, 16.2, 1.5)) +
    K(curve([[1.4, 20.6, .4], [4.4, 21.2], [8, 20.5], [12, 21.2], [16, 20.5], [19.6, 21.2], [22.6, 20.6, .4], [22.6, 22.1, .4], [19.6, 22.8], [16, 22.1], [12, 22.8], [8, 22.1], [4.4, 22.8], [1.4, 22.1, .4]]))),
  },
  'cat-ip': {
    ru: 'Интеллектуальная собственность', hue: 'pink',
    why: 'Berry rose for the spark of an idea. No other service category uses it.',
    draws: 'The © sign on a seal',
    svg: B(waveSeal(12, 12, 10, 9.1, 8)) + W(C(12, 12, 7.3), C(12, 12, 6)) + W(arc(12, 12, 2.8, 50, 310, 2.1)),
  },
  'cat-telecom': {
    ru: 'Связь, почта и цифровые технологии', hue: 'sky',
    why: 'Bright sky, the space a signal crosses.',
    draws: 'A satellite dish sending a signal',
    svg: settle(.96, .1, .35, K(arc(15.16, 6.9, 3.1, -80, -8, 1.3), arc(15.16, 6.9, 5.5, -77, -11, 1.3)) +                      // the signal, from the receiver
            B(curve([[8.8, 14, 0], [12.2, 14, 0], [12.6, 18.4], [14, 20.9, 0], [7, 20.9, 0], [8.4, 18.4]])) + K(R(5.1, 20.4, 10.8, 2.1, 1.05)) + // the stand
            group('translate(11.2 11) rotate(44)', B(curve([[-9.45, -.1, 0], [-7.8, 3.7], [0, 6.3], [7.8, 3.7], [9.45, -.1, 0]])) + K(E(0, -.2, 9.5, 2.5)) + // bowl and open face
              B(band([[-4.9, .3], [0, -5.7]], 1.05)) + B(band([[4.9, .3], [0, -5.7]], 1.05)) + B(band([[0, .9], [0, -5.7]], 1.05))) + // three struts
            B(C(15.16, 6.9, 1.65)) + W(C(10.5, 18, .85))),
  },
  'cat-agro': {
    ru: 'Сельское хозяйство и ветеринария', hue: 'toffee',
    why: 'The warm brown of a cow’s coat, with a cream light tone. Green stays with Ecology, its neighbour in the list.',
    draws: 'A cow, for both the farm and the vet',
    svg: K(curve([[8.4, 5.4, 0], [5.6, 4.9], [3.9, 2.2, .3], [3.1, 4.6], [5.6, 7.9], [7.4, 8.2, 0]]), curve([[15.6, 5.4, 0], [18.4, 4.9], [20.1, 2.2, .3], [20.9, 4.6], [18.4, 7.9], [16.6, 8.2, 0]])) +
    B(curve([[7.4, 8.1, 0], [4.4, 7.7], [1.5, 9.4, .4], [3.4, 11.7], [7.2, 11.3, 0]])) + B(curve([[16.6, 8.1, 0], [19.6, 7.7], [22.5, 9.4, .4], [20.6, 11.7], [16.8, 11.3, 0]])) +
    B(curve(sym([[12, 4], [8.2, 4.8], [6.5, 8.2], [7.1, 12.6], [7.7, 17], [12, 20]]))) +
    K(curve(sym([[12, 14.4], [8.6, 14.1], [5.9, 17.2], [8, 21], [12, 21.8]]))) +
    B(E(9.6, 17.6, .85, 1.25, 14), E(14.4, 17.6, .85, 1.25, -14)) + W(E(9.1, 10.6, .85, 1.05), E(14.9, 10.6, .85, 1.05)),
  },
  'cat-ecology': {
    ru: 'Экология и природа', hue: 'green',
    why: 'Leaf green from the pack’s reference picture, kept for living nature.',
    draws: 'A broad tree with three branches',
    svg: B(curve([[12, 1.6], [16.1, 3.4], [17.4, 6.5, .5], [20.9, 8.8], [21, 13.4], [17.4, 15.9], [12, 16.2], [6.6, 15.9], [3, 13.4], [3.1, 8.8], [6.6, 6.5, .5], [7.9, 3.4]])) +
            K(curve([[10, 22.4, .6], [10.9, 18], [10.9, 14.6, 0], [8.2, 11.6, .5], [9.3, 10.6, .5], [11.1, 12.25, 0], [10.95, 7.3, .5], [12.45, 7.25, .5], [12.6, 12.3, 0], [14.7, 9.4, .5], [15.9, 10.3, .5], [13.1, 14.6, 0], [13.1, 18], [14, 22.4, .6]])),
  },
  'cat-subsoil': {
    ru: 'Недра и полезные ископаемые', hue: 'umber',
    why: 'Bare earth, a cooler brown than the cow’s.',
    draws: 'A pickaxe and the ore it broke loose',
    svg: K(poly([[11.6, 21.9, .6], [12.8, 17.4, .7], [15.4, 15.2, .7], [18.2, 17.2, .6], [16.6, 21.9, .4]])) + K(poly([[17.9, 21.9, .4], [18.9, 18.8, .5], [21, 19, .7], [22.4, 21.9, .6]])) + group('rotate(34 12 12) translate(-1.6 .4)', K(poly([[10.6, 6, 0], [13.4, 6, 0], [13.9, 22.4, 1.7], [10.1, 22.4, 1.7]])) +
  B(curve([[1.6, 9.8, .5], [5.6, 4.9], [12, 3.1], [18.4, 4.9], [22.4, 9.8, .5], [18, 7.9], [12, 7.1], [6, 7.9]])) + B(R(9.8, 2.2, 4.4, 6.8, 1.2))),
  },
  'cat-safety': {
    ru: 'Безопасность и опасные объекты', hue: 'coral',
    why: 'Alert coral. It is softer than the red the portal keeps for errors.',
    draws: 'A warning cone',
    svg: B(curve(sym([[10.6, 2.1, 1.1], [4.9, 19.6, 0]]))) + K(curve([[8.98, 7.4, 0], [12, 8], [15.02, 7.4, 0], [16.2, 11, 0], [12, 11.8], [7.8, 11, 0]])) +
            K(curve([[6.75, 14, 0], [12, 14.9], [17.25, 14, 0], [18.3, 17.2, 0], [12, 18.2], [5.7, 17.2, 0]])) + B(R(1.8, 18.8, 20.4, 3.4, 1.4)),
  },
};
