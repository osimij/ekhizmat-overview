/* Aviation and drones: an aeroplane on its stand, a small drone above it */
import { ink, outside, cloud } from '../kit.mjs';
export default {
  ground: 'blue', aim: [-.22, 1.2, .1], span: 5.2, lift: .4,
  inks: { BODY: ink.plaster, TAIL: ink.ocean, PANE: ink.glass, WING: ink.sky, DARK: ink.slate, LAMP: ink.coral },
  place: outside({ back: [cloud(.24, .99, .95)] }),
  glsl: `
    float prof(float x){ return .44 * sqrt(clamp(1. - pow(max(x - 1.0, 0.) / 1.02, 2.2), 0., 1.)) * mix(1., .16, smoothstep(-.7, -2.3, x)); }
    float axis(float x){ return 1.02 + .26 * smoothstep(-.7, -2.3, x) - .06 * smoothstep(1.2, 2., x); }
    /* a swept wing in the xz plane: root front f, root back b, sweep, half span */
    float wing(vec3 q, float f, float b, float s, float t, float L, float h){ float z = abs(q.z); return slab(max(max((q.x - f + s * z) * .86, (b - t * z - q.x) * .97), z - L), q.y, h, h * .8); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); float x = clamp(p.x, -2.3, 2.02); add(m, max(length(vec2(p.y - axis(x), p.z)) - prof(x), abs(p.x + .14) - 2.16) * .72, BODY);
      add(m, wing(p - vec3(0., .84 + .1 * abs(p.z), 0.), .62, -.42, .52, .3, 1.95, .05) * .9, WING); add(m, wing(p - vec3(-1.98, 1.36, 0.), .2, -.3, .5, .3, .72, .035), TAIL);
      vec3 f = p - vec3(-1.98, 1.35, 0.); add(m, slab(max(max((f.x - .32 + .55 * f.y) * .87, (-.3 - .22 * f.y - f.x) * .97), abs(f.y - .42) - .44), f.z, .045, .03), TAIL);
      vec3 e = vec3(p.x - .28, p.y - .64, abs(p.z) - .92); add(m, max(slab(length(e.yz) - .2, e.x, .36, .06), -slab(length(e.yz) - .14, e.x - .36, .1, .02)), TAIL); add(m, slab(length(e.yz) - .145, e.x - .2, .1, .02), PANE);
      vec3 w = vec3(p.x + .2, p.y - .13, abs(p.z) - .36); add(m, slab(length(w.xy) - .13, w.z, .06, .03), DARK); add(m, cap(w, vec3(0.), vec3(0., .6, 0.), .035), DARK); w = p - vec3(1.42, .12, 0.); add(m, slab(length(w.xy) - .12, w.z, .06, .03), DARK); add(m, cap(w, vec3(0.), vec3(0., .6, 0.), .035), DARK);
      vec3 d = at(p, vec3(-.55, 2.85, 0.), 20.); add(m, box3(d, vec3(.2, .07, .13), .06), DARK); vec3 a = vec3(abs(d.x), d.y, abs(d.z)); add(m, cap(a, vec3(.1, .0, .06), vec3(.4, .05, .3), .025), DARK); add(m, cyl(a - vec3(.4, .1, .3), .2, .012, .01), WING); add(m, cyl(a - vec3(.4, .06, .3), .04, .05, .01), DARK); add(m, length(d - vec3(.08, -.08, .1)) - .06, LAMP); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != BODY) return id; if (p.x < -1.5) return TAIL; if (abs(p.y - axis(p.x) - .09) < .05 && p.x < 1.18 && p.x > -1.35 && abs(fract(p.x / .2) - .5) < .27 && abs(p.z) > .2) return PANE; if (p.x > 1.52 && p.x < 1.78 && p.y > axis(p.x) + .08 && p.y < axis(p.x) + .25) return PANE; if (p.y < axis(p.x) - .17) return WING; return id; }`,
};
