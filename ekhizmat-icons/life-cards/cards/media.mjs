/* Television, publishing, culture: the studio camera, on air */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, 1.5, 0], span: 4.3, lift: .43, glow: 'AIR',
  inks: { BODY: ink.slate, LENS: ink.dark, GLASS: ink.sky, LEG: ink.steel, AIR: ink.coral, PANEL: ink.teal },
  place: room({ on: 'arch', x: -.35, y: 1.85, r: 1.3 }),
  glsl: `
    vec3 cam(vec3 p){ return at(p, vec3(-.05, 2.06, 0.), 13.); }
    float tube(vec3 q, float r, float h, float e){ return slab(length(q.yz) - r, q.x, h, e); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = cam(p); add(m, box3(q - vec3(-.12, 0., 0.), vec3(.78, .42, .34), .08), BODY); add(m, box3(q - vec3(-.16, .0, .35), vec3(.5, .25, .03), .03), PANEL);
      add(m, tube(q - vec3(.86, 0., 0.), .27, .3, .05), LENS); add(m, tube(q - vec3(1.12, 0., 0.), .33, .08, .03), LEG); float hood = max(box3(q - vec3(1.38, .0, 0.), vec3(.22, .36 + .12 * (q.x - 1.2), .42 + .12 * (q.x - 1.2)), .03), -box3(q - vec3(1.46, 0., 0.), vec3(.24, .3 + .12 * (q.x - 1.2), .36 + .12 * (q.x - 1.2)), .02)); add(m, hood * .85, LENS); add(m, tube(q - vec3(1.2, 0., 0.), .25, .04, .02), GLASS);
      add(m, box3(q - vec3(-.2, .74, .0), vec3(.42, .05, .06), .04), BODY); add(m, min(cap(q, vec3(-.52, .4, 0.), vec3(-.52, .74, 0.), .045), cap(q, vec3(.12, .4, 0.), vec3(.12, .74, 0.), .045)), BODY); add(m, tube(q - vec3(.36, .72, .16), .085, .34, .07), LEG); add(m, box3(q - vec3(-.95, .28, .1), vec3(.2, .15, .15), .05), LENS); add(m, length(q - vec3(.5, .47, .15)) - .075, AIR);
      vec3 t = p - vec3(-.05, 0., 0.); add(m, cyl(t - vec3(0., 1.56, 0.), .24, .07, .03), LEG); add(m, cyl(t - vec3(0., 1.36, 0.), .11, .2, .02), BODY); for (int i = 0; i < 3; i++){ float a = 2.0944 * float(i) + .55; vec3 e = vec3(cos(a), 0., sin(a)); add(m, cap(t, vec3(0., 1.46, 0.) + e * .1, vec3(0., .1, 0.) + e * .98, .055), BODY); add(m, length(t - vec3(0., .08, 0.) - e * .99) - .09, LENS); } add(m, cap(q, vec3(-.8, -.3, .2), vec3(-1.35, -.62, .34), .04), LEG); return m; }
    float paint(vec3 p, vec3 n, float id){ return id; }`,
};
