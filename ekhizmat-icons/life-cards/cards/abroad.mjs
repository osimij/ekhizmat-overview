/* Travelling or moving abroad: a suitcase ready to go, the passport on top of a small bag */
import { ink, outside, cloud } from '../kit.mjs';
export default {
  ground: 'mint', aim: [.05, 1.12, 0], span: 4.3, lift: .39,
  inks: { SHELL: ink.coral, TRIM: ink.slate, BAG: ink.butter, STRAP: ink.wood, PASS: ink.ocean, GOLD: ink.gold },
  place: outside({ back: [cloud(-.27, .83, .95), cloud(.3, .72, .75)] }),
  glsl: `
    vec3 big(vec3 p){ return at(p, vec3(-.42, 0., -.2), -8.); }
    vec3 bag(vec3 p){ return at(p, vec3(1.02, 0., .52), -16.); }
    vec3 pass(vec3 p){ vec3 q = bag(p) - vec3(-.03, 1.02, .02); q.xz *= rot(24.); return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = big(p); add(m, box3(q - vec3(0., 1.2, 0.), vec3(.86, 1.06, .42), .2) - .012 * smoothstep(-.2, .3, cos(q.x * 14.)), SHELL);
      vec3 w = vec3(abs(q.x) - .62, q.y - .1, abs(q.z) - .24); add(m, slab(length(w.yz) - .1, w.x, .06, .03), TRIM);
      vec3 h = vec3(abs(q.x) - .3, q.y, q.z + .12); add(m, min(cap(h, vec3(0., 2.2, 0.), vec3(0., 2.74, 0.), .035), cap(vec3(q.x, h.yz), vec3(-.3, 2.76, 0.), vec3(.3, 2.76, 0.), .06)), TRIM);
      add(m, box3(q - vec3(0., 2.3, .1), vec3(.24, .05, .06), .04), TRIM);
      q = bag(p); float puff = .06 * cos(q.x * 2.2); add(m, box3(q - vec3(0., .5, 0.), vec3(.66 + .04 * cos(q.y * 3.), .48 , .38 + puff), .18) * .85, BAG);
      vec3 a = q - vec3(0., .98, 0.); a.z = abs(a.z) - .3; float ring = length(vec2(length(a.xy * vec2(1., .8)) - .32, a.z)) - .035; add(m, ring * .8, STRAP); add(m, box3(vec3(abs(q.x) - .4, q.y - .5, q.z), vec3(.05, .5, .455 + puff), .04), STRAP);
      add(m, box3(pass(p), vec3(.4, .045, .28), .03), PASS); return m; }
    float relief(vec3 p, vec3 n, float id){ return id == SHELL ? seam(big(p).z) : 0.; }
    float paint(vec3 p, vec3 n, float id){ if (id != PASS) return id; vec3 q = pass(p); float r = length(q.xz); return n.y > .5 && (r < .13 && r > .085 || r < .05) ? GOLD : id; }`,
};
