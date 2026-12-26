/* Proof of income and social support: a full basket: bread, milk, apples */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, .92, 0], span: 3.9, lift: .38,
  inks: { BASKET: ink.wood, BREAD: ink.apricot, MILK: ink.plaster, APPLE: ink.coral, LEAF: ink.leaf, CAP: ink.blue },
  place: room({ on: 'arch', x: -.1, y: 1.5, r: 1.35 }),
  glsl: `
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(0., 0., 0.), -8.); vec2 e = q.xz / vec2(1.32, .92); float flare = 1. + .13 * (q.y - .4); float o = (length(e) / flare - 1.) * .9; float b = max(slab(o, q.y - .45, .45, .05), -slab(o + .08, q.y - .6, .5, .02)); add(m, b * .9, BASKET);
      float rim = (length(q.xz / vec2(1.4, 1.0)) - 1.) * .95; add(m, length(vec2(rim, q.y - .9)) - .07, BASKET);
      float hoop = length(vec2(length(vec2(q.x, (q.y - .88) * .86)) - 1.36, q.z)) - .065; add(m, max(hoop, .86 - q.y) * .85, BASKET);
      /* milk */ vec3 b1 = q - vec3(-.62, .5, -.2); float d = cyl(b1 - vec3(0., .5, 0.), .27, .5, .08); d = smin(d, cyl(b1 - vec3(0., 1.12, 0.), .13, .24, .02), .22); add(m, d, MILK); add(m, cyl(b1 - vec3(0., 1.38, 0.), .165, .07, .03), CAP);
      /* loaves */ vec3 l = q - vec3(.05, 1.12, -.3); l.xy *= rot(-66.); add(m, cap(l, vec3(-.62, 0., 0.), vec3(.5, 0., 0.), .2), BREAD); l = q - vec3(.44, 1.05, -.3); l.xy *= rot(-54.); add(m, cap(l, vec3(-.6, 0., 0.), vec3(.42, 0., 0.), .2), BREAD);
      /* apples */ add(m, length(q - vec3(-.02, .98, .42)) - .27, APPLE); add(m, length(q - vec3(.5, .97, .38)) - .27, APPLE); add(m, length(q - vec3(.24, 1.06, .1)) - .27, APPLE); add(m, min(cap(q, vec3(-.02, 1.22, .42), vec3(.02, 1.34, .42), .025), cap(q, vec3(.5, 1.2, .38), vec3(.53, 1.33, .38), .025)), LEAF); return m; }
    float relief(vec3 p, vec3 n, float id){ vec3 q = at(p, vec3(0., 0., 0.), -8.); if (id == BREAD){ vec3 l = q - (q.x < .3 + (q.y - 1.1) * .5 ? vec3(.05, 1.12, -.3) : vec3(.44, 1.05, -.3)); return seam((abs(fract(l.y * 3.2 + l.x) - .5)) * .3); }
      if (id != BASKET || q.y > .84) return 0.; float a = atan(q.z / .92, q.x / 1.32); return seam(bricks(vec2(a * 1.2, q.y), vec2(.3, .15))); }`,
};
