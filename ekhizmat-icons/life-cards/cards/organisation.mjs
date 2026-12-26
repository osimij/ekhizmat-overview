/* Public, political and religious organisations: the round table before the meeting */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, .82, .05], span: 4.05, lift: .38,
  inks: { TABLE: ink.wood, SEAT: ink.teal, PAPER: ink.plaster, POT: ink.ocean, LEAF: ink.leaf, LEG: ink.slate },
  place: room({ back: 1.9, on: 'window', x: -.6, y: 2.2, r: .95, rug: [0, 0, 1.75, 1.5] }),
  glsl: `
    float chair(vec3 q){ float d = cyl(q - vec3(0., .56, 0.), .34, .055, .05); vec3 b = q; float r = length(b.xz); float back = max(slab(abs(r - .36) - .035, b.y - .92, .24, .03), -b.x + .1); return min(d, back); }
    float legs(vec3 q){ vec3 a = vec3(abs(q.x), q.y, abs(q.z)); return min(cap(a, vec3(.2, .54, .2), vec3(.27, .03, .27), .032), cap(vec3(q.xy, abs(q.z)), vec3(.33, .55, .14), vec3(.36, .8, .14), .028)); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); add(m, cyl(p - vec3(0., .98, 0.), 1.05, .055, .04), TABLE); add(m, cyl(p - vec3(0., .5, 0.), .11, .46, .02), TABLE); add(m, cone(p - vec3(0., .07, 0.), .52, .2, .07, .03), TABLE);
      for (int i = 0; i < 5; i++){ vec3 q = p; q.xz *= rot(72. * float(i) + 24.); q.x -= 1.36; add(m, chair(q), SEAT); add(m, legs(q), LEG); vec3 s = q - vec3(-.62, 1.045, 0.); add(m, box3(s, vec3(.16, .012, .22), .01), PAPER); }
      vec3 v = p - vec3(0., 1.04, 0.); add(m, cone(v - vec3(0., .14, 0.), .13, .18, .14, .03), POT); for (int i = 0; i < 6; i++){ vec3 l = v - vec3(0., .26, 0.); l.xz *= rot(60. * float(i)); l.xy *= rot(-28.); add(m, ell(l - vec3(0., .2, 0.), vec3(.035, .24, .1)) * .7, LEAF); } return m; }`,
};
