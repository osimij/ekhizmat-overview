/* Death of a loved one: two white flowers, as people bring them, in the quiet light of a window */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, 1.28, 0], span: 4.31, lift: 0.42,
  inks: { TABLE: ink.wood, VASE: ink.blue, PETAL: ink.plaster, STEM: ink.leaf },
  place: room({ on: 'window', x: 1.5, y: 1.75, r: 1 }),
  glsl: `
    float tulip(vec3 p, float t){ p.xy *= rot(t); float a = atan(p.z, p.x); float d = ell(p, vec3(.215, .3, .215)); return smax(d, p.y - .14 - .06 * abs(cos(a * 1.5)), .03) * .8; }
    float blade(vec3 p, vec3 c, float t, float s){ p -= c; p.xy *= rot(t); p.y -= .42; p.x += .25 * p.y * p.y * s; return ell(p, vec3(.1, .46, .035)) * .7; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.);
      add(m, cyl(p - vec3(0., .98, 0.), 1.02, .055, .04), TABLE); add(m, cyl(p - vec3(0., .5, 0.), .09, .45, .02), TABLE); add(m, cone(p - vec3(0., .07, 0.), .5, .16, .07, .03), TABLE);
      vec3 v = p - vec3(0., 1.04, 0.); float body = ell(v - vec3(0., .36, 0.), vec3(.4, .38, .4)); body = smin(body, cyl(v - vec3(0., .74, 0.), .15, .2, .03), .16); body = smin(body, cone(v - vec3(0., .95, 0.), .15, .22, .045, .02), .05); body = smax(body, -v.y + .005, .03); body = max(body, -(length(v.xz) - .13 + step(v.y, .8) * 9.)); add(m, body, VASE);
      add(m, min(cap(p, vec3(0., 1.9, 0.), vec3(-.12, 2.62, .05), .03), cap(p, vec3(.02, 1.9, 0.), vec3(.36, 2.36, .02), .03)), STEM);
      add(m, blade(p, vec3(-.04, 1.92, .04), -34., 1.), STEM); add(m, blade(p, vec3(.05, 1.92, .08), 52., -1.), STEM);
      add(m, tulip(p - vec3(-.15, 2.82, .05), -8.), PETAL); add(m, tulip(p - vec3(.52, 2.5, .02), 40.), PETAL); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != PETAL) return 0.; vec3 q = p.x < .2 ? p - vec3(-.15, 2.82, .05) : p - vec3(.52, 2.5, .02); q.xy *= rot(p.x < .2 ? -8. : 40.); float a = atan(q.z, q.x) + .9; return seam((abs(fract(a / 2.0944) - .5)) * .5); }`,
};
