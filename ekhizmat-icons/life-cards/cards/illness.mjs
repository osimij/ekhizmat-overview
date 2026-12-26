/* Illness: the bedside things: medicine, a thermometer, tea with lemon */
import { ink, flat, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.06, 0], span: 3.9, lift: .4,
  inks: { TABLE: ink.wood, JAR: ink.apricot, WHITE: ink.plaster, CUP: ink.blue, TEA: flat(.85, .09, 78), RED: ink.coral },
  place: room({ on: 'window', x: -.35, y: 2.2, r: .85 }),
  glsl: `
    vec3 term(vec3 p){ return at(p, vec3(.1, 1.05, .74), -10.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); add(m, box3(p - vec3(0., .94, 0.), vec3(1.4, .06, 1.0), .04), TABLE); add(m, box3(p - vec3(0., .52, 0.), vec3(1.22, .42, .84), .04), TABLE); add(m, box3(p - vec3(0., .56, .86), vec3(1.08, .26, .03), .03), TABLE); add(m, length(p - vec3(0., .56, .93)) - .075, RED); add(m, box3(vec3(abs(p.x) - 1.1, p.y - .06, abs(p.z) - .72), vec3(.07, .12, .07), .03), TABLE);
      vec3 b = p - vec3(-.55, 1., -.3); float d = cyl(b - vec3(0., .42, 0.), .36, .42, .1); d = smin(d, cyl(b - vec3(0., .88, 0.), .2, .12, .03), .08); add(m, d, JAR); add(m, cyl(b - vec3(0., 1.06, 0.), .25, .13, .03), WHITE); add(m, slab(length(b.xz) - .372, b.y - .42, .24, .01), WHITE);
      vec3 c = p - vec3(.72, 1., -.18); float w = max(cone(c - vec3(0., .29, 0.), .24, .33, .27, .05), -cone(c - vec3(0., .36, 0.), .2, .3, .26, .03)); add(m, w, CUP); add(m, max(length(vec2(length(vec2(c.x - .33, c.y - .3)) - .15, c.z)) - .04, .27 - c.x), CUP); add(m, cyl(c - vec3(0., .43, 0.), .28, .02, .01), TEA); add(m, cyl(c - vec3(0., .02, 0.), .46, .03, .02), CUP);
      vec3 l = c - vec3(-.05, .47, .06); add(m, cyl(l, .16, .02, .01), WHITE);
      vec3 t = term(p); add(m, min(cap(t, vec3(-.5, .045, 0.), vec3(.45, .045, 0.), .062), cap(t, vec3(-.5, .045, 0.), vec3(-.78, .045, 0.), .035)), WHITE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id == WHITE){ vec3 t = term(p); if (t.y < .13 && abs(t.z) < .07){ if (t.x < -.56) return RED; if (t.x < .12 && abs(t.z) < .022 && n.y > .5) return RED; }
        vec3 b = p - vec3(-.55, 1., -.3); if (b.x * b.x + b.z * b.z > .13 && b.y < .7 && b.y > .1 && b.x < .45){ float a = atan(b.x, b.z) * .37 - .1; vec2 k = abs(vec2(a, b.y - .42)); if (min(max(k.x - .05, k.y - .15), max(k.y - .05, k.x - .15)) < 0.) return CUP; }
        vec3 l = p - vec3(.67, 1.47, -.12); if (length(l) < .18 && length(l.xz) < .125) return TEA; } return id; }`,
};
