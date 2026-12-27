/* Where each thing stands, and in which inks.
   Each card is one of the site's own pastels (pink, blue, green, lavender, mint, cream: lightness .945, chroma
   .02-.026, as the news cards). The whole place is drawn in close steps of that one colour, so it stays behind;
   the thing takes two or three clean soft colours, and one of them answers the card.
   place(): the solid parts (ids from 6). spot(): which ink a point takes: (ink, 0 lit / 1 shade; -1 = lit, no shadow).
   sky(): what is behind; u.x -.5 to .5, u.y 0 to 1.333 from the bottom, in card widths. */
const none = `vec2 sky(vec2 u, float g){ return vec2(0.); }`;
/* a thing's material: lit, mid, deep. flat() is one ink from every side: glass, paper, china */
const soft = (L, C, h, d = .06) => [[L + .035, C * .8, h], [L - .012, C * .9, h], [L - d - .012, C * .96, h - 2]], flat = (L, C, h) => [[L, C, h], [L, C, h], [L - .07, C, h]];
/* a ground: lit, shade */
export const inks = ([L, C, h]) => [[L, C, h], [L - .028, C * 1.22, h], [L - .05, C * 1.3, h]];
const white = flat(.99, .004, 250), wood = soft(.835, .055, 70), gold = soft(.86, .095, 86);
/* a card's colour: wall, floor and the shapes behind */
const wall = h => [.945, .024, h], low = h => [.926, .032, h], floor = h => [.908, .04, h], shape = h => [.89, .046, h], light = h => [.985, .008, h];

export const PLACES = {
  /* the road over the pass */
  car: { lift: .33, zoom: .98, glsl: `
    vec2 place(vec3 p){ return vec2(max(p.y, -2.1 - p.z), 6.); }
    vec2 spot(vec3 p, vec3 n, float id, float g){ if (n.y < .5 || p.z > 1.62 || p.z < -1.5) return vec2(1., 0.); return vec2(0.); }
    float peak(vec2 u, vec2 top, float l, float r){ vec2 d = u - top; return -d.y - sqrt(d.x * d.x * (d.x < 0. ? l * l : r * r) + .0012) + .035; }
    vec2 sky(vec2 u, float g){ vec2 a = vec2(.16, .82), b = vec2(-.32, .7); float A = peak(u, a, .82, .72), B = peak(u, b, .7, .66);
      if (A > 0.) return vec2(2., u.x - a.x > (a.y - u.y) * .22 ? 1. : 0.); if (B > 0.) return vec2(2., u.x - b.x > (b.y - u.y) * .22 ? 1. : 0.); return vec2(3., 0.); }`,
    day: [floor(282), low(282), shape(282), wall(282)],
    things: [[[.73, .098, 252], [.73, .098, 252], [.67, .1, 254]], [[.6, .045, 270], [.51, .05, 270], [.46, .05, 270]], [[.45, .05, 270], [.45, .05, 270], [.45, .05, 270]], flat(.84, .075, 250), [[.98, .007, 282], [.98, .007, 282], [.98, .007, 282]], flat(.75, .11, 20)] },

  /* the niche where the quilts are kept */
  wedding: { lift: .4, zoom: 1.0, glsl: `
    float vault(vec2 p, float w, float h, float c){ return p.y > h ? max(length(p - vec2(-c, h)), length(p - vec2(c, h))) - (w + c) : max(abs(p.x) - w, -p.y); }
    vec2 place(vec3 p){ float v = vault(p.xy - vec2(.06, -.2), 1.42, .98, .22); float wall = max(p.z + 1.06, -max(v, -(p.z + 1.75))); vec2 m = vec2(wall * .9, 7.); if (p.y < m.x) m = vec2(p.y, 6.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ if (id == 6.) return vec2(0.); if (p.z < -1.7) return vec2(2., -1.); if (n.z < .5) return vec2(1., 1.); return vec2(1., 0.); }` + none,
    day: [floor(4), wall(4), light(4)],
    things: [soft(.78, .088, 8), soft(.905, .05, 2, .05), gold] },

  /* a quiet room, the window's light on the wall */
  baby: { lift: .37, zoom: 1.04, glsl: `
    vec2 place(vec3 p){ vec2 m = vec2(p.z + 1.5, 7.); if (p.y < m.x) m = vec2(p.y, 6.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ if (id == 6.) return vec2(max(abs(p.x) - 1.9, abs(p.z - .1) - 1.15) < 0. ? 2. : 0., 0.);
      vec2 q = vec2(p.x - .3 - .34 * (p.y - 1.8), p.y - 1.72), b = abs(q) - vec2(1.02, .92); return max(b.x, b.y) < 0. && abs(q.x) > .055 && abs(q.y - .3) > .055 ? vec2(3., -1.) : vec2(1., 0.); }` + none,
    day: [floor(252), wall(252), shape(252), light(252)],
    things: [wood, soft(.79, .082, 250), white, soft(.76, .11, 14)] },

  /* the bazaar street */
  biz: { lift: .41, zoom: 1.1, glsl: `
    float poplar(vec2 u, vec2 foot, float h, float w){ vec2 p = (u - foot) / vec2(w, h); float r = p.y < 0. || p.y > 1. ? -1. : pow(sin(3.1416 * pow(p.y, .8)), .55); return (r - abs(p.x)) * w; }
    vec2 place(vec3 p){ vec2 m = vec2(max(p.y, -1.9 - p.z), 6.); float w = max(max(abs(p.z + 1.75) - .16, p.y - .95), -p.y); if (w < m.x) m = vec2(w, 7.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return id == 6. ? vec2(0.) : vec2(1., n.y > .5 ? -1. : 0.); }
    vec2 sky(vec2 u, float g){ return max(poplar(u, vec2(-.4, .46), .44, .062), poplar(u, vec2(-.285, .46), .36, .054)) > 0. ? vec2(2., 0.) : vec2(3., 0.); }`,
    day: [floor(155), low(155), shape(155), wall(155)],
    things: [wood, soft(.77, .1, 158), white, soft(.74, .125, 20), soft(.84, .1, 66), soft(.89, .085, 110)] },

  /* the garden, a tree behind the wall */
  ret: { lift: .36, zoom: 1.02, glsl: `
    vec2 place(vec3 p){ vec2 m = vec2(max(p.y, -2. - p.z), 6.); float w = max(max(abs(p.z + 1.85) - .16, p.y - .8), -p.y); if (w < m.x) m = vec2(w, 7.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return id == 7. ? vec2(1., n.y > .5 ? -1. : 0.) : vec2(0.); }
    vec2 sky(vec2 u, float g){ vec2 c[4] = vec2[4](vec2(-.27, .7), vec2(-.12, .755), vec2(.04, .7), vec2(-.12, .66)); float r[4] = float[4](.115, .13, .115, .13), d = 1e3, l = 1e3, e = (n2(u * 15.) - .5) * .035 + (n2(u * 48.) - .5) * .016;
      for (int i = 0; i < 4; i++){ d = min(d, length(u - c[i]) - r[i]); l = min(l, length(u - c[i] - vec2(-.045, .05)) - r[i] * .8); } return d + e < 0. ? vec2(2., l - e * 1.4 < 0. ? 0. : 1.) : vec2(3., 0.); }`,
    day: [floor(192), low(192), shape(180), wall(192)],
    things: [wood, soft(.8, .075, 300), soft(.89, .065, 88), white, soft(.72, .1, 252), flat(.85, .07, 62)] },

  /* the house from the street, somebody is home */
  home: { lift: .44, zoom: .97, swap: ['c.y < .35 ? 0. : 5.', '4.'], glsl: `
    float gate(vec2 p, float w, float h){ return p.y > h ? length(p - vec2(0., h)) - w : max(abs(p.x) - w, -p.y); }
    vec2 place(vec3 p){ float w = max(max(p.z - .02, -.6 - p.z), -gate(p.xy - vec2(0., .1), .9, 1.6)); vec2 m = vec2(w * .9, 7.); if (p.y < m.x) m = vec2(p.y, 6.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return id == 6. ? vec2(0.) : vec2(1., 0.); }` + none,
    day: [floor(84), wall(84)],
    things: [white, soft(.75, .088, 190), flat(.965, .055, 94), gold, soft(.87, .05, 40), soft(.87, .05, 40)] },
};
/* the same place after sunset, just as quiet: a warm dark ground, the thing dimmed, the light left on */
const dim = ([L, C, h]) => [L * .74 + .01, C * .95, h];
export const dusk = (things, ground, Z) => [...things.map((t, i) => t === Z.things[2] && Z === PLACES.home ? t.map(([L, C, h]) => [L * .88, C * 1.3, h]) : t.map(dim)),
  ...ground.map((g, i) => { const [L, C, h] = g[0], up = L > .98 ? .12 : L > .93 ? (L - .94) * 1.4 : (.93 - L) * .42; return [0, .026, .04].map(d => [.292 + up - d, Math.min(C * 1.1, .034), h]); })];
