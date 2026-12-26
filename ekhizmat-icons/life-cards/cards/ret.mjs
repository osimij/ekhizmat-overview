/* Retirement: a tapchan in the garden, tea, and nowhere to hurry to */
import { ink, flat, outside, tree } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, .72, 0], span: 4.437, lift: .36,
  inks: { WOOD: ink.wood, QUILT: ink.lilac, BOLSTER: ink.butter, CHINA: ink.white, POT: ink.ocean, TEA: flat(.85, .07, 62) },
  place: outside({ edge: 2, wall: .8, back: [tree(-.12, .72)] }),
  glsl: `
    const vec3 T = vec3(.02, 1.0, .16);
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = vec3(abs(p.x) - 1.36, p.y, abs(p.z) - .94);
      add(m, box3(p - vec3(0., .5, 0.), vec3(1.46, .1, 1.04), .05), 0.); add(m, cap(q, vec3(0., .1, 0.), vec3(0., .5, 0.), .1), 0.);
      /* rail on the two far sides */
      float r = min(box3(p - vec3(0., 1.2, -.96), vec3(1.44, .06, .06), .05), box3(p - vec3(-1.38, 1.2, 0.), vec3(.06, .06, 1.02), .05));
      float ux = mod(p.x + .23, .46) - .23, uz = mod(p.z + .24, .48) - .24; if (abs(p.x) < 1.6) r = min(r, max(cap(vec3(ux, p.y, p.z + .96), vec3(0., .55, 0.), vec3(0., 1.2, 0.), .045), abs(p.x) - 1.44)); r = min(r, max(cap(vec3(p.x + 1.38, p.y, uz), vec3(0., .55, 0.), vec3(0., 1.2, 0.), .045), abs(p.z) - 1.02)); add(m, r * .8, 0.);
      float ch = .028 * sqrt(abs(sin(p.x * 9.))); add(m, box3(p - vec3(.03, .68, .02), vec3(1.3, .09, .88), .085) - ch, 1.);
      for (int i = 0; i < 2; i++){ vec3 b = p - vec3(float(i) * 1.22 - .6, .98, -.64); float e = box2(vec2(b.x, length(b.yz)), vec2(.56, .2), .1); add(m, e, 2.); }
      add(m, box3(p - T + vec3(0., .06, 0.), vec3(.6, .045, .42), .04), 0.); vec3 l = vec3(abs(p.x - T.x) - .5, p.y - .84, abs(p.z - T.z) - .32); add(m, box3(l, vec3(.045, .1, .045), .03), 0.);
      vec3 t = p - T - vec3(-.12, .2, -.04); float pot = length(t * vec3(1., 1.08, 1.)) - .23; pot = smin(pot, cap(t, vec3(.16, -.04, .03), vec3(.36, .14, .06), .04), .08);
      vec2 h = vec2(length(t.xy - vec2(-.24, .01)) - .12, t.z); pot = min(pot, length(h) - .034); pot = smin(pot, slab(length(t.xz) - .1, t.y + .2, .035, .02), .03); add(m, pot, 4.); add(m, min(slab(length(t.xz) - .11, t.y - .2, .028, .02), length(t - vec3(0., .27, 0.)) - .045), 3.);
      for (int i = 0; i < 2; i++){ vec3 c = p - T - (i == 0 ? vec3(.36, .0, .2) : vec3(-.38, .0, .24)); float w = abs(length(c - vec3(0., .13, 0.)) - .125) - .014; w = smax(w, c.y - .13, .012); add(m, w, 3.); add(m, slab(length(c.xz) - .1, c.y - .085, .01, .006), 5.); }
      return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == 2.) return .01 * weave(vec2(p.x * 10., atan(p.y - .98, p.z + .64) * 2.4)); if (id != 0.) return 0.; bool side = p.x < -1.3 && p.y > .62; vec2 q = side ? p.zy : p.xy; if (n.y > .7) q = p.xz; if (n.x > .7) q = p.zy; return .0045 * sin((q.y + .03 * sin(q.x * 2.)) * 62. + 3. * noise(vec3(q.x * 1.6, q.y * 5., 2.))); }`,
};
