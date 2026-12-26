/* Defending a dissertation: the lectern, the bound thesis on it, the microphone on */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, 1.2, 0], span: 3.75, lift: .41,
  inks: { WOOD: ink.wood, BOOK: ink.ocean, PAGE: ink.plaster, GOLD: ink.gold, MIC: ink.slate, PANEL: ink.clay },
  place: room({ back: 1.6, on: 'band', y: 1.05 }),
  glsl: `
    vec3 desk(vec3 p){ vec3 q = at(p, vec3(0., 1.92, 0.), -10.); q.yz *= rot(24.); return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(0., 0., 0.), -10.); add(m, box3(q - vec3(0., .08, .05), vec3(.92, .08, .7), .04), WOOD); float w = .62 + .1 * smoothstep(.2, 1.8, q.y);
      add(m, box3(q - vec3(0., .98, -.02), vec3(w, .92, .42), .04) * .9, WOOD); add(m, box3(q - vec3(0., .98, .42), vec3(w - .14, .7, .03), .02) * .9, PANEL);
      vec3 d = desk(p); add(m, box3(d, vec3(1.0, .06, .68), .04), WOOD); add(m, box3(d - vec3(0., .09, .64), vec3(1.0, .07, .04), .03), WOOD);
      vec3 b = d - vec3(-.12, .2, .06); b.xz *= rot(4.); add(m, box3(b, vec3(.56, .15, .46), .05), BOOK); add(m, box3(b - vec3(.03, 0., .02), vec3(.56, .1, .47), .02), PAGE);
      vec3 c = d - vec3(.76, .0, -.3); add(m, cyl(c - vec3(0., .09, 0.), .11, .04, .02), MIC); add(m, min(cap(c, vec3(0., .1, 0.), vec3(.02, .62, .05), .024), cap(c, vec3(.02, .62, .05), vec3(-.12, .84, .22), .024)), MIC); add(m, cap(c, vec3(-.13, .85, .24), vec3(-.23, .92, .4), .085), MIC); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != BOOK) return id; vec3 b = desk(p) - vec3(-.12, .2, .06); b.xz *= rot(4.); if (b.y < .12) return id; return box2(b.xz - vec2(0., -.14), vec2(.3, .03), .02) < 0. || box2(b.xz - vec2(0., .02), vec2(.2, .03), .02) < 0. ? GOLD : id; }`,
};
