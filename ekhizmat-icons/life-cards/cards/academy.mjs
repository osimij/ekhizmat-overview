/* School, university, journal: the old faculty building, its clock and its steps */
import { ink, outside, tree } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, 1.22, 0], span: 4.7, lift: .405, glow: 'PANE',
  inks: { STONE: ink.plaster, WALLS: ink.butter, ROOF: ink.ocean, DOOR: ink.wood, PANE: ink.sky, GOLD: ink.gold },
  place: outside({ back: [tree(-.33, .68, .9), tree(.4, .52, .8)] }),
  glsl: `
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = p - vec3(0., 0., -.1); for (int i = 0; i < 3; i++) add(m, box3(q - vec3(0., .07 + .13 * float(i), .1), vec3(1.72 - .1 * float(i), .07, 1.12 - .12 * float(i)), .015), STONE);
      add(m, box3(q - vec3(0., 1.06, -.22), vec3(1.4, .68, .62), .02), WALLS); float x = clamp(floor(q.x / .58 + .5), -2., 2.); vec3 c = q - vec3(x * .58, 1.05, .84); add(m, cyl(c, .1, .62, .01), STONE); add(m, min(box3(c - vec3(0., .6, 0.), vec3(.15, .05, .15), .02), box3(c + vec3(0., .6, 0.), vec3(.14, .04, .14), .02)), STONE);
      add(m, box3(q - vec3(0., 1.78, .06), vec3(1.56, .1, .92), .02), STONE); vec2 g = q.xy - vec2(0., 1.88); add(m, slab(gable(g, 1.5, .0, .62), q.z - .08, .84, .015), STONE);
      vec3 r = vec3(abs(q.x), q.y - 2.53, q.z - .06); r.xy *= rot(-22.4); add(m, box3(r - vec3(.84, .02, 0.), vec3(.86, .05, .95), .03), ROOF);
      vec3 k = q - vec3(0., 2.12, .93); add(m, slab(length(k.xy) - .17, k.z, .03, .01), GOLD); add(m, slab(length(k.xy) - .135, k.z - .02, .025, .005), PANE);
      add(m, box3(q - vec3(0., .86, .41), vec3(.2, .47, .03), .01), DOOR); add(m, box3(vec3(abs(abs(q.x) - .87) - .29, q.y - 1.12, q.z - .41), vec3(.14, .26, .03), .01), PANE); add(m, box3(vec3(q.x - 1.41, q.y - 1.12, abs(q.z + .22) - .3), vec3(.03, .26, .14), .01), PANE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != PANE || p.y < 1.9) return id; vec2 k = p.xy - vec2(0., 2.12); return min(max(abs(k.x) - .014, abs(k.y - .045) - .05), max(abs(k.y) - .014, abs(k.x - .035) - .04)) < 0. ? ROOF : id; }`,
};
