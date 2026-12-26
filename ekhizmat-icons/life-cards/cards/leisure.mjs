/* Leisure and culture: a painted jar on its museum stand, the rope in front */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.28, .1], span: 4.3, lift: .415,
  inks: { CLAY: ink.apricot, LINE: ink.ocean, STAND: ink.plaster, POST: ink.gold, ROPE: ink.coral },
  place: room({ on: 'arch', x: -.1, y: 1.9, r: 1.15 }),
  glsl: `
    float rad(float y){ return y < .1 ? .2 : .2 + .36 * sin(clamp((y - .1) / 1.0, 0., 1.) * 3.1416 * .93); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(-.1, 0., -.35), -8.); add(m, box3(q - vec3(0., .5, 0.), vec3(.56, .5, .56), .03), STAND); add(m, box3(q - vec3(0., 1.04, 0.), vec3(.66, .06, .66), .03), STAND); add(m, box3(q - vec3(0., .07, 0.), vec3(.66, .07, .66), .03), STAND);
      vec3 v = q - vec3(0., 1.1, 0.); float r = length(v.xz); float d = slab((r - rad(v.y)) * .72, v.y - .58, .58, .04); d = smin(d, cone(v - vec3(0., 1.26, 0.), .16, .2, .22, .03), .1); d = max(d, -cone(v - vec3(0., 1.46, 0.), .1, .15, .12, .01)); add(m, d, CLAY); add(m, tor(v - vec3(0., 1.46, 0.), .19, .04), CLAY);
      vec3 h = vec3(abs(v.x) - .3, v.y - 1.12, v.z); add(m, max(length(vec2(length(h.xy * vec2(1., .8)) - .2, h.z)) - .038, -h.x - .16) * .8, CLAY);
      for (int i = 0; i < 2; i++){ vec3 s = p - (i == 0 ? vec3(-1.12, 0., .95) : vec3(1.2, 0., .72)); add(m, cone(s - vec3(0., .05, 0.), .24, .18, .05, .02), POST); add(m, cyl(s - vec3(0., .5, 0.), .045, .5, .01), POST); add(m, length(s - vec3(0., 1.06, 0.)) - .1, POST); }
      float t = clamp((p.x + 1.12) / 2.32, 0., 1.); vec3 c = vec3(-1.12 + 2.32 * t, .92 - 1.35 * t * (1. - t), .95 - .23 * t); add(m, (length(p - c) - .055) * .75, ROPE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != CLAY) return id; vec3 v = at(p, vec3(-.1, 0., -.35), -8.) - vec3(0., 1.1, 0.); float y = v.y, a = atan(v.z, v.x); if (abs(y - .9) < .028 || abs(y - .3) < .028 || abs(y - .82) < .014) return LINE; float z = abs(fract(a * 8. / 6.28318) - .5); if (y > .4 && y < .74 && abs(y - .42 - z * .56) < .042) return LINE; return abs(y - 1.3) < .03 ? LINE : id; }`,
};
