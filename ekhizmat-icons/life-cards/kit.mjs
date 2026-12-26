/* What a life-event card is made of: the colours, the places and two helpers for outlines.
   Everything a card may use is here or in kit.glsl; the rules are in docs/life-events-card-design-guide.md. */

/* ---------- colour: OKLCH in, hex out ---------- */
export function hex([L, C, h]){
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
    .map(v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055))).toString(16).padStart(2, '0')).join('');
}

/* ---------- the card's colour: one of the site's six pastels, by hue ---------- */
export const HUES = { pink: 4, cream: 84, green: 155, mint: 192, blue: 252, lavender: 282 };
const step = ([L, C, h]) => [[L, C, h], [L - .028, C * 1.22, h], [L - .05, C * 1.3, h]];   /* lit, in shadow, deep */
/* the place is five close steps of that one colour, in the order kit.glsl names them */
export const ground = (name, h = HUES[name]) => [[.908, .04, h], [.945, .024, h], [.926, .032, h], [.89, .046, h], [.985, .008, h]].map(step);

/* ---------- the thing's inks: [lit, turned away, deep] ---------- */
/* soft(): a solid with three sides. flat(): one ink from every side: paper, glass, china */
export const soft = (L, C, h, d = .06) => [[L + .035, C * .8, h], [L - .012, C * .9, h], [L - d - .012, C * .96, h - 2]];
export const flat = (L, C, h) => [[L, C, h], [L, C, h], [L - .07, C, h]];
export const ink = {
  /* neutrals */
  white: flat(.99, .004, 250), plaster: [[.992, .004, 250], [.962, .009, 255], [.915, .018, 260]], wood: soft(.835, .055, 70), clay: soft(.8, .075, 48), stone: soft(.87, .014, 250),
  steel: soft(.8, .028, 255), slate: soft(.62, .045, 262), dark: [[.6, .045, 270], [.51, .05, 270], [.46, .05, 270]], glass: flat(.45, .05, 270),
  /* warm */
  gold: soft(.86, .095, 86), butter: soft(.89, .065, 88), light: flat(.965, .055, 94), lemon: soft(.89, .085, 110), apricot: soft(.84, .1, 66), brick: soft(.87, .05, 40),
  coral: soft(.74, .125, 20), berry: soft(.76, .11, 14), rose: soft(.78, .088, 8), blush: soft(.905, .05, 2, .05),
  /* cool */
  green: soft(.77, .1, 158), leaf: soft(.81, .095, 140), teal: soft(.75, .088, 190), aqua: soft(.88, .05, 200), sky: soft(.87, .055, 245), blue: soft(.79, .082, 250), ocean: soft(.72, .1, 252), lilac: soft(.8, .075, 300), mauve: soft(.88, .045, 305),
};

/* ---------- sunset: the same scene, just as quiet. The thing is dimmed; its `glow` ink stays lit ---------- */
const dim = ([L, C, h]) => [L * .74 + .01, C * .95, h], lit = ([L, C, h]) => [L * .88, C * 1.3, h];
export const dusk = (things, land, glow) => [...things.map((t, i) => t.map(i === glow ? lit : dim)),
  ...land.map(([[L, C, h]]) => { const up = L > .98 ? .12 : L > .93 ? (L - .94) * 1.4 : (.93 - L) * .42; return [0, .026, .04].map(d => [.292 + up - d, Math.min(C * 1.1, .034), h]); })];

/* ---------- places. Each gives place() the solid parts (ids from 6), spot() their ink, sky() what is behind ---------- */
const g = v => Number.isInteger(v) ? v + '.' : String(v), v2 = p => `vec2(${p.map(g)})`, behind = back => `vec2 sky(vec2 u, float g){ ${back.join(' ')} return vec2(WALL, 0.); }`;
/* shapes for `back`, nearest first; x, y in card widths from the middle and the foot of the card */
export const peak = (x, y, l = .8, r = .7) => `if (peak(u, ${v2([x, y])}, ${g(l)}, ${g(r)}) > 0.) return vec2(SHAPE, u.x - ${g(x)} > (${g(y)} - u.y) * .22 ? 1. : 0.);`;
export const poplar = (x, y, h, w = h * .145) => `if (poplar(u, ${v2([x, y])}, ${g(h)}, ${g(w)}) > 0.) return vec2(SHAPE, 0.);`;
export const fir = (x, y, h, w = h * .3) => `if (fir(u, ${v2([x, y])}, ${g(h)}, ${g(w)}) > 0.) return vec2(SHAPE, 0.);`;
export const tree = (x, y, k = 1) => `{ vec2 c = crown(u, ${v2([x, y])}, ${g(k)}); if (c.x > 0.) return vec2(SHAPE, c.y); }`;
export const block = (x, w, top, ink = 'SHAPE') => `if (block(u, ${g(x)}, ${g(w)}, ${g(top)}) > 0.) return vec2(${ink}, 0.);`;
export const cloud = (x, y, k = 1) => `if (cloud(u, ${v2([x, y])}, ${g(k)}) > 0.) return vec2(LIGHT, 0.);`;
export const hill = (x, y, w = .5, ink = 'SHAPE') => `if (hill(u, ${g(x)}, ${g(y)}, ${g(w)}) > 0.) return vec2(${ink}, 0.);`;

/* a room: floor and back wall. `on` is one quiet mark on the wall: window light, an arch, a disc, a lower band. rug: [x, z, half width, half depth] */
export const room = ({ back = 1.5, on = '', x = .3, y = 1.72, r = 1, rug = null } = {}) => ({ glsl: `
    vec2 place(vec3 p){ vec2 m = vec2(p.z + ${g(back)}, 7.); if (p.y < m.x) m = vec2(p.y, 6.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ if (id == 6.) return vec2(${rug ? `max(abs(p.x - ${g(rug[0])}) - ${g(rug[2])}, abs(p.z - ${g(rug[1])}) - ${g(rug[3])}) < 0. ? SHAPE : ` : ''}FLOOR, 0.);
      ${{ window: `vec2 q = vec2(p.x - ${g(x)} - .34 * (p.y - ${g(y)} - .08), p.y - ${g(y)}), b = abs(q) - vec2(1.02, .92) * ${g(r)}; if (max(b.x, b.y) < 0. && abs(q.x) > .055 && abs(q.y - .3 * ${g(r)}) > .055) return vec2(LIGHT, -1.);`,
      arch: `if (arch(p.xy - vec2(${g(x)}, 0.), ${g(r)}, ${g(y)}) < 0.) return vec2(LIGHT, -1.);`, disc: `if (length(p.xy - vec2(${g(x)}, ${g(y)})) < ${g(r)}) return vec2(LIGHT, -1.);`, band: `if (p.y < ${g(y)}) return vec2(LOW, 0.);` }[on] || ''} return vec2(WALL, 0.); }` + behind([]) });
/* out of doors: the ground ends at the horizon, with shapes behind; wall: height of a low wall along the back */
export const outside = ({ edge = 2.1, wall = 0, back = [] } = {}) => ({ glsl: (wall ? `
    vec2 place(vec3 p){ vec2 m = vec2(max(p.y, ${g(-edge)} - p.z), 6.); float w = max(max(abs(p.z + ${g(+(edge - .15).toFixed(2))}) - .16, p.y - ${g(wall)}), -p.y); if (w < m.x) m = vec2(w, 7.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return id == 6. ? vec2(FLOOR, 0.) : vec2(LOW, n.y > .5 ? -1. : 0.); }
    ` : `
    vec2 place(vec3 p){ return vec2(max(p.y, ${g(-edge)} - p.z), 6.); }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return n.y < .5 ? vec2(LOW, 0.) : vec2(FLOOR, 0.); }
    `) + behind(back) });
/* a road running past, with its verge on both sides */
export const road = ({ near = 1.62, far = 1.5, back = [] } = {}) => ({ glsl: `
    vec2 place(vec3 p){ return vec2(max(p.y, -2.1 - p.z), 6.); }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return n.y < .5 || p.z > ${g(near)} || p.z < ${g(-far)} ? vec2(LOW, 0.) : vec2(FLOOR, 0.); }
    ` + behind(back) });
/* a place written for one card: its own place(), spot() and sky() */
export const own = (glsl, back = null) => ({ glsl: glsl + (back ? behind(back) : '') });

/* no place at all: the thing and its shadow on the card's one flat colour (render.mjs, the head of the guide page) */
export const BARE = own('vec2 place(vec3 p){ return vec2(p.y, 6.); }\nvec2 spot(vec3 p, vec3 n, float id, float g){ return vec2(FLOOR, 0.); }\nvec2 sky(vec2 u, float g){ return vec2(FLOOR, 0.); }\n');
export const bare = pal => { const [floor, wall] = pal.slice(6); return [...pal.slice(0, 6), ...Array(5).fill([wall[0], wall[1], floor[2]])]; };

/* ---------- outlines ---------- */
const f4 = v => v.toFixed(4), hermite = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/* outline('name', points): a smooth closed outline as a GLSL distance `float name(vec2)`; a point given twice is a sharp corner */
export const outline = (name, P, k = 4) => { const n = P.length, at = i => P[(i + n) % n], v = P.flatMap((_, i) => Array.from({ length: '' + at(i) === '' + at(i + 1) ? 1 : k }, (_, j) => [0, 1].map(e => hermite(at(i - 1)[e], at(i)[e], at(i + 1)[e], at(i + 2)[e], j / k)))), N = v.length;
  return `const vec2 ${name}_[${N}] = vec2[${N}](${v.map(q => `vec2(${q.map(f4)})`).join(',')});
    float ${name}(vec2 p){ float d = 1e3, s = 1.; for (int i = 0, j = ${N - 1}; i < ${N}; j = i, i++){ vec2 a = ${name}_[i], e = ${name}_[j] - a, w = p - a, b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= a.y, p.y < ${name}_[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }
    `; };
/* line('name', points): a smooth line y = name(x) through the points, left to right */
export const line = (name, P) => `float ${name}(float x){ const vec2 v[${P.length}] = vec2[${P.length}](${P.map(q => `vec2(${q.map(f4)})`).join(',')}); for (int i = 1; i < ${P.length}; i++) if (x < v[i].x) return mix(v[i - 1].y, v[i].y, smoothstep(v[i - 1].x, v[i].x, x)); return v[${P.length - 1}].y; }
    `;
