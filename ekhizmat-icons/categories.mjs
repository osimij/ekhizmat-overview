/* Two sets for the same 14 catalogue entries. The 24-unit artboard, colour
   roles and accessible labels come from the existing pictogram system. */
import { C, R, bar, star8, seal } from './icons.mjs';
import { ICONS3 } from './icons3.mjs';

// Offset's front and back colours, before the back's opacity is applied.
// The same pairs feed standalone SVGs and the scoped catalogue tokens.
export const PALETTE4 = {
  light: {
    navy:    ['#28529e', '#88b7f3'],
    sky:     ['#207ae2', '#92caff'],
    indigo:  ['#6057cf', '#afaeff'],
    rose:    ['#e34268', '#ffa9a8'],
    emerald: ['#06875d', '#84daba'],
    violet:  ['#8947bd', '#c8a9ef'],
    teal:    ['#008d89', '#85dbd3'],
    cyan:    ['#0987be', '#8dd9f5'],
    terra:   ['#e36031', '#ffb787'],
    amber:   ['#d57d09', '#ffcd6d'],
    steel:   ['#456594', '#a8c3e7'],
    gray:    ['#666e83', '#bcc5da'],
    slate:   ['#237894', '#94cfdf'],
    olive:   ['#69922e', '#bcdf86'],
  },
  dark: {
    navy:    ['#86aeff', '#3c5f9c'],
    sky:     ['#76b8ff', '#407dc5'],
    indigo:  ['#aba4ff', '#655bc0'],
    rose:    ['#ff859e', '#bc5866'],
    emerald: ['#58dba2', '#297d69'],
    violet:  ['#cd9aff', '#8655aa'],
    teal:    ['#53d7c8', '#2c8986'],
    cyan:    ['#69ceff', '#3685ad'],
    terra:   ['#ff996b', '#ba6944'],
    amber:   ['#ffc055', '#bd852b'],
    steel:   ['#9ebcf1', '#5978a4'],
    gray:    ['#b7bfd5', '#717c99'],
    slate:   ['#7bcbe6', '#46839d'],
    olive:   ['#b4dc72', '#6b923e'],
  },
};

const path = (role, curves) => `<path class="${role}" d="${curves.join('')}"/>`;
const ink = (...d) => path('b', d);
const tint = (...d) => path('k', d);
const paper = (...d) => path('w', d);
const group = (transform, svg) => `<g transform="${transform}">${svg}</g>`;

// Long, continuous turns at the corners of books, windows and tiles.
function cushion(x, y, w, h, r) {
  const a = x + w, b = y + h;
  const n = v => +v.toFixed(2);
  const l = n(x + r), t = n(y + r), right = n(a - r), bottom = n(b - r);
  return `M${l} ${y}H${right}C${n(a)} ${y} ${n(a)} ${y} ${n(a)} ${t}V${bottom}C${n(a)} ${n(b)} ${n(a)} ${n(b)} ${right} ${n(b)}H${l}C${x} ${n(b)} ${x} ${n(b)} ${x} ${bottom}V${t}C${x} ${y} ${x} ${y} ${l} ${y}Z`;
}

const heart = 'M12 6C8 1.7 1.9 4 1.9 9.1C1.9 14.5 8.2 19 10.6 20.5Q12 21.4 13.4 20.5C15.8 19 22.1 14.5 22.1 9.1C22.1 4 16 1.7 12 6Z';
const cross = 'M10.3 9Q10.3 8 11.3 8H12.7Q13.7 8 13.7 9V10.3H15Q16 10.3 16 11.3V12.7Q16 13.7 15 13.7H13.7V15Q13.7 16 12.7 16H11.3Q10.3 16 10.3 15V13.7H9Q8 13.7 8 12.7V11.3Q8 10.3 9 10.3H10.3Z';
const tick = (x, y, scale, role) => group(`translate(${x} ${y}) scale(${scale})`,
  role(bar(-3,0,-.8,2.2,2.25)) + role(bar(-.8,2.2,3.3,-2.3,2.25)));
const percent = [C(10,9.6,1.45), bar(9.9,15.1,15.6,9.5,2), C(15.5,15,1.45)];

// A wide equator and one meridian keep the passport legible at tile size.
const globe = (x, y, role, lines) => group(`translate(${x} ${y})`,
  role(C(0,0,4.75)) + lines('M0 -4.9C-3.4 -3.3 -3.4 3.3 0 4.9C3.4 3.3 3.4 -3.3 0 -4.9Z M0 -3.45C1.4 -2 1.4 2 0 3.45C-1.4 2 -1.4 -2 0 -3.45Z') +
  lines('M-4.8 -.65H4.8V.65H-4.8Z'));

// Keep the secondary sheet translucent. Inset details (fold and bookmark)
// use the full tint, so they stay distinct on top of the solid front.
const back = (dx, dy, ...d) =>
  `<path class="k" opacity=".78" transform="translate(${dx} ${dy})" d="${d.join('')}"/>`;

// Offset. Vertical edges stay upright. The 6° slope runs through both
// planes, including the openings that let the back show through.
const slope = 0.105;
const offset = {
  passport: back(1.25,0.65,cushion(2.8,2.5,14.5,17.2,3.3)) +
    ink(cushion(6.4,4.6,14.8,17.2,3.3)) + globe(13.8,11.2,paper,ink) + paper(R(10.35,17.4,6.9,1.7,.85)),

  // Move the two figures equally towards the centre, keeping both outlines intact.
  family: back(1.15,0.55,C(8.1,7.3,3.75),
      'M1.5 16.9C1.5 13.9 4.6 12.1 8.1 12.1S14.7 13.9 14.7 16.9Q14.7 19 12.6 19H3.6Q1.5 19 1.5 16.9Z') +
    group('translate(-0.4 -0.15)',ink(C(16.8,11.1,3.1),
      'M11 19.3C11 16.9 13.6 15.3 16.8 15.3S22.6 16.9 22.6 19.3Q22.6 21.2 20.7 21.2H12.9Q11 21.2 11 19.3Z')),

  edu: back(0.8,0.55,'M2 5.7Q2 3.7 4 3.7C7.8 3.7 10.5 5 12 6.6C13.5 5 16.2 3.7 19.2 3.7Q21.2 3.7 21.2 5.7V16Q21.2 17.5 19.6 17.5C16.6 17.5 14 18.3 12 20C10 18.3 7.4 17.5 3.6 17.5Q2 17.5 2 16Z') +
    ink('M4.6 7Q4.6 5.7 6 5.9C8.6 6.25 10.1 7.2 11.3 8.5V21.2C9.7 19.8 7.9 19.1 6 18.8Q4.6 18.6 4.6 17.2Z M12.8 8.5C14.8 6.7 17.7 5.7 20.6 5.7Q22 5.7 22 7.2V17.4Q22 18.9 20.5 18.9C17.4 18.9 14.8 19.7 12.8 21.2Z') +
    tint('M16.1 5.4H19.3V13L17.7 11.9L16.1 13Z'),

  health: group('translate(1.35 .6) scale(.88)',back(0,0,heart)) +
    group('translate(3.8 3.1) scale(.87)',ink(heart) + paper(cross)),

  tax: back(1.2,0.65,cushion(2.5,2.7,14.8,16,3.5)) +
    ink('M5.9 7.2Q5.9 4.8 8.3 4.8H18.9Q21.3 4.8 21.3 7.2V21Q21.3 22.3 20 21.65L17.45 20.3L14.4 21.85Q13.6 22.25 12.8 21.85L9.75 20.3L7.2 21.65Q5.9 22.3 5.9 21Z') +
    group('translate(.8 0)',paper(...percent)),

  justice: back(0,0,'M4.3 5.1H6.1L9.6 13.7H.8Z M5.2 8.6L3.5 12.8H6.9Z M17.9 5.1H19.7L23.2 13.7H14.4Z M18.8 8.6L17.1 12.8H20.5Z') +
    ink('M.8 13H9.6C9.6 19.2 .8 19.2 .8 13Z M14.4 13H23.2C23.2 19.2 14.4 19.2 14.4 13Z') +
    ink(R(3.7,4.8,16.6,2.7,1.1), R(6.4,18.6,11.2,2.8,1.1)) +
    ink(R(10.5,2.1,3,18,1.4)),

  cert: back(1.35,0.7,cushion(2.7,2.4,14,16.9,3.4)) +
    ink('M6.5 7.4Q6.5 4.6 9.3 4.6H15.4L21.2 10.4V19Q21.2 21.8 18.4 21.8H9.3Q6.5 21.8 6.5 19Z') +
    tint('M15.4 4.6V8Q15.4 10.4 17.8 10.4H21.2Z') + tick(13.7,14.8,1,paper),

  transport: back(0.85,0.15,'M1.1 14.5V10.8L3.5 6Q4.5 4 6.7 4H13.5Q15.5 4 16.5 6L19.6 12V14.5Q19.6 16.5 17.6 16.5H3.1Q1.1 16.5 1.1 14.5Z') +
    ink('M3.8 16.9V12.4Q3.8 10.9 5.1 10.3L6.7 7.1Q7.5 5.5 9.5 5.5H15.3Q17 5.5 18 7L20.4 10.5Q22.8 11.2 22.8 13.6V16.9Q22.8 18 21.7 18H4.9Q3.8 18 3.8 16.9Z M8.9 8L7.7 10.5H17.1L15.4 8Z') +
    ink(R(4.8,16,3.8,4.5,1.45), R(18,16,3.8,4.5,1.45)) +
    paper(R(6.2,13,3.5,1.9,.95), R(16.9,13,3.5,1.9,.95)),

  land: back(1.25,0.25,'M1.7 9Q1.7 7.8 2.7 7.1L8.5 2.9Q9.7 2 10.9 2.9L17.7 7.8V18.6H4.2Q1.7 18.6 1.7 16.1Z') +
    ink('M5.5 10.8Q5.5 9.6 6.5 8.9L12.7 4.5Q13.9 3.6 15.1 4.5L21.3 8.9Q22.3 9.6 22.3 10.8V19Q22.3 21.5 19.8 21.5H16.5V15.9A2.6 2.6 0 0 0 11.3 15.9V21.5H8Q5.5 21.5 5.5 19Z',C(13.9,9.4,1.45)),

  culture: group('translate(.9 .75) scale(.94 .94)', back(0,0,'M3.4 4.8H20.6Q22.6 4.8 22.6 6.8C22.6 12 18.2 14.5 12 14.5S1.4 12 1.4 6.8Q1.4 4.8 3.4 4.8Z M4 7.3C4.6 14 19.4 14 20 7.3Z')) +
    group('translate(-.8 0)', ink('M6.4 4.2Q6.4 2.9 7.7 2.9H18.9Q20.2 2.9 20.2 4.2V8.8C20.2 12.6 17.2 15.2 13.3 15.2S6.4 12.6 6.4 8.8Z',star8(13.3,8.7,3.5)) +
    ink(R(11.7,14,3.2,5,1)) + ink(R(7.7,18,11.2,3,1.2))),

  gov: back(1.2,0,'M1.5 10Q1.5 8.5 2.7 7.7L8.5 3.9Q9.7 3.1 10.9 3.9L18.2 8.6V18.9H3.7Q1.5 18.9 1.5 16.7Z') +
    ink('M5 10.2C5.5 6.9 9.3 4.8 13.5 4.8S21.5 6.9 22 10.2Q22.2 11.4 21 11.4H6Q4.8 11.4 5 10.2Z', C(13.5,8.2,1.35)) +
    ink(R(12.4,1.8,2.2,4,1.1), ...[6,11.8,17.6].map(x=>cushion(x,13.1,3.4,8.4,1))),

  other: back(1,0.85,...[2.2,12.1].flatMap(x=>[2.1,11.8].map(y=>cushion(x,y,7.9,7.9,2.3)))) +
    ink(...[5,14.9].flatMap(x=>[4.6,14.3].map(y=>cushion(x,y,7.3,7.3,2.1)))),

  license: back(1.1,0.95,cushion(1.6,3.8,17,13.5,3.2)) +
    ink(cushion(4.6,6.6,18,13.5,3.2)) + paper(C(10,11.8,2.1), R(7,15,6,2,1), R(14.5,11,5.6,1.7,.85), R(14.5,14.5,3.8,1.7,.85)),

  accred: back(1.4,0.3,seal(9.6,10.2,8)) + ink('M8.9 13H18.5V21.6Q18.5 22.6 17.5 22.1L13.7 20.1L9.9 22.1Q8.9 22.6 8.9 21.6Z') +
    ink(seal(13.7,11.1,8.2)) + tick(13.6,11,1.07,paper),
};

function categories(drawings, transform) {
  return Object.fromEntries(Object.entries(drawings).map(([name, svg]) => {
    const id = 'cat-' + name;
    const { ru, hue } = ICONS3[id];
    return [id, { ru, hue, svg: group(transform(name), svg) }];
  }));
}
// Shear around the centre of the grid and keep the balanced icons centred.
export const OFFSET = categories(offset, name => {
  const balanced = name === 'justice' || name === 'culture';
  const y = 12 * slope - (balanced ? 0 : 0.23);
  return `matrix(1 -${slope} 0 1 ${balanced ? 0 : -0.5} ${y.toFixed(2)})`;
});

// Soft. A single rounded outline carries the object. The second colour
// sits inside it. Rotate around the optical centre, keeping faces level.
const soft = {
  passport: ink(cushion(3.9,2.2,16.2,19.6,5.2)) +
    globe(12,10,tint,ink) + tint(R(8.5,16.7,7,1.9,.95)),

  family: ink(C(8.6,6.7,4), 'M1.7 17.7C1.7 14.4 4.3 11.8 8.6 11.8S15.5 14.4 15.5 17.7Q15.5 20.6 12.2 20.6H5Q1.7 20.6 1.7 17.7Z') +
    tint(C(17.1,10.4,3.2), 'M11.8 18.8C11.8 16.7 13.6 14.8 17.1 14.8S22.4 16.7 22.4 18.8Q22.4 21.2 19.6 21.2H14.6Q11.8 21.2 11.8 18.8Z'),

  edu: ink('M1.8 8C1.8 4.5 2.4 3.7 5.4 3.9Q9.5 4.2 12 6.3Q14.5 4.2 18.6 3.9C21.6 3.7 22.2 4.5 22.2 8V15C22.2 18.2 21.3 18.5 18.6 18.6C14.6 18.7 13.5 20.7 12 20.7S9.4 18.7 5.4 18.6C2.7 18.5 1.8 18.2 1.8 15Z') +
    tint('M11 5.55L12 6.3L13 5.55V17.6A1 1 0 0 1 11 17.6Z M15.2 4.63Q17.2 3.94 19.1 3.93V11Q19.1 12 18.3 11.4L17.15 10.5L16 11.4Q15.2 12 15.2 11Z'),

  health: ink(heart) + tint('M9.9 9C9.9 7.7 10.5 7.4 12 7.4S14.1 7.7 14.1 9Q14.1 9.9 15 9.9C16.3 9.9 16.6 10.5 16.6 12S16.3 14.1 15 14.1Q14.1 14.1 14.1 15C14.1 16.3 13.5 16.6 12 16.6S9.9 16.3 9.9 15Q9.9 14.1 9 14.1C7.7 14.1 7.4 13.5 7.4 12S7.7 9.9 9 9.9Q9.9 9.9 9.9 9Z'),

  tax: ink('M4 7C4 3 5 2 9 2H15C19 2 20 3 20 7V19.2C20 22.3 18.8 22.5 16.9 21.2Q16 20.6 14.9 21.2Q12 23 9.1 21.2Q8 20.6 7.1 21.2C5.2 22.5 4 22.3 4 19.2Z') +
    tint(C(9.1,8.5,1.85), C(14.9,14.7,1.85), bar(8.9,14.9,15.1,8.3,2.4)),

  justice: ink('M9.9 5.6C9.9 3.7 10 2.2 12 2.2S14.1 3.7 14.1 5.6V15.6Q14.1 17.2 15.7 17.2C17.7 17.2 18 17.9 18 19.4S17.3 21.4 15 21.4H9C6.7 21.4 6 20.9 6 19.4S6.3 17.2 8.3 17.2Q9.9 17.2 9.9 15.6Z') +
    ink('M3.3 7Q3 5.6 4.9 5.2L12 4L19.1 5.2Q21 5.6 20.7 7Q20.4 8.8 18.6 8.4L12 7.2L5.4 8.4Q3.6 8.8 3.3 7Z') +
    [5,19].map(x=>group(`translate(${x} 0)`,ink('M-1 7H1L4 12.4H-4Z M0 9L-1.4 11.7H1.4Z') +
      tint('M-4.3 12.6Q-4.3 11.7 -3.3 11.7H3.3Q4.3 11.7 4.3 12.6C4.3 17.6 -4.3 17.6 -4.3 12.6Z'))).join(''),

  cert: ink('M3.9 8C3.9 3.4 5.1 2.2 9.7 2.2H12.7Q14.7 2.2 16.1 3.6L18.7 6.2Q20.1 7.6 20.1 9.6V16C20.1 20.6 18.9 21.8 14.3 21.8H9.7C5.1 21.8 3.9 20.6 3.9 16Z') +
    tint('M13.5 2.3Q14.9 2.3 16.1 3.6L18.7 6.2Q20.1 7.6 20 8.8H17C14.4 8.8 13.5 7.9 13.5 5.3Z') +
    tick(11.8,14,1.12,tint),

  transport: ink('M1.8 14Q1.8 11.8 3.2 10L4.4 6.7C5.3 4.1 6.8 3.8 12 3.8S18.7 4.1 19.6 6.7L20.8 10Q22.2 11.8 22.2 14V17.6C22.2 20 21.8 20.6 19.8 20.6C18.1 20.6 17.3 20.3 17.3 18.2H6.7C6.7 20.3 5.9 20.6 4.2 20.6C2.2 20.6 1.8 20 1.8 17.6Z') +
    tint('M6.2 9.4L6.8 7.6C7.3 6.4 8.2 6.2 12 6.2S16.7 6.4 17.2 7.6L17.8 9.4Q18.2 10.5 17 10.4Q12 10.1 7 10.4Q5.8 10.5 6.2 9.4Z', C(6.2,14.2,1.55), C(17.8,14.2,1.55)),

  land: ink('M2.1 9.4L9 3.6Q12 1.1 15 3.6L21.9 9.4C23.7 11 22.7 12.6 21.2 12.6Q20.5 12.6 20.5 13.4V16.5C20.5 20.5 19.5 21.5 15.5 21.5H8.5C4.5 21.5 3.5 20.5 3.5 16.5V13.4Q3.5 12.6 2.8 12.6C1.3 12.6 .3 11 2.1 9.4Z') +
    ink(cushion(15.2,3.1,3.9,5.5,1.45)) + tint(cushion(7.2,13,4.2,6.9,2),cushion(13.6,12.1,3.5,3.5,1.25)),

  culture: ink('M5.3 6C5.3 3.4 5.9 2.8 8.5 2.8H15.5C18.1 2.8 18.7 3.4 18.7 6V8.4C18.7 15.9 14.1 14.1 14.1 17Q14.1 18 15.5 18C18.6 18 18.5 21.7 16.3 21.7H7.7C5.5 21.7 5.4 18 8.5 18Q9.9 18 9.9 17C9.9 14.1 5.3 15.9 5.3 8.4Z') +
    ink('M6 5H3.3C-.4 5 .9 13.6 8.1 13.6V11.3Q4 10.7 3.9 7.4H6Z M18 5H20.7C24.4 5 23.1 13.6 15.9 13.6V11.3Q20 10.7 20.1 7.4H18Z') +
    tint('M11.2 6Q12 4.5 12.8 6L13.5 7.3L15 7.6Q16.5 7.8 15.5 9L14.4 10.1L14.6 11.5Q14.9 13 13.4 12.4L12 11.7L10.6 12.4Q9.1 13 9.4 11.5L9.6 10.1L8.5 9Q7.5 7.8 9 7.6L10.5 7.3Z'),

  gov: ink('M2.6 8.3L9.6 3.4Q12 1.7 14.4 3.4L21.4 8.3C23.3 9.6 22.7 12 20.9 12H3.1C1.3 12 .7 9.6 2.6 8.3Z', cushion(1.8,17.8,20.4,3.6,1.8)) +
    ink(...[3.5,10,16.5].map(x=>cushion(x,10,4,9,1.8))) + tint(C(12,7.9,1.8)),

  other: ink(cushion(2.5,2.5,8.4,8.4,4.2),cushion(2.5,13.1,8.4,8.4,4.2),cushion(13.1,13.1,8.4,8.4,4.2)) +
    tint(R(12.6,4.8,9.4,3.8,1.9)) + tint(R(15.4,2,3.8,9.4,1.9)),

  license: ink(cushion(1.6,4.4,20.8,15.2,5.4)) +
    tint(C(8,10,2.25), 'M4.8 15C4.8 11.9 11.2 11.9 11.2 15Q11.2 16 10.2 16H5.8Q4.8 16 4.8 15Z', R(13,9,6.5,2.2,1.1), R(13,13,4.7,2.2,1.1)),

  accred: ink('M6.5 12H17.5L19 20.1Q19.4 23.2 16.5 22L12 20L7.5 22Q4.6 23.2 5 20.1Z') +
    ink(seal(12,10.1,9)) + tint(C(12,10.1,5.8)) + tick(12,10.1,.87,ink),
};

const angles = { passport:-11, edu:6, health:11, tax:9, cert:-9, transport:5, land:-12, culture:10, other:8, license:9, accred:-9 };
export const SOFT = categories(soft, name => `rotate(${angles[name] || 0} 12 12)`);
