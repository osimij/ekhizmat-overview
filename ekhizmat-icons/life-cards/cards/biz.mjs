/* Starting a business: a stall in the bazaar street, the first goods laid out */
import { ink, outside, poplar } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, 1.2, .1], span: 4.455, lift: .41,
  inks: { WOOD: ink.wood, STRIPE: ink.green, WHITE: ink.white, POMEGRANATE: ink.coral, APRICOT: ink.apricot, MELON: ink.lemon },
  place: outside({ edge: 1.9, wall: .95, back: [poplar(-.4, .46, .44, .062), poplar(-.285, .46, .36, .054)] }),
  glsl: `
    float pile(vec3 p, float r){ float d = 1e3; for (int i = 0; i < 3; i++) for (int j = 0; j < 2; j++) d = min(d, length(p - vec3(float(i - 1) * r * 1.98, r, (float(j) - .5) * r * 1.98)) - r);
      for (int i = 0; i < 2; i++) d = min(d, length(p - vec3((float(i) - .5) * r * 1.98, r * 2.5, 0.)) - r); return d; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); const float W = 1.26, s = .36;
      vec3 a = p - vec3(0., 2.3, .06); a.yz *= rot(20.); float b = sqrt(abs(sin((p.x + W) * 3.14159 / s)));
      add(m, box3(a - vec3(0., .05 * b, 0.), vec3(W, .06, .74), .05) * .85, 1.);
      float u = mod(p.x + W, s) - s * .5, f = p.y > 1.93 ? abs(p.x) - W : max(length(vec2(u, p.y - 1.93)) - s * .5 + .004, abs(p.x) - W); add(m, slab(max(f, p.y - 2.06), p.z - .745 - .02 * b, .045, .03) * .8, 1.);
      add(m, min(cap(vec3(abs(p.x), p.yz), vec3(1.12, .05, .62), vec3(1.12, 2.02, .62), .052), cap(vec3(abs(p.x), p.yz), vec3(1.12, .05, -.5), vec3(1.12, 2.44, -.5), .052)), 0.);
      add(m, box3(p - vec3(0., .4, .16), vec3(1.02, .38, .52), .05), 0.); add(m, box3(p - vec3(0., .8, .2), vec3(1.22, .055, .74), .045), 0.);
      add(m, pile(p - vec3(-.6, .85, .5), .15), 3.); add(m, pile(p - vec3(.2, .85, .52), .115), 4.);
      vec3 q = p - vec3(.8, 1.05, .34); q.xz *= rot(24.); add(m, (length(q / vec3(.3, .2, .21)) - 1.) * .19, 5.); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == 5.){ vec3 q = p - vec3(.8, 1.05, .34); q.xz *= rot(24.); return .012 * abs(sin(atan(q.z, q.y) * 5.)); }
      if (id != 0.) return id == 1. ? .004 * weave(lie(p, n) * 16.) : 0.; if (p.y > .74) return .004 * sin(p.z * 60. + 3. * noise(vec3(p.x * 1.6, p.z * 5., 1.)));
      float y = p.y / .256, e = abs(fract(y) - .5); return -.04 * smoothstep(.44, .5, e) + .0035 * sin(p.y * 66. + 3. * noise(vec3(p.x * 1.6, p.y * 5., floor(y) * 4.))); }
    float paint(vec3 p, vec3 n, float id){ return id == 1. && mod(floor((min(p.x, 1.2) + 1.26) / .36), 2.) > .5 ? 2. : id; }`,
};
