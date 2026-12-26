/* Company taxes: the adding machine and the long paper it has printed */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, .98, .1], span: 4., lift: .39,
  inks: { BODY: ink.teal, KEY: ink.plaster, PLUS: ink.coral, PAPER: ink.white, LINE: ink.sky, SCREEN: ink.slate },
  place: room({ on: 'band', y: .7 }),
  glsl: `
    const float T = 24.;
    vec3 body(vec3 p){ return at(p, vec3(0., 0., .1), -12.); }
    vec3 deck(vec3 p){ vec3 q = body(p) - vec3(0., .62, .18); q.yz *= rot(T); return q; }
    float curl(vec3 q){ float y = q.y - .85, z = q.z + .52 + .13 * y * y; return max(max(abs(z) - .014, abs(q.x) - .52), abs(y - .58) - .72) * .8; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = body(p); float y = .62 - .43 * (q.z - .18); float b = box3(q - vec3(0., .5, 0.), vec3(1.02, .5, .98), .12); b = smax(b, deck(p).y, .08); add(m, b, BODY);
      vec3 d = deck(p); add(m, box3(d - vec3(0., .0, -.52), vec3(.8, .05, .2), .04), SCREEN); vec2 g = d.xz - vec2(0., .28), c = clamp(floor(g / vec2(.42, .31) + .5 * vec2(0., 1.)), vec2(-2., -1.), vec2(2., 1.)); c = vec2(clamp(floor(d.x / .42 + .5), -2., 2.), clamp(floor((d.z - .28) / .3 + .5), -1., 1.)); add(m, box3(d - vec3(c.x * .4, .04, .28 + c.y * .3), vec3(.155, .07, .11), .045), c.x > 1.5 ? PLUS : KEY);
      add(m, curl(q), PAPER); vec3 r = q - vec3(0., .94, -.62); add(m, slab(length(r.yz) - .2, r.x, .56, .03), PAPER); add(m, box3(vec3(abs(r.x) - .64, r.y + .08, r.z), vec3(.05, .24, .16), .04), BODY); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id == PAPER){ vec3 q = body(p); float y = q.y - 1.28, i = floor(y / .15); if (q.y < 1.2 || q.y > 2.1 || abs(fract(y / .15) - .5) > .17) return id; float w = i == 0. ? .4 : .14 + .1 * mod(i * 3., 4.) / 2.; if (i < 0.) return id; return q.x > .42 - w && q.x < .42 || q.x > -.42 && q.x < -.22 && i > 0. ? (i == 0. ? PLUS : LINE) : id; }
      if (id == SCREEN){ vec3 d = deck(p); return d.y > .04 && abs(d.z + .52) < .09 && d.x > .1 && d.x < .66 && fract(d.x / .14) > .3 ? LINE : id; } return id; }`,
};
