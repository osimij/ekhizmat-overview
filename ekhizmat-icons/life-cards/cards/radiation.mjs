/* Radiation sources and safety: the shielded cask, shut, marked and strapped to its pallet */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, 1.0, 0], span: 4., lift: .39,
  inks: { CASK: ink.steel, LID: ink.slate, SIGN: ink.butter, MARK: ink.dark, WOOD: ink.wood, METER: ink.coral },
  place: room({ on: 'arch', x: -.1, y: 1.6, r: 1.35 }),
  glsl: `
    vec3 c_(vec3 p){ return p - vec3(-.25, .24, -.1); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 w = p - vec3(-.25, 0., -.1); add(m, box3(vec3(mod(w.x + .2, .4) - .2, w.y - .2, w.z), vec3(.17, .035, 1.05), .015), WOOD); m.x = max(m.x, abs(w.x) - 1.16); add(m, box3(vec3(w.x, w.y - .09, abs(abs(w.z) - .45) - .45), vec3(1.16, .08, .1), .02), WOOD);
      vec3 q = c_(p); add(m, cyl(q - vec3(0., .72, 0.), .82, .72, .08), CASK); add(m, cyl(q - vec3(0., .14, 0.), .9, .12, .04), LID); add(m, cyl(q - vec3(0., 1.36, 0.), .9, .12, .05), LID); add(m, cyl(q - vec3(0., 1.52, 0.), .62, .08, .04), CASK); float a = atan(q.z, q.x), s = 6.28318 / 8.; a = mod(a, s) - s * .5; vec2 k = length(q.xz) * vec2(cos(a), sin(a)); add(m, cyl(vec3(k.x - .76, q.y - 1.5, k.y), .06, .05, .02), SIGN);
      vec3 h = q - vec3(0., 1.62, 0.); add(m, max(length(vec2(length(h.xy) - .3, h.z)) - .055, -h.y - .04), SIGN);
      vec3 d = at(p, vec3(1.3, 0., .72), -20.); add(m, box3(d - vec3(0., .3, 0.), vec3(.34, .3, .24), .07), METER); add(m, box3(d - vec3(0., .36, .235), vec3(.23, .14, .02), .02), SIGN); add(m, max(box3(d - vec3(0., .68, 0.), vec3(.2, .13, .05), .05), -box3(d - vec3(0., .64, 0.), vec3(.13, .08, .2), .03)), LID); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id == SIGN && p.x > .9){ vec3 d = at(p, vec3(1.3, .3, .72), -20.); vec2 u = d.xy; float r = length(u); return abs(r - .11) < .012 && u.y > 0. || abs(u.x - u.y * .55) < .012 && r < .12 && u.y > -.01 ? MARK : id; }
      if (id != CASK) return id; vec3 q = c_(p); if (q.y > 1.3 || length(q.xz) < .7) return id; float s = (atan(q.x, q.z) - .5) * .82; vec2 u = vec2(s, q.y - .74); if (box2(u, vec2(.4, .4), .08) > 0.) return id; float r = length(u); if (r < .065) return MARK; float a = atan(u.x, u.y) / 6.28318 * 3.; return r > .105 && r < .32 && abs(fract(a + .5) - .5) > .25 ? MARK : SIGN; }`,
};
