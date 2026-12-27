/* Study: 12 more service categories, two or three ideas each, in the pack 3 style.
   Brief: requests/2026-12-service-categories.md   Rules: ICON-GUIDE.md
   Build: node ekhizmat-icons/study.mjs 2026-12-service-categories */
import { C, R, R4, pill, B, K, W, group, settle, poly, check, curve, sym, band } from '../shapes.mjs';
import { ICONS3 } from '../icons3.mjs';
import { CATALOGUE, bolt } from '../catalogue.mjs'; // the chosen drawings live there

/* One grain of an ear, leaning a degrees, with the white gap that parts it from the grain above */
const ear = (t, x, y, a, s) => { const r = a * Math.PI / 180, c = Math.cos(r), n = Math.sin(r), m = k => curve([[0, 0, .3], [-1.8, -2.6], [-.1, -6.2, .3], [1.8, -2.8]].map(([u, v, ...q]) => { const U = u * s * k, V = (v + 3) * s * (k > 1 ? 1.2 : 1) - 3 * s; return [x + U * c - V * n, y + U * n + V * c, ...q]; })); return W(m(1.42)) + t(m(1)); };
/* A band of the factory chimney between two heights; it narrows towards the top */
const chimney = (y0, y1) => { const half = y => 1.75 + (y - 6) * .055; return poly([[6.2 - half(y0), y0, 0], [6.2 + half(y0), y0, 0], [6.2 + half(y1), y1, 0], [6.2 - half(y1), y1, 0]]); };

export const STUDY = {
  title: '12 service categories',
  icons: {
    'visas-residence-foreign-citizens': {
      ru: 'Визы и пребывание иностранцев', tj: 'Раводид ва будубоши шаҳрвандони хориҷӣ', hue: 'teal', pick: 'm',
      why: 'A solid page, with the plane and the bar cut out in the card’s own colour.',
      variants: {
        m: { draws: 'A visa page in teal', hue: 'teal', oneTone: true,
          svg: CATALOGUE['cat-visas'].svg },
        n: { draws: 'The same page in amber', hue: 'amber', oneTone: true,
          svg: CATALOGUE['cat-visas'].svg },
        o: { draws: 'The same page in pink', hue: 'pink', oneTone: true,
          svg: CATALOGUE['cat-visas'].svg },
      },
    },
    'utilities-energy': {
      ru: 'Коммунальные услуги и энергетика', tj: 'Хизматрасониҳои коммуналӣ ва энергетика', hue: 'cyan', pick: 'b',
      why: 'Water blue. In amber the tap and the drop looked like oil.',
      variants: {
        a: { draws: 'A kitchen tap letting go of one drop',
          svg: B(curve([[9.3, 8.6, 0], [9.7, 6.4], [9.4, 4.2, 0], [12.4, 4.2, 0], [12.1, 6.4], [12.5, 8.6, 0]])) +
    K(curve([[5.4, 3.5], [6.7, 2.2], [10.9, 2.6], [15.1, 2.2], [16.4, 3.5], [15.1, 4.8], [10.9, 4.5], [6.7, 4.8]])) +
    B(curve([[4, 8.7, 0], [7.4, 8.2], [10.9, 7.3], [15.6, 7.9], [19.6, 10.7], [21, 15, 0], [15.9, 15, 0], [14.9, 13.7], [13, 13.4], [10, 13.9], [7.2, 13.1], [4, 12.6, 0]])) +
    K(R4(1.9, 6.4, 3, 8.5, 1.5, .5, .5, 1.5)) + K(poly([[14.8, 14.3, .7], [22, 14.3, .7], [21.3, 16.7, .8], [15.5, 16.7, .8]])) +
    B(curve([[18.4, 17.7, .2], [19.7, 19.8], [18.4, 22.3], [17.1, 19.8]])) },
        b: { draws: 'A drop of water charged with current',
          svg: CATALOGUE['cat-utilities'].svg },
        c: { draws: 'A light bulb with a spark inside', hue: 'amber',
          svg: B(curve(sym([[12, 1.6], [6.6, 3.9], [4.4, 9.2], [6, 13.6], [7.9, 15.8], [8.5, 17.7, .5]]))) + W(bolt(12, 9.2, 1)) + K(R(8.3, 18.7, 7.4, 1.7, .6), R4(9, 20.9, 6, 1.6, .4, .4, 1.4, 1.4)) },
      },
    },
    'labor-employment-pensions': {
      ru: 'Труд, занятость и пенсии', tj: 'Меҳнат, шуғл ва нафақа', hue: 'slate', pick: 'a',
      why: 'Workwear blue: steady and capable.',
      variants: {
        a: { draws: 'The briefcase already drawn for «Поиск работы»',
          svg: ICONS3.job.svg },
        b: { draws: 'A worker in a hard hat',
          svg: settle(1, 0, .25, B(curve(sym([[12, 15.8, 0], [8.6, 15.8], [4.2, 17.4], [2.4, 21.9, .9]]))) + K(poly([[6.9, 17.3, .5], [9.1, 17.3, .5], [9.5, 21.9, 0], [7.2, 21.9, 0]]), poly([[17.1, 17.3, .5], [14.9, 17.3, .5], [14.5, 21.9, 0], [16.8, 21.9, 0]])) +
  W(curve(sym([[12, 7], [7, 7.9, 0], [7.1, 11.6], [8.9, 15.4], [12, 16.9]]))) + K(curve(sym([[12, 7.6], [8, 7.9, 0], [8.2, 11.4], [9.6, 14.5], [12, 15.6]]))) +
  B(curve(sym([[12, 1.9], [8.2, 3], [6.3, 7.6, 0]]))) + B(curve(sym([[12, 6.7], [6.2, 7.2], [3.7, 9, .8], [4.7, 10, .5], [12, 9]]))) + K(curve(sym([[12, 1.4], [10.6, 2.1], [10.4, 4.4], [10.7, 6.1, .4], [12, 6]])))) },
      },
    },
    'business-trade': {
      ru: 'Бизнес и торговля', tj: 'Соҳибкорӣ ва савдо', hue: 'blue', pick: 'a',
      why: 'The shop blue from the pack’s own reference picture.',
      variants: {
        a: { draws: 'The shop already drawn for «Открытие бизнеса»',
          svg: ICONS3.biz.svg },
        b: { draws: 'A shopping bag with a price tag',
          svg: K(curve([[7.3, 9, 0], [7.6, 4.6], [12, 1.7], [16.4, 4.6], [16.7, 9, 0], [14.7, 9, 0], [14.3, 5.4], [12, 3.7], [9.7, 5.4], [9.3, 9, 0]])) + B(poly([[4.4, 7.3, 1.8], [19.6, 7.3, 1.8], [20.4, 22, 2.8], [3.6, 22, 2.8]])) +
  group('rotate(14 16 9)', W(poly([[16, 7.8, 1.6], [19.6, 11.2, 1.6], [19.6, 19, 1.9], [12.4, 19, 1.9], [12.4, 11.2, 1.6]])) + K(poly([[16, 9.1, 1.2], [18.6, 11.6, 1.1], [18.6, 18, 1.2], [13.4, 18, 1.2], [13.4, 11.6, 1.1]])) + W(C(16, 11.9, .9))) },
        c: { draws: 'A shop till',
          svg: K(R(11, 6, 6.4, 4, 0)) + B(R(8.4, 1.8, 11.6, 5.2, 1.5)) + W(R(11, 3.6, 6.4, 1.6, .8)) + B(poly([[4.6, 8.4, 1.6], [19.4, 8.4, 1.6], [21.4, 16.4, .7], [2.6, 16.4, .7]])) + W(R(6, 11.4, 3.2, 2.2, .7), R(10.4, 11.4, 3.2, 2.2, .7), R(14.8, 11.4, 3.2, 2.2, .7)) + K(R4(2, 17.6, 20, 4.6, .6, .6, 1.7, 1.7)) + B(R(9.2, 19.1, 5.6, 1.6, .8)) },
      },
    },
    'finance-insurance': {
      ru: 'Финансы и страхование', tj: 'Молия ва суғурта', hue: 'emerald', pick: 'c',
      why: 'The treasury emerald of «Налоги», because both are about money.',
      variants: {
        b: { draws: 'Two bank cards',
          svg: group('rotate(-9 12 12)', K(R(4.6, 4.3, 17, 11.6, 2.1)) + B(R4(4.6, 6.8, 17, 2.6, 0, 0, 0, 0))) + W(poly([[1, 7.4, 3], [19.6, 7.4, 3], [19.6, 21.6, 3], [1, 21.6, 3]])) + B(R(2, 8.4, 16.8, 12.2, 2.1)) + K(R(4.6, 11.3, 3.7, 2.9, .8)) + W(R(4.6, 16.2, 6.6, 1.7, .85)) },
        c: { draws: 'A safe',
          svg: CATALOGUE['cat-finance'].svg },
      },
    },
    'customs-export-import': {
      ru: 'Таможня, экспорт и импорт', tj: 'Гумрук, содирот ва воридот', hue: 'terra', pick: 'b',
      why: 'The rust red of a freight container.',
      variants: {
        a: { draws: 'A parcel inspected and cleared',
          svg: B(R(1.8, 3.4, 17.6, 4.8, 1.5)) + B(R4(2.8, 9.4, 15.6, 10.2, .4, .4, 2.4, 2.4)) + K(R(8.8, 3.4, 3.6, 4.8, 0)) + W(C(15.4, 14.6, 6.3)) + W(pill(18.8, 18, 21.1, 20.3, 4.4)) + B(pill(18.8, 18, 21.1, 20.3, 2.8)) + B(C(15.4, 14.6, 5.2)) + K(C(15.4, 14.6, 3.6)) + check(15.4, 14.65, .64, B) },
        b: { draws: 'A container ship under way',
          svg: CATALOGUE['cat-customs'].svg },
      },
    },
    'intellectual-property': {
      ru: 'Интеллектуальная собственность', tj: 'Моликияти зеҳнӣ', hue: 'pink', pick: 'a',
      why: 'Berry rose for the spark of an idea. No other service category uses it.',
      variants: {
        a: { draws: 'The © sign on a seal', oneTone: true,
          svg: CATALOGUE['cat-ip'].svg },
      },
    },
    'communications-post-digital-technologies': {
      ru: 'Связь, почта и цифровые технологии', tj: 'Алоқа, почта ва технологияҳои рақамӣ', hue: 'sky', pick: 'c',
      why: 'Bright sky, the space a signal crosses.',
      variants: {
        a: { draws: 'A letter rising out of its envelope',
          svg: settle(0.95, 0, .15, K(R4(4.6, 1.9, 14.8, 14, 2.4, 2.4, 0, 0)) + W(R(7.7, 5, 8.6, 1.8, .9), R(7.7, 8.4, 5.4, 1.8, .9)) +
    B(poly([[1.8, 8.6, 1.5], [12, 15.4, 1.6], [22.2, 8.6, 1.5], [22.2, 21.8, 2.9], [1.8, 21.8, 2.9]]))) },
        b: { draws: 'A phone with a message',
          svg: settle(0.97, -.9, 0, B(R(3.2, 1.6, 12, 20.8, 2.9)) + W(R(7, 18.9, 4.4, 1.5, .75)) + W(poly([[8, 3, 3.4], [23.8, 3, 3.4], [23.8, 13.2, 3.4], [15.2, 13.2, .6], [10.6, 17.4, 1.2], [10.4, 13.2, .6], [8, 13.2, 3.4]])) + K(poly([[9.2, 4.2, 2.4], [22.6, 4.2, 2.4], [22.6, 12, 2.4], [14.8, 12, .5], [11.7, 14.8, .7], [11.7, 12, .5], [9.2, 12, 2.4]])) + B(C(12.8, 8.1, 1.05), C(15.9, 8.1, 1.05), C(19, 8.1, 1.05))) },
        c: { draws: 'A satellite dish sending a signal',
          svg: CATALOGUE['cat-telecom'].svg },
      },
    },
    'agriculture-veterinary-services': {
      ru: 'Сельское хозяйство и ветеринария', tj: 'Кишоварзӣ ва байторӣ', hue: 'toffee', pick: 'a',
      why: 'The warm brown of a cow’s coat, with a cream light tone. Green stays with Ecology, its neighbour in the list.',
      variants: {
        a: { draws: 'A cow, for both the farm and the vet',
          svg: CATALOGUE['cat-agro'].svg },
        b: { draws: 'A tractor',
          svg: K(pill(18, 5.6, 18, 10, 1.9)) + K(poly([[4.7, 3, .4], [12.5, 3, .4], [13.9, 11.4, 0], [3.7, 11.4, 0]]), poly([[6.5, 4.8, .5], [11, 4.8, .5], [11.9, 9.6, .5], [5.9, 9.6, .5]])) + B(R(3, 1.8, 11.2, 2.2, 1.1)) +
    B(poly([[2.4, 9.6, 1], [13.4, 9.6, .3], [20.4, 10.2, 1.8], [22, 17.4, 1.2], [2.4, 17.4, 1]])) + W(C(7.4, 16.3, 6.1)) + W(C(18.7, 18.5, 4)) + B(C(7.4, 17, 5)) + K(C(7.4, 17, 2.1)) + B(C(18.7, 18.9, 3.1)) + K(C(18.7, 18.9, 1.2)) },
        c: { draws: 'An ear of wheat',
          svg: settle(0.96, -.4, .5, group('rotate(24 12 12) translate(0 -.8)', B(band([[12, 14], [12.1, 19], [11.2, 23.6]], 1.8)) + ear(B, 12, 6.4, 0, 1) + ear(B, 10.7, 9.8, -20, 1.05) + ear(K, 13.3, 9.8, 20, 1.05) + ear(B, 10.5, 14, -23, 1.1) + ear(K, 13.5, 14, 23, 1.1) + ear(B, 10.7, 18.2, -26, 1.12) + ear(K, 13.3, 18.2, 26, 1.12))) },
      },
    },
    'environment-nature': {
      ru: 'Экология и природа', tj: 'Экология ва табиат', hue: 'green', pick: 'a',
      why: 'Leaf green from the pack’s reference picture, kept for living nature.',
      variants: {
        a: { draws: 'A broad tree with three branches',
          svg: CATALOGUE['cat-ecology'].svg },
      },
    },
    'subsoil-mineral-resources': {
      ru: 'Недра и полезные ископаемые', tj: 'Қаъри замин ва канданиҳои фоиданок', hue: 'umber', pick: 'b',
      why: 'Bare earth, a cooler brown than the cow’s.',
      variants: {
        a: { draws: 'A mine cart heaped with ore',
          svg: K(curve([[4.6, 9.6, 0], [4.3, 7.4, .7], [7, 5, .8], [8.6, 5.3, .4], [10, 2.7, .9], [13.4, 2.2, .9], [15.2, 4.9, .5], [17.6, 4.7, .9], [19.8, 7.8, .8], [19.4, 9.6, 0]])) + B(poly([[10.4, 5.8, .5], [12.4, 4.3, .4], [13.8, 6.2, .5], [11.8, 7.6, .4]])) +
  B(curve([[2.7, 8.4, .9], [21.3, 8.4, .9], [21.9, 10, .8], [20.8, 11.4, .3], [20.1, 16.6, 1.2], [3.9, 16.6, 1.2], [3.2, 11.4, .3], [2.1, 10, .8]])) + W(C(7.9, 19, 3.8), C(16.1, 19, 3.8)) + B(C(7.9, 19.1, 2.7)) + B(C(16.1, 19.1, 2.7)) + W(C(7.9, 19.1, .95), C(16.1, 19.1, .95)) },
        b: { draws: 'A pickaxe and the ore it broke loose',
          svg: CATALOGUE['cat-subsoil'].svg },
      },
    },
    'safety-hazardous-facilities': {
      ru: 'Безопасность и опасные объекты', tj: 'Бехатарӣ ва объектҳои хатарнок', hue: 'coral', pick: 'c',
      why: 'Alert coral. It is softer than the red the portal keeps for errors.',
      variants: {
        a: { draws: 'An alarm siren',
          svg: K(pill(12, 2.5, 12, 4.4, 1.9), pill(4.2, 5.3, 5.6, 6.7, 1.9), pill(19.8, 5.3, 18.4, 6.7, 1.9)) +
            B(poly([[5.5, 16.6, .3], [5.5, 6.7, 6.4], [18.5, 6.7, 6.4], [18.5, 16.6, .3]])) +
            K(curve(sym([[12, 9.5], [9.6, 10.5], [8.9, 12.8], [10.1, 14.9], [10.2, 16.6, 0]]))) + // the lamp inside
            B(R(3, 17.8, 18, 4.4, 1.7)) },
        b: { draws: 'An industrial plant with a striped chimney',
          svg: K(curve([[7, 5.2], [8, 2.9], [10.6, 1.9], [13, 3], [15.8, 2.6], [17.8, 4.6], [16.2, 6.8], [13, 6.6], [10.4, 7.2]])) +
            B(chimney(6.8, 22)) + K(chimney(9.6, 12.4), chimney(15.2, 18)) +
            W(poly([[8.6, 24, 0], [8.6, 12.7, .7], [16.6, 8.3, .7], [16.6, 11.8, 0], [23, 8.2, .7], [23, 24, 0]])) + // the gap around the building
            B(poly([[9.6, 22, .1], [9.6, 13.4, .7], [15.6, 9.8, .7], [15.6, 13.4, .2], [21.9, 9.8, .7], [21.9, 22, 1.6]])) + W(R(12, 16, 2.4, 2.6, .5), R(16.8, 16, 2.4, 2.6, .5)) },
        c: { draws: 'A warning cone',
          svg: CATALOGUE['cat-safety'].svg },
      },
    },
  },
};
