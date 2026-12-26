/* Banking, insurance, financial services: the safe, and the reserve beside it */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, 1., .1], span: 4.1, lift: .4,
  inks: { SAFE: ink.ocean, DOOR: ink.blue, METAL: ink.plaster, GOLD: ink.gold, FOOT: ink.slate },
  place: room({ on: 'band', y: .66 }),
  glsl: `
    vec3 safe(vec3 p){ return at(p, vec3(-.32, 0., -.25), -12.); }
    float bar(vec3 q){ float k = .3 * (q.y - .11); return box3(q - vec3(0., .11, 0.), vec3(.2 - k, .11, .4 - k), .03) * .9; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = safe(p); add(m, box3(q - vec3(0., 1.1, 0.), vec3(1.0, .98, .72), .09), SAFE); add(m, box3(vec3(abs(q.x) - .74, q.y - .08, abs(q.z) - .5), vec3(.14, .09, .13), .03), FOOT);
      add(m, box3(q - vec3(0., 1.1, .73), vec3(.82, .8, .05), .05), DOOR); vec3 w = q - vec3(.12, 1.02, .86); float r = length(w.xy), a = atan(w.y, w.x), s = 6.28318 / 5.; a = mod(a + .3, s) - s * .5; vec2 k = r * vec2(cos(a), sin(a)); add(m, length(vec2(r - .3, w.z - .06)) - .045, METAL); add(m, cap(vec3(k, w.z - .05), vec3(0.), vec3(.3, 0., 0.), .03), METAL); add(m, slab(r - .1, w.z, .1, .03), METAL);
      vec3 d = q - vec3(-.46, 1.5, .8); add(m, slab(length(d.xy) - .14, d.z, .05, .02), METAL); add(m, box3(vec3(q.x - .86, abs(q.y - 1.1) - .5, q.z - .76), vec3(.06, .15, .06), .04), METAL);
      for (int i = 0; i < 6; i++){ vec2 c = i < 3 ? vec2(-.43 + .43 * float(i), 0.) : i < 5 ? vec2(-.215 + .43 * float(i - 3), .22) : vec2(0., .44); vec3 b = at(p, vec3(1.3, 0., .3), -24.); add(m, bar(b - vec3(c, 0.)), GOLD); } return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != METAL) return id; vec3 d = safe(p) - vec3(-.46, 1.5, .8); return length(d.xy) < .15 && max(abs(d.x) - .018, abs(d.y - .06) - .05) < 0. ? FOOT : id; }`,
};
