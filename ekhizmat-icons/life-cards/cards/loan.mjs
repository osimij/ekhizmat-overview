/* A secured loan: the house is the pledge, so it wears the padlock */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, .98, .1], span: 4.1, lift: .38,
  inks: { WALLS: ink.plaster, ROOF: ink.coral, WOOD: ink.wood, PANE: ink.sky, LOCK: ink.gold, BAR: ink.slate },
  place: room({ on: 'band', y: .72 }),
  glsl: `
    vec3 house(vec3 p){ return at(p, vec3(-.32, 0., -.22), -8.); }
    vec3 lock(vec3 p){ return at(p, vec3(1.06, 0., .82), -16.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = house(p); add(m, box3(q - vec3(0., .09, 0.), vec3(1.28, .09, .98), .04), WOOD);
      add(m, slab(gable(q.zy - vec2(0., .18), .76, 1.02, 1.72), q.x, 1.02, .02), WALLS);
      vec3 r = vec3(q.x, q.y - 1.99, abs(q.z)); r.yz *= rot(42.6); add(m, box3(r - vec3(0., -.03, .56), vec3(1.16, .055, .62), .04), ROOF); add(m, box3(q - vec3(.55, 1.86, -.32), vec3(.14, .34, .14), .03), ROOF);
      add(m, box3(q - vec3(-.42, .58, .77), vec3(.23, .4, .03), .02), WOOD); add(m, length(q - vec3(-.27, .56, .82)) - .04, LOCK);
      vec3 w = q - vec3(.42, .72, .77); add(m, box3(w, vec3(.31, .27, .03), .02), WOOD); add(m, box3(w, vec3(.25, .21, .045), .01), PANE); vec3 s = q - vec3(1.03, .72, 0.); add(m, box3(s, vec3(.03, .27, .31), .02), WOOD); add(m, box3(s, vec3(.045, .21, .25), .01), PANE);
      q = lock(p); add(m, box3(q - vec3(0., .4, 0.), vec3(.46, .4, .2), .1), LOCK); float h = q.y > .98 ? abs(length(q.xy - vec2(0., .98)) - .28) : abs(abs(q.x) - .28); add(m, max(length(vec2(h, q.z)) - .072, .7 - q.y), BAR); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != ROOF) return 0.; vec3 q = house(p); return q.y > 1.9 && abs(q.x - .55) < .15 ? 0. : seam(bricks(vec2(q.x, abs(q.z) * 1.4), vec2(.29, .24))); }
    float paint(vec3 p, vec3 n, float id){ if (id != LOCK) return id; vec3 q = lock(p); if (q.z < .19) return id; vec2 k = q.xy - vec2(0., .44); return min(length(k) - .085, max(abs(k.x) - .035, abs(k.y + .12) - .13)) < 0. ? BAR : id; }`,
};
