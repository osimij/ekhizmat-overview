/* Clinic, pharmacy, medicines: the medicine case, a mortar and a bottle.
   The cross is green: a red cross on white is a protected emblem. */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, .95, .1], span: 4., lift: .385,
  inks: { CASE: ink.plaster, CROSS: ink.green, METAL: ink.steel, BOTTLE: ink.apricot, STONE: ink.lilac, WOOD: ink.wood },
  place: room({ on: 'arch', x: -.1, y: 1.6, r: 1.35 }),
  glsl: `
    vec3 box(vec3 p){ return at(p, vec3(-.3, 0., -.25), -12.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = box(p); add(m, box3(q - vec3(0., .84, 0.), vec3(1.14, .8, .44), .16), CASE); vec3 h = q - vec3(0., 1.72, 0.); add(m, max(box3(h, vec3(.4, .26, .07), .1), -box3(h, vec3(.28, .15, .3), .08)), METAL); add(m, box3(vec3(abs(q.x) - .72, q.y - 1.12, q.z - .45), vec3(.09, .15, .04), .03), METAL);
      add(m, box3(vec3(abs(q.x) - .8, q.y - .03, abs(q.z) - .2), vec3(.12, .04, .08), .02), METAL); vec3 c = q - vec3(0., .74, .44); add(m, min(box3(c, vec3(.13, .38, .035), .02), box3(c, vec3(.38, .13, .035), .02)), CROSS);
      vec3 k = p - vec3(1.22, 0., .5); float b = max(cone(k - vec3(0., .36, 0.), .24, .4, .28, .06), -cone(k - vec3(0., .46, 0.), .2, .35, .25, .05)); add(m, b, STONE); add(m, cone(k - vec3(0., .07, 0.), .3, .2, .07, .03), STONE); add(m, cap(k, vec3(-.06, .36, .02), vec3(.34, .98, -.16), .075), WOOD); add(m, length(k - vec3(.35, 1.0, -.165)) - .11, WOOD);
      vec3 v = p - vec3(.42, 0., 1.0); float d = cyl(v - vec3(0., .3, 0.), .23, .3, .07); d = smin(d, cyl(v - vec3(0., .64, 0.), .1, .1, .02), .08); add(m, d, BOTTLE); add(m, cyl(v - vec3(0., .77, 0.), .13, .07, .02), CASE); add(m, cyl(v - vec3(0., .29, 0.), .237, .14, .01), CASE); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != CASE) return 0.; vec3 q = box(p); return q.y > .1 && abs(q.x) < 1.2 && q.z < .5 ? seam(q.y - 1.12) : 0.; }`,
};
