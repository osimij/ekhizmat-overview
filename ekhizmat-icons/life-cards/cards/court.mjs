/* A court dispute: the scales, level, with the case folders on the table beside them */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, 1.32, 0], span: 4.2, lift: .44,
  inks: { BRASS: ink.gold, WOOD: ink.wood, FILE: ink.teal, PAPER: ink.plaster },
  place: room({ on: 'arch', x: 0, y: 1.65, r: 1.35 }),
  glsl: `
    float pan(vec3 p, vec3 c){ vec3 q = p - c; float d = max(abs(length(q - vec3(0., .42, 0.)) - .56) - .022, q.y - .06) ; float r = 1e3; for (int i = 0; i < 3; i++){ float a = 2.0944 * float(i) + .5; r = min(r, cap(q, vec3(.42 * cos(a), .05, .42 * sin(a)), vec3(0., 1.02, 0.), .016)); } return min(min(d, tor(q - vec3(0., .05, 0.), .425, .032)), min(r, length(q - vec3(0., 1.03, 0.)) - .05)); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(0., 0., -.1), -14.); add(m, cyl(q - vec3(0., .1, 0.), .62, .1, .04), WOOD); add(m, cone(q - vec3(0., .29, 0.), .36, .12, .1, .03), BRASS); add(m, cone(q - vec3(0., 1.3, 0.), .075, .05, 1.05, .02), BRASS); add(m, length(q - vec3(0., .95, 0.)) - .12, BRASS);
      add(m, length(q - vec3(0., 2.5, 0.)) - .12, BRASS); vec3 b = vec3(abs(q.x), q.y - 2.34 + .14 * q.x * q.x * .55 - .06, q.z); add(m, box3(b, vec3(1.14, .045, .05), .035) * .85, BRASS);
      add(m, pan(vec3(abs(q.x), q.yz), vec3(1.12, 1.24, 0.)), BRASS);
      vec3 f = at(p, vec3(1.3, 0., -.3), -20.); add(m, box3(f - vec3(0., .09, 0.), vec3(.62, .09, .44), .03), FILE); add(m, box3(f - vec3(.03, .09, .03), vec3(.62, .055, .44), .015), PAPER); f = at(p, vec3(1.28, .18, -.32), -6.); add(m, box3(f - vec3(0., .08, 0.), vec3(.58, .08, .4), .03), FILE); add(m, box3(f - vec3(.03, .08, .03), vec3(.58, .05, .4), .015), PAPER); return m; }`,
};
