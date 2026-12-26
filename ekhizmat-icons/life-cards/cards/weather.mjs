/* Hydrometeorology: the white instrument house and the wind cups */
import { ink, outside, hill, cloud } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.5, 0], span: 4.4, lift: .42,
  inks: { HOUSE: ink.plaster, ROOF: ink.ocean, LEG: ink.wood, CUP: ink.coral, MAST: ink.slate, GRASS: ink.leaf },
  place: outside({ back: [cloud(-.25, 1.0, 1.05), hill(-.25, .56, .5), hill(.4, .5, .5, 'LOW')] }),
  glsl: `
    vec3 hut(vec3 p){ return at(p, vec3(-.42, 0., -.1), -10.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = hut(p), b = q - vec3(0., 1.62, 0.); add(m, box3(b, vec3(.8, .5, .6), .03), HOUSE); add(m, box3(vec3(b.x, abs(b.y) - .52, b.z), vec3(.88, .05, .68), .02), HOUSE); add(m, box3(vec3(abs(q.x) - .68, q.y - .56, abs(q.z) - .48), vec3(.065, .56, .065), .02), LEG);
      vec3 r = vec3(q.x, q.y - 2.5, abs(q.z)); r.yz *= rot(38.); add(m, box3(r - vec3(0., .12, .5), vec3(1.0, .045, .54), .03), ROOF); add(m, slab(gable(q.zy - vec2(0., 2.1), .6, .0, .4), q.x, .78, .01), HOUSE);
      /* steps */ add(m, box3(vec3(abs(q.x) - .3, q.y - .42, q.z - 1.0 + .3 * (q.y - .4)), vec3(.035, .44, .04), .01), LEG); float s = clamp(floor(q.y / .26 + .5), 1., 3.) * .26; add(m, box3(q - vec3(0., s, 1.04 - .3 * s), vec3(.3, .025, .1), .01), LEG);
      vec3 w = p - vec3(1.28, 0., .1); add(m, cyl(w - vec3(0., .05, 0.), .26, .05, .02), MAST); add(m, cap(w, vec3(0.), vec3(0., 2.5, 0.), .04), MAST); vec3 h = w - vec3(0., 2.54, 0.); add(m, cyl(h, .08, .08, .03), MAST); for (int i = 0; i < 3; i++){ vec3 c = h; c.xz *= rot(120. * float(i) + 14.); add(m, cap(c, vec3(0.), vec3(.42, 0., 0.), .025), MAST); vec3 u = c - vec3(.5, 0., 0.); add(m, max(abs(length(u) - .16) - .018, u.z - .02), CUP); }
      vec3 v = w - vec3(0., 1.86, 0.); v.xz *= rot(-14.); add(m, cap(v, vec3(-.36, 0., 0.), vec3(.4, 0., 0.), .028), MAST); add(m, box3(v - vec3(-.42, 0., 0.), vec3(.15, .13, .015), .01), CUP); add(m, length(v - vec3(.42, 0., 0.)) - .06, CUP);
      for (int i = 0; i < 2; i++){ vec3 g = p - (i == 0 ? vec3(-1.6, 0., .7) : vec3(.75, 0., .95)); for (int j = 0; j < 3; j++){ vec3 k = g; k.xy *= rot(24. * float(j - 1)); add(m, ell(k - vec3(0., .12, 0.), vec3(.05, .19, .045)) * .8, GRASS); } } return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != HOUSE || abs(n.y) > .5) return 0.; vec3 b = hut(p) - vec3(0., 1.62, 0.); if (abs(b.y) > .4) return 0.; float e = abs(n.x) > .6 ? abs(b.z) - .5 : abs(abs(b.x) - .36) - .3; return e > 0. ? 0. : 2. * seam((abs(fract(b.y / .115) - .5)) * .115); }`,
};
