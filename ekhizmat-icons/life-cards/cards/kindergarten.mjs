/* Kindergarten: a ring pyramid, and the blocks somebody has just built with */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, .98, .1], span: 4., lift: .385,
  inks: { A: ink.coral, B: ink.apricot, C: ink.butter, D: ink.green, E: ink.blue, WOOD: ink.wood },
  place: room({ on: 'window', x: .1, y: 2.05, r: .9, rug: [0, .2, 1.85, 1.2] }),
  glsl: `
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = p - vec3(-.55, 0., -.05); add(m, cyl(q - vec3(0., .07, 0.), .74, .07, .04), WOOD);
      for (int i = 0; i < 5; i++){ float k = float(i), R = .56 - .085 * k, r = .185 - .012 * k, y = .3 + .345 * k - .012 * k * k; float d = length(vec2(length(q.xz) - max(R - r * .4, .08), (q.y - y) * .95)) - r; add(m, min(d, cyl(q - vec3(0., y, 0.), max(R - r * .4, .08), r * .8, .02)), i == 0 ? E : i == 1 ? D : i == 2 ? C : i == 3 ? B : A); } add(m, length(q - vec3(0., 1.76, 0.)) - .17, WOOD);
      vec3 b = at(p, vec3(.98, 0., .42), -22.); add(m, box3(b - vec3(0., .3, 0.), vec3(.3), .05), B); b = at(p, vec3(1.42, 0., -.36), 12.); add(m, box3(b - vec3(0., .3, 0.), vec3(.3), .05), D);
      b = at(p, vec3(1.16, .6, .08), 4.); add(m, slab(gable(b.xy, .34, .02, .46), b.z, .3, .04), A);
      b = p - vec3(.3, .2, 1.1); add(m, length(b) - .22, C); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != B) return id; vec3 b = at(p, vec3(.98, .3, .42), -22.); if (abs(b.x) > .31 || abs(b.y) > .31) return id; return b.z > .29 && abs(length(b.xy) - .13) < .035 || b.x > .29 && box2(b.zy, vec2(.13), .02) < 0. ? C : id; }`,
};
