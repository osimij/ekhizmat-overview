/* Buying and keeping weapons: the hunting gun locked away in its steel cabinet, the door just opened */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [.05, 1.32, .1], span: 4.3, lift: .43,
  inks: { STEEL: ink.slate, INSIDE: ink.stone, WOOD: ink.clay, BARREL: ink.dark, KEY: ink.gold, SHELF: ink.wood },
  place: room({ back: 1.5, on: 'band', y: .62 }),
  glsl: `
    vec3 safe(vec3 p){ return at(p, vec3(.22, 0., -.3), -14.); }
    float gun(vec3 q){ float s = box3(q - vec3(0., .34, 0.), vec3(.15 - .06 * smoothstep(.0, .55, q.y), .36, .055), .045); s = smin(s, cap(q, vec3(.02, .62, 0.), vec3(.0, .95, 0.), .062), .1); return s * .85; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = safe(p); float b = box3(q - vec3(0., 1.36, 0.), vec3(.78, 1.3, .52), .05); b = max(b, -box3(q - vec3(0., 1.36, .3), vec3(.67, 1.19, .66), .02)); add(m, b, STEEL); add(m, box3(q - vec3(0., 1.36, -.38), vec3(.7, 1.2, .03), .01), INSIDE); add(m, box3(vec3(abs(q.x) - .62, q.y - .05, abs(q.z) - .38), vec3(.09, .06, .09), .02), STEEL);
      add(m, box3(q - vec3(0., 2.06, .02), vec3(.67, .03, .36), .01), SHELF); add(m, box3(q - vec3(-.2, 2.2, .04), vec3(.3, .11, .2), .02), KEY);
      for (int i = 0; i < 2; i++){ vec3 g = q - vec3(-.3 + .46 * float(i), .2, .06); g.xy *= rot(-3.); add(m, gun(g), WOOD); add(m, cap(g, vec3(0., .72, .06), vec3(0., 1.74, .06), .036), BARREL); }
      vec3 d = q - vec3(-.76, 0., .54); d.xz *= rot(112.); d.x -= .74; add(m, box3(d - vec3(0., 1.36, 0.), vec3(.74, 1.28, .05), .03), STEEL);
      return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != STEEL) return id; vec3 d = safe(p) - vec3(-.76, 1.36, .54); d.xz *= rot(112.); return d.z < -.03 && box2(d.xy - vec2(.74, 0.), vec2(.62, 1.14), .03) < 0. ? INSIDE : id; }`,
};
