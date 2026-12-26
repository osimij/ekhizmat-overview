/* Constructing a building: the frame three floors up, the crane over it */
import { ink, outside, block } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, 1.62, 0], span: 5.3, lift: .407,
  inks: { STONE: ink.stone, CRANE: ink.apricot, WALLS: ink.brick, NET: ink.teal, CAB: ink.slate },
  place: outside({ back: [block(-.42, .16, .56), block(.42, .16, .52), block(.3, .12, .62)] }),
  glsl: `
    /* a lattice beam of half width w standing along y; its cross lines are in relief() */
    float truss(vec3 q, float w){ return box2(q.xz, vec2(w + .02), .01); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = p - vec3(.32, 0., .1); add(m, box3(q - vec3(0., .05, 0.), vec3(1.42, .05, 1.0), .02), STONE); float f = clamp(floor(q.y / .68 + .5), 1., 3.); add(m, box3(q - vec3(0., f * .68, 0.), vec3(1.3, .055, .88), .015), STONE);
      vec2 c = vec2(clamp(floor(q.x / .8 + .5), -1.5, 1.5), 0.); float cx = min(abs(abs(q.x) - 1.17), abs(abs(q.x) - .39)); float cz = abs(abs(q.z) - .76); add(m, max(box2(vec2(cx, cz), vec2(.06), .01), q.y - 2.04), STONE); add(m, max(box2(vec2(cx, cz), vec2(.02), .005), q.y - 2.36), CAB);
      add(m, box3(q - vec3(-.78, .37, .76), vec3(.33, .28, .035), .01), WALLS); add(m, box3(q - vec3(.0, .37, .76), vec3(.33, .28, .035), .01), WALLS); add(m, box3(q - vec3(1.18, .37, 0.), vec3(.035, .28, .7), .01), WALLS); add(m, box3(q - vec3(-.78, 1.05, .76), vec3(.33, .28, .035), .01), WALLS);
      vec3 t = p - vec3(-1.18, 0., -.95); add(m, box3(t - vec3(0., .08, 0.), vec3(.34, .08, .34), .02), STONE); add(m, max(truss(t, .12), abs(t.y - 1.35) - 1.27), CRANE); add(m, box3(t - vec3(.02, 2.72, .04), vec3(.2, .15, .2), .04), CAB);
      vec3 j = (t - vec3(.75, 2.96, 0.)).yxz; add(m, max(truss(j, .085), abs(j.y) - 1.62), CRANE); add(m, box3(t - vec3(-.72, 2.82, 0.), vec3(.2, .17, .14), .03), CAB); add(m, min(cap(t, vec3(0., 3., 0.), vec3(0., 3.36, 0.), .04), min(cap(t, vec3(0., 3.36, 0.), vec3(1.7, 3.04, 0.), .018), cap(t, vec3(0., 3.36, 0.), vec3(-.72, 3.04, 0.), .018))), CRANE);
      add(m, cap(t, vec3(1.8, 2.88, 0.), vec3(1.8, 2.6, 0.), .016), CAB); add(m, box3(t - vec3(1.8, 2.48, 0.), vec3(.34, .07, .12), .02), NET); return m; }
    float zig(float x, float y, float w){ float t = abs(fract(y / (w * 3.2)) - .5) * 2.; return seam((x - (t * 2. - 1.) * w) * .7) * 1.6; }
    float relief(vec3 p, vec3 n, float id){ if (id == CRANE){ vec3 t = p - vec3(-1.18, 0., -.95); if (t.y < 2.7) return zig(abs(n.x) > .5 ? t.z : t.x, t.y, .12); if (t.y < 3.08) return zig(abs(n.y) > .5 ? t.z : t.y - 2.96, t.x, .09); return 0.; } if (id != WALLS) return 0.; return seam(bricks(vec2(abs(n.x) > .5 ? p.z : p.x, p.y), vec2(.24, .11))); }`,
};
