/* Personal taxes: a purse, and what is set aside from it */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, .82, .1], span: 3.9, lift: .38,
  inks: { PURSE: ink.teal, SIDE: ink.aqua, CLASP: ink.slate, COIN: ink.gold },
  place: room({ on: 'disc', x: -.05, y: 1.7, r: 1.2 }),
  glsl: `
    float coins(vec3 p, float r, float k){ float n = clamp(floor(p.y / .13), 0., k - 1.); vec3 q = p; float d = 1e3; for (int i = -1; i < 2; i++){ float j = clamp(n + float(i), 0., k - 1.); vec3 c = p - vec3(.03 * sin(j * 2.6), .065 + .13 * j, .03 * cos(j * 1.9)); d = min(d, cyl(c, r, .06, .022)); } return d; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(-.42, 0., -.18), -12.);
      float w = .8 + .32 * sin(clamp(q.y / 1.35, 0., 1.) * 3.1416 * .82); float d = box3(q - vec3(0., .7, 0.), vec3(w, .7, .48 - .12 * smoothstep(.5, 1.4, q.y)), .26) * .75; add(m, d, PURSE);
      vec3 c = q - vec3(0., 1.36, 0.); add(m, box3(c, vec3(.84, .085, .2), .07), CLASP); add(m, length(c - vec3(-.09, .16, .06)) - .11, COIN); add(m, length(c - vec3(.09, .16, -.06)) - .11, COIN);
      add(m, coins(p - vec3(1.12, 0., .1), .34, 6.), COIN); add(m, coins(p - vec3(.62, 0., .92), .34, 3.), COIN); add(m, coins(p - vec3(1.42, 0., .82), .34, 1.), COIN); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != PURSE) return 0.; vec3 q = at(p, vec3(-.42, 0., -.18), -12.); float a = q.x / (.5 + .5 * smoothstep(1.4, .5, q.y)); return smoothstep(.8, 1., q.y) * seam((abs(fract(a * 3. + .5) - .5)) * .33); }
    float paint(vec3 p, vec3 n, float id){ if (id != PURSE) return id; vec3 q = at(p, vec3(-.42, 0., -.18), -12.); return q.y < .56 + .05 * cos(q.x * 9.) ? SIDE : id; }`,
};
