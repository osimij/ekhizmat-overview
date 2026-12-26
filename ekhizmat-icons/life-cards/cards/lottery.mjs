/* Lotteries: the drum and its numbered balls, one already out */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.22, .05], span: 4., lift: .43,
  inks: { WIRE: ink.gold, STAND: ink.slate, A: ink.coral, B: ink.blue, C: ink.butter, D: ink.green },
  place: room({ on: 'disc', x: -.1, y: 1.9, r: 1.2 }),
  glsl: `
    vec3 drum(vec3 p){ return at(p, vec3(0., 1.42, -.05), -12.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = drum(p); float r = length(q);
      /* wires: hoops through the axle, two rings round it */
      float a = atan(q.z, q.y), s = 3.14159 / 6.; float k = mod(a + .1, s) - s * .5; float w = length(vec2(r - .94, k * length(q.yz))) - .024; w = min(w, length(vec2(length(q.yz) - .94, q.x)) - .028); w = min(w, length(vec2(length(q.yz) - .74, abs(q.x) - .58)) - .024); add(m, w * .8, WIRE); add(m, slab(length(q.yz) - .16, abs(q.x) - .93, .05, .02), WIRE);
      add(m, slab(length(q.yz) - .06, q.x, 1.3, .02), STAND); vec3 h = vec3(abs(q.x) - 1.2, q.y, q.z); add(m, cap(vec3(h.x, h.y, abs(h.z)), vec3(0.), vec3(0., -1.34, .5), .06), STAND); vec3 b = at(p, vec3(0., 0., -.05), -12.); add(m, box3(b - vec3(0., .06, 0.), vec3(1.42, .06, .74), .04), STAND);
      vec3 c = q - vec3(1.36, 0., 0.); add(m, cap(c, vec3(0.), vec3(0., .3, .26), .045), STAND); add(m, cap(c, vec3(.0, .3, .26), vec3(.24, .3, .26), .07), A);
      const vec3 B_[11] = vec3[11](vec3(-.42, -.52, .1), vec3(-.05, -.66, .12), vec3(.34, -.56, .16), vec3(-.22, -.44, .5), vec3(.16, -.46, .52), vec3(-.16, -.5, -.3), vec3(.24, -.52, -.24), vec3(.5, -.3, -.06), vec3(-.02, -.3, .16), vec3(-.42, -.18, .26), vec3(.34, -.2, .34));
      for (int i = 0; i < 11; i++) add(m, length(q - B_[i]) - .2, i % 4 == 0 ? A : i % 4 == 1 ? B : i % 4 == 2 ? C : D); add(m, length(p - vec3(1.02, .22, .92)) - .22, A); return m; }`,
};
