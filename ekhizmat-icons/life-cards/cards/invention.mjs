/* An invention, a book, a trademark: the lamp that works, on its test stand */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, 1.2, 0], span: 4., lift: .405, glow: 'BULB',
  inks: { BULB: ink.light, WIRE: ink.apricot, CAP: ink.steel, WOOD: ink.wood, BOOK: ink.teal, PAGE: ink.plaster },
  place: room({ on: 'disc', x: -.1, y: 1.95, r: 1.2 }),
  glsl: `
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 b = at(p, vec3(0., 0., 0.), -14.); add(m, box3(b - vec3(0., .16, 0.), vec3(1.2, .16, .82), .05), BOOK); add(m, box3(b - vec3(.04, .16, .04), vec3(1.19, .1, .81), .02), PAGE);
      b = at(p, vec3(-.06, .32, -.02), 8.); add(m, box3(b - vec3(0., .13, 0.), vec3(1.0, .13, .68), .05), WIRE); add(m, box3(b - vec3(.04, .13, .04), vec3(.99, .08, .67), .02), PAGE);
      vec3 q = p - vec3(-.06, .58, 0.); add(m, cyl(q - vec3(0., .09, 0.), .52, .09, .04), WOOD); add(m, cyl(q - vec3(0., .24, 0.), .3, .08, .03), WOOD); float y = q.y - .5; add(m, cyl(q - vec3(0., .5, 0.), .235 + .018 * cos(y * 42.), .22, .04) * .8, CAP);
      vec3 g = q - vec3(0., 1.36, 0.); float d = length(g) - .62; d = smin(d, cone(g - vec3(0., -.56, 0.), .23, .36, .2, .04), .22); add(m, d, BULB);
      return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != BULB) return id; vec3 q = p - vec3(-.06, 1.94, 0.); vec2 u = vec2(dot(q.xz, vec2(.866, -.5)), dot(q, vec3(-.2035, .9135, -.352))); float t = clamp(u.x / .22, -1., 1.);
      if (abs(u.x) < .2 && abs(u.y - .13 - .07 * cos(u.x * 47.)) / sqrt(1. + 10.8 * pow(sin(u.x * 47.), 2.)) < .021) return WIRE; if (u.y < .1 && u.y > -.56 && abs(abs(u.x) - .2 + .1 * smoothstep(.0, -.5, u.y)) < .018) return WIRE; return id; }`,
};
