/* Powers of attorney, wills: a deed with its wax seal, the pen in its stand */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.0, .1], span: 4.1, lift: .39,
  inks: { PAPER: ink.plaster, LINE: ink.sky, WAX: ink.coral, WOOD: ink.wood, PEN: ink.slate, GOLD: ink.gold },
  place: room({ back: 1.6, on: 'band', y: .7 }),
  glsl: `
    vec3 deed(vec3 p){ vec3 q = at(p, vec3(-.42, 0., -.2), -12.); q.yz *= rot(-9.); return q; }
    float scroll(vec3 q){ vec2 a = q.yz - vec2(2.1, -.1), b = q.yz - vec2(.13, .1); float s = slab(max(abs(q.z) - .02, abs(q.y - 1.1) - 1.0), q.x, .88, .015); s = min(s, slab(abs(length(a) - .1) - .025, q.x, .88, .015)); return min(s, slab(abs(length(b) - .1) - .025, q.x, .88, .015)); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = deed(p); add(m, scroll(q), PAPER);
      vec3 w = q - vec3(.44, .56, .05); float a = atan(w.y, w.x); add(m, slab(length(w.xy) - .235 - .014 * sin(a * 5.) - .01 * cos(a * 3.), w.z, .05, .035), WAX); add(m, slab(abs(length(w.xy) - .13) - .02, w.z - .05, .02, .01), WAX);
      add(m, box3(vec3(abs(w.x) - .1, w.y + .32, w.z + .04), vec3(.07, .2, .012), .01), WAX);
      vec3 s = at(p, vec3(1.18, 0., .62), -14.); add(m, box3(s - vec3(0., .1, 0.), vec3(.5, .1, .36), .05), WOOD); vec3 i = s - vec3(-.2, .2, 0.); add(m, cyl(i - vec3(0., .15, 0.), .19, .15, .06), PEN); add(m, cyl(i - vec3(0., .33, 0.), .12, .05, .02), GOLD);
      vec3 f = s - vec3(.24, .2, 0.); f.xy *= rot(-20.); add(m, cone(f - vec3(0., .08, 0.), .1, .07, .1, .03), GOLD); add(m, cap(f, vec3(0., .16, 0.), vec3(0., 1.2, 0.), .06), PEN); add(m, cyl(f - vec3(0., .62, 0.), .068, .035, .01), GOLD); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != PAPER) return id; vec3 q = deed(p); if (q.z < .0 || q.y > 1.98 || q.y < .28) return id; if (box2(q.xy - vec2(0., 1.76), vec2(.4, .05), .04) < 0.) return PEN;
      for (int i = 0; i < 5; i++){ float w = i == 4 ? .3 : .62 - .06 * mod(float(i), 2.); if (box2(q.xy - vec2(-.64 + w, 1.52 - .17 * float(i)), vec2(w, .026), .02) < 0.) return LINE; } vec2 s = q.xy - vec2(-.36, .56); float c = .1 * sin(s.x * 17.), k = 1.7 * cos(s.x * 17.); return abs(s.x) < .3 && abs(s.y - c - s.x * .15) / sqrt(1. + k * k) < .02 ? PEN : id; }`,
};
