/* School: the satchel packed the evening before */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, 1.02, .1], span: 3.9, lift: .385,
  inks: { BAG: ink.ocean, POCKET: ink.sky, STRAP: ink.apricot, PAGE: ink.plaster, PENCIL: ink.butter, TIP: ink.coral },
  place: room({ on: 'band', y: .78 }),
  glsl: `
    vec3 bag(vec3 p){ return at(p, vec3(-.28, 0., -.1), -12.); }
    float pen(vec3 p){ return max(length(p.xz) - .07, abs(p.y) - .5); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = bag(p); float w = .88 - .1 * smoothstep(1.2, 2.1, q.y); add(m, box3(q - vec3(0., 1.02, -.08), vec3(w, 1.02, .46), .3) * .9, BAG);
      add(m, box3(q - vec3(0., .56, .44), vec3(.66, .4, .2), .14), POCKET); add(m, box3(q - vec3(0., .84, .5), vec3(.7, .15, .2), .08), BAG); add(m, box3(q - vec3(0., .66, .72), vec3(.075, .11, .03), .025), STRAP);
      float a = length(vec2(length((q.xy - vec2(0., 2.06)) * vec2(1., 1.1)) - .2, q.z + .1)) - .05; add(m, max(a, 1.98 - q.y), STRAP); add(m, box3(vec3(abs(q.x) - .58, q.y - 1.38, q.z - .36), vec3(.075, .5, .055), .04), STRAP);
      add(m, box3(vec3(abs(q.x) - .9, q.y - .5, q.z), vec3(.12, .3, .26), .09), POCKET);
      vec3 b = at(p, vec3(1.22, 0., .28), -24.); add(m, box3(b - vec3(0., .1, 0.), vec3(.6, .1, .44), .03), TIP); add(m, box3(b - vec3(.03, .1, .03), vec3(.6, .062, .44), .015), PAGE);
      vec3 c = p - vec3(1.22, .2, .22); add(m, max(cyl(c - vec3(0., .26, 0.), .22, .26, .03), -cyl(c - vec3(0., .34, 0.), .18, .26, .02)), STRAP);
      for (int i = 0; i < 3; i++){ vec3 k = c - vec3(-.09 + .09 * float(i), .6, .06 - .06 * float(i)); k.xy *= rot(17. - 17. * float(i)); add(m, cap(k, vec3(0., -.4, 0.), vec3(0., .2 + .1 * mod(float(i), 2.), 0.), .068), i == 1 ? TIP : i == 0 ? PENCIL : POCKET); vec3 t = k - vec3(0., .3 + .1 * mod(float(i), 2.), 0.); add(m, cone(t, .066, .012, .11, .005), PAGE); } return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != BAG) return 0.; vec3 q = bag(p); return q.z > .2 && q.y > 1.0 ? seam(q.y - 1.72 - .12 * cos(q.x * 1.8)) : 0.; }`,
};
