/* Building roads and railways: the roller on the new asphalt */
import { ink, road, peak } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, .98, 0], span: 4.5, lift: .385,
  inks: { BODY: ink.butter, DRUM: ink.steel, DARK: ink.slate, SEAT: ink.coral, ROAD: ink.stone },
  place: road({ near: 1.35, far: 1.2, back: [peak(-.12, .78, .74, .8), peak(.34, .64, .7, .66)] }),
  glsl: `
    float roll(vec3 q, float r, float w){ return slab(length(q.xy) - r, q.z, w, .05); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 f = p - vec3(1.12, .56, 0.), b = p - vec3(-1.0, .56, 0.);
      add(m, max(roll(f, .56, .72), -roll(f - vec3(0., 0., .72), .43, .07)), DRUM); add(m, max(roll(b, .56, .72), -roll(b - vec3(0., 0., .72), .43, .07)), DRUM); add(m, roll(f, .13, .8), DARK); add(m, roll(b, .13, .8), DARK);
      vec3 a = vec3(p.x, p.y, abs(p.z) - .82); float yf = min(cap(a, vec3(1.12, .56, 0.), vec3(.72, 1.02, 0.), .07), cap(a, vec3(-1.0, .56, 0.), vec3(-.66, 1.02, 0.), .07)); add(m, yf, BODY);
      add(m, box3(p - vec3(.02, 1.06, 0.), vec3(.9, .14, .84), .06), BODY); add(m, box3(p - vec3(.02, .72, 0.), vec3(.32, .3, .56), .05), DARK); add(m, box3(p - vec3(.66, 1.3, 0.), vec3(.5, .24, .6), .12), BODY); add(m, box3(p - vec3(1.12, 1.24, 0.), vec3(.05, .12, .42), .03), DARK);
      add(m, box3(p - vec3(-.42, 1.32, 0.), vec3(.24, .12, .3), .06), SEAT); vec3 s = p - vec3(-.64, 1.62, 0.); s.xy *= rot(10.); add(m, box3(s, vec3(.07, .32, .3), .06), SEAT); add(m, cap(p, vec3(.2, 1.4, 0.), vec3(.02, 1.76, 0.), .035), DARK); vec3 w = p - vec3(.0, 1.78, 0.); w.xy *= rot(-28.); add(m, tor(w, .19, .035), DARK);
      vec3 r = vec3(p.x, p.y, abs(p.z) - .74); add(m, min(cap(r, vec3(-.8, 1.1, 0.), vec3(-.8, 2.32, 0.), .04), cap(r, vec3(.28, 1.1, 0.), vec3(.2, 2.32, 0.), .04)), DARK); add(m, box3(p - vec3(-.3, 2.38, 0.), vec3(.78, .06, .92), .05), BODY); return m; }`,
};
