/* Mining: a cart of ore on its rails, coming out of the hill */
import { ink, road, peak } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, .92, 0], span: 4.2, lift: .385,
  inks: { TUB: ink.teal, IRON: ink.slate, ORE: ink.steel, GOLD: ink.gold, SLEEPER: ink.wood },
  place: road({ near: 1.25, far: 1.1, back: [peak(-.1, .84, .8, .86), peak(.36, .66, .7, .6)] }),
  glsl: `
    float lump(vec3 p, vec3 c, float r, float a){ vec3 q = p - c; q.xz *= rot(a); q.xy *= rot(a * .7); vec3 b = abs(q); return max(max(b.x, max(b.y, b.z)) - r * .86, dot(b, vec3(.577)) - r * 1.12) - .02; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); float k = mod(p.x + .3, .6) - .3; add(m, box3(vec3(k, p.y - .05, p.z), vec3(.13, .05, .98), .03), SLEEPER); add(m, box3(vec3(0., p.y - .15, abs(p.z) - .6), vec3(1., .06, .05), .02), IRON);
      float fl = .22 * (p.y - .5); vec3 q = p - vec3(0., 1.02, 0.); float t = box3(q, vec3(1.02 + fl, .5, .72 + fl), .05) * .9; t = max(t, -box3(q - vec3(0., .3, 0.), vec3(.94 + fl, .6, .64 + fl), .04)); add(m, t, TUB); add(m, max(box3(q - vec3(0., .48, 0.), vec3(1.22, .06, .92), .04), -box3(q - vec3(0., .48, 0.), vec3(1.05, .2, .75), .04)), IRON);
      add(m, box3(p - vec3(0., .5, 0.), vec3(.9, .06, .5), .03), IRON); vec3 w = vec3(abs(p.x) - .58, p.y - .42, abs(p.z) - .62); add(m, slab(length(w.xy) - .25, w.z, .07, .03), IRON); add(m, slab(length(w.xy) - .1, w.z - .06, .04, .02), GOLD); add(m, box3(vec3(abs(p.x) - 1.28, p.y - .62, p.z), vec3(.16, .06, .08), .03), IRON);
      add(m, lump(p, vec3(-.62, 1.5, .2), .34, 20.), ORE); add(m, lump(p, vec3(.05, 1.52, .34), .36, 50.), ORE); add(m, lump(p, vec3(.68, 1.48, .16), .34, 75.), ORE); add(m, lump(p, vec3(-.3, 1.52, -.34), .36, 10.), ORE); add(m, lump(p, vec3(.42, 1.55, -.32), .36, 35.), ORE); add(m, lump(p, vec3(.0, 1.88, -.06), .34, 62.), ORE); add(m, lump(p, vec3(-.36, 1.76, .16), .2, 30.), GOLD); add(m, lump(p, vec3(.44, 1.78, .16), .2, 12.), GOLD); return m; }
    float relief(vec3 p, vec3 n, float id){ return id == TUB ? seam(abs(abs(n.x) > .5 ? p.z : p.x) - (abs(n.x) > .5 ? .3 : .42)) : 0.; }`,
};
