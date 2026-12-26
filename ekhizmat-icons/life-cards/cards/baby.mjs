/* Birth: a gahvora, the cradle with its carrying bar, in the light of a window */
import { ink, soft, room } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, .98, 0], span: 4.06, lift: .37,
  inks: { WOOD: ink.wood, QUILT: ink.blue, PILLOW: ink.white, KNOB: ink.berry },
  place: room({ on: 'window', rug: [0, .1, 1.9, 1.15] }),
  glsl: `
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); float x = abs(p.x) - 1.12;
      float o = arch(vec2(p.z, p.y - .16), .62, .98), i = arch(vec2(p.z, p.y - 1.02), .4, .12); add(m, slab(smax(o, -i, .04), x, .075, .05), 0.);
      float c = smax(abs(length(vec2(p.z, p.y - 1.95)) - 1.84) - .085, max(abs(p.z) - .92, p.y - 1.), .1); add(m, slab(c, x, .1, .05), 0.);
      add(m, box3(vec3(p.x, p.y - .66, abs(p.z) - .53), vec3(1.1, .2, .055), .045), 0.); add(m, box3(p - vec3(0., .52, 0.), vec3(1.08, .05, .52), .03), 0.);
      add(m, cap(p, vec3(-1.3, 1.66, 0.), vec3(1.3, 1.66, 0.), .062), 0.); add(m, length(vec3(abs(p.x) - 1.32, p.y - 1.66, p.z)) - .1, 3.);
      vec3 q = p - vec3(.28, .86, 0.); float u = p.x, v = p.z - p.y, k = 6.4, st = .03 * sqrt(min(abs(sin((u + v) * k)), abs(sin((u - v) * k))));
      float d = box3(q, vec3(.76, .21 + .05 * cos(p.x * 1.7), .5), .19); d = smin(d, box3(p - vec3(.3, .72, .63), vec3(.68, .3, .075), .07), .16); add(m, d - st, 1.);
      add(m, box3(p - vec3(-.44, .93, .02), vec3(.13, .2, .55), .11) - .01, 2.);
      q = p - vec3(-.78, .96, 0.); add(m, box3(q, vec3(.26, .15 - .08 * dot(q.xz, q.xz), .4), .13) * .9, 2.);
      return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != 0.) return 0.; vec2 q = abs(abs(p.x) - 1.12) < .11 ? p.yz : p.xy; return .0045 * sin((q.y + .04 * sin(q.x * 3.)) * 62. + 3. * noise(vec3(q.x * 1.6, q.y * 5., 2.))); }`,
};
