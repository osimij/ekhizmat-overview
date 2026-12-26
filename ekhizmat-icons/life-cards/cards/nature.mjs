/* Environmental impact and waste: three bins, sorted, and a young tree */
import { ink, outside, hill, tree } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, 1.12, 0], span: 4.3, lift: .4,
  inks: { A: ink.blue, B: ink.butter, C: ink.coral, LABEL: ink.plaster, LEAF: ink.green, WOOD: ink.wood },
  place: outside({ back: [tree(-.33, .66, .85), hill(.3, .52, .55), hill(-.35, .48, .5, 'LOW')] }),
  glsl: `
    vec3 bin(vec3 p, float i){ return at(p, vec3(-1.12 + .86 * i, 0., .28 - .14 * i), -10.); }
    float tub(vec3 q){ float f = .06 * (q.y - .5); float d = box3(q - vec3(0., .68, 0.), vec3(.32 + f, .6, .34 + f), .06) * .95; return d; }
    float lid(vec3 q){ vec3 l = q - vec3(0., 1.34, 0.); return min(box3(l - vec3(0., .02 - .12 * l.z * l.z, 0.), vec3(.41, .065, .44), .05) * .9, box3(l - vec3(0., 0., .45), vec3(.16, .035, .05), .03)); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); for (int i = 0; i < 3; i++){ vec3 q = bin(p, float(i)); add(m, min(tub(q), lid(q)), float(i)); vec3 w = vec3(abs(q.x) - .24, q.y - .1, q.z + .2); add(m, slab(length(w.yz) - .1, w.x, .06, .03), WOOD); }
      vec3 t = p - vec3(1.42, 0., .35); add(m, cap(t, vec3(0.), vec3(.02, 1.5, 0.), .05), WOOD); add(m, min(cap(t, vec3(.0, .9, 0.), vec3(.24, 1.3, .06), .03), cap(t, vec3(.0, 1.05, 0.), vec3(-.2, 1.4, .04), .03)), WOOD); vec3 c = t - vec3(.02, 1.72, 0.); float d = length(c - vec3(0., .16, 0.)) - .36; d = min(d, length(c - vec3(-.25, -.12, .06)) - .28); d = min(d, length(c - vec3(.25, -.1, .1)) - .29); add(m, d, LEAF); add(m, cone(t - vec3(0., .05, 0.), .34, .22, .06, .04), WOOD); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id > C) return id; vec3 q = bin(p, id); if (q.z < .3 || q.y > 1.2) return id; vec2 u = q.xy - vec2(0., .76); if (length(u) > .2) return id; if (id == A) return box2(u, vec2(.075, .1), .01) < 0. ? A : LABEL; if (id == B) return min(box2(u + vec2(0., .04), vec2(.055, .09), .03), box2(u - vec2(0., .09), vec2(.024, .05), .01)) < 0. ? B : LABEL; float a = atan(u.y, u.x); return length(u) < .1 && length(u - vec2(.05, .05)) > .05 ? C : LABEL; }`,
};
