/* Farming: the tractor at the edge of the field */
import { ink, outside, hill, poplar } from '../kit.mjs';
export default {
  ground: 'green', aim: [-.02, 1.08, 0], span: 4.5, lift: .39,
  inks: { BODY: ink.coral, TYRE: ink.dark, RIM: ink.butter, PANE: ink.sky, ROOF: ink.plaster, PIPE: ink.steel },
  place: outside({ back: [poplar(.4, .36, .38, .055), hill(-.25, .6, .5), hill(.35, .5, .45, 'LOW')] }),
  glsl: `
    float tyre(vec2 q, float z, float R, float w, float n){ float r = length(q), a = atan(q.y, q.x); return max(slab(r - R + .035 * smoothstep(-.1, .3, cos(a * n + sign(z) * 2.)) * smoothstep(R - .1, R, r), z, w, .07), -slab(r - R * .56, abs(z) - w, .05, .01)); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 b = vec3(p.x + .92, p.y - .84, abs(p.z) - .74), f = vec3(p.x - 1.22, p.y - .5, abs(p.z) - .62); add(m, tyre(b.xy, b.z, .84, .23, 20.), TYRE); add(m, slab(length(b.xy) - .46, b.z, .2, .04), RIM); add(m, slab(length(b.xy) - .13, b.z, .25, .03), TYRE); add(m, tyre(f.xy, f.z, .5, .16, 15.), TYRE); add(m, slab(length(f.xy) - .27, f.z, .13, .03), RIM);
      add(m, box3(p - vec3(.72, 1.2, 0.), vec3(.86, .34, .36), .12), BODY); add(m, box3(p - vec3(.6, .8, 0.), vec3(.9, .16, .22), .05), PIPE); add(m, box3(p - vec3(-.62, 1.02, 0.), vec3(.5, .3, .5), .08), BODY); add(m, box3(p - vec3(1.58, 1.18, 0.), vec3(.03, .22, .24), .02), TYRE);
      add(m, box3(p - vec3(-.66, 1.78, 0.), vec3(.5, .52, .52), .06), PANE); vec3 c = vec3(abs(p.x + .66) - .47, p.y - 1.78, abs(p.z) - .49); add(m, box3(c, vec3(.05, .54, .05), .02), BODY); add(m, box3(p - vec3(-.66, 2.34, 0.), vec3(.66, .08, .66), .06), ROOF);
      float r = length(b.xy); add(m, max(max(slab(abs(r - .95) - .035, b.z + .02, .27, .02), -b.y - .1), -b.x - .72), BODY); add(m, cap(p, vec3(1.02, 1.4, .2), vec3(1.02, 2.1, .2), .055), PIPE); add(m, length(vec3(p.x - 1.56, p.y - 1.38, abs(p.z) - .26)) - .075, ROOF); return m; }
    float relief(vec3 p, vec3 n, float id){ return id == BODY && p.x > .2 && abs(n.z) > .5 && p.y < 1.36 ? seam((abs(fract(p.x * 4.5) - .5)) * .22) * step(p.x, 1.2) * step(.5, p.x) * step(1.02, p.y) : 0.; }`,
};
