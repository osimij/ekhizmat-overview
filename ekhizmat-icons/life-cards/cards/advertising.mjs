/* Advertising and signage: a hoarding by the road, lit at night */
import { ink, road, block, poplar } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.5, 0], span: 4.5, lift: .42, glow: 'SHEET',
  inks: { FRAME: ink.slate, SHEET: ink.sky, SUN: ink.butter, HILL: ink.teal },
  place: road({ near: 1.2, far: 1.1, back: [block(-.42, .13, .62), block(-.3, .12, .5), poplar(.33, .33, .34, .05), poplar(.43, .31, .42, .058)] }),
  glsl: `
    vec3 board(vec3 p){ return at(p, vec3(0., 1.9, -.2), -14.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = board(p); add(m, box3(q, vec3(1.62, .86, .1), .04), FRAME); add(m, box3(q - vec3(0., 0., .08), vec3(1.52, .76, .04), .01), SHEET);
      vec3 l = vec3(abs(q.x) - .72, q.y, q.z + .06); add(m, min(cap(l, vec3(0., -1.88, 0.), vec3(0., -.8, 0.), .085), cap(l, vec3(0., -1.88, -.55), vec3(0., -.5, -.06), .05)), FRAME); add(m, box3(l - vec3(0., -1.85, 0.), vec3(.2, .06, .2), .03), FRAME); add(m, box3(q - vec3(0., -.98, .2), vec3(1.62, .035, .18), .02), FRAME); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != SHEET) return id; vec3 q = board(p); if (q.z < .1) return id; vec2 u = q.xy; if (u.y < -.42 + .3 * cos((u.x - .55) * 1.7)) return HILL; if (length(u - vec2(-.62, .14)) < .34) return SUN; return id; }`,
};
