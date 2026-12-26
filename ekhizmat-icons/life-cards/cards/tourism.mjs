/* Tourism and sport: a tent under the mountains, a light on inside */
import { ink, outside, peak } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, .92, .1], span: 4.3, lift: .38, glow: 'INSIDE',
  inks: { TENT: ink.apricot, FLAP: ink.butter, INSIDE: ink.light, PACK: ink.teal, STRAP: ink.clay, POLE: ink.wood },
  place: outside({ back: [peak(.1, .88, .84, .74), peak(-.36, .7, .7, .66)] }),
  glsl: `
    vec3 tent(vec3 p){ return at(p, vec3(-.35, 0., -.15), -16.); }
    float tri(vec2 q, float w, float h){ vec2 a = vec2(abs(q.x), q.y); float sag = .05 * sin(clamp(q.y / h, 0., 1.) * 3.1416); return max(dot(a - vec2(0., h), normalize(vec2(h, w))) + sag, -q.y) * .93; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = tent(p); float o = slab(tri(q.xy, 1.44, 1.62), q.z, 1.08, .03), i = slab(tri(q.xy - vec2(0., .0), 1.36, 1.52), q.z - .06, 1.06, .01); add(m, max(o, -i), TENT); add(m, box3(q - vec3(0., .02, 0.), vec3(1.36, .02, 1.0), .01), FLAP); add(m, slab(tri(q.xy, 1.34, 1.48), q.z + .3, .02, .01), INSIDE);
      /* the front: two flaps tied back */
      vec2 a = vec2(abs(q.x), q.y); float gap = a.x - .1 - .62 * pow(clamp(1. - q.y / 1.46, 0., 1.), .7); add(m, max(slab(tri(q.xy, 1.4, 1.58), q.z - 1.08, .035, .02), -gap) * .85, FLAP);
      add(m, cap(q, vec3(0., 1.5, 1.1), vec3(0., 1.82, 1.1), .035), POLE); add(m, min(cap(vec3(abs(q.x), q.yz), vec3(.0, 1.6, 1.1), vec3(.85, .03, 1.75), .014), length(vec3(abs(q.x) - .85, q.y - .04, q.z - 1.75)) - .05), POLE);
      vec3 b = at(p, vec3(1.5, 0., .35), -20.); add(m, box3(b - vec3(0., .52, 0.), vec3(.36, .5, .25), .15), PACK); add(m, box3(b - vec3(0., .34, .24), vec3(.25, .2, .1), .08), FLAP); vec3 r = b - vec3(0., 1.1, 0.); add(m, slab(length(r.yz) - .15, r.x, .44, .05), STRAP); add(m, box3(vec3(abs(b.x) - .2, b.y - .75, b.z - .25), vec3(.035, .3, .03), .02), STRAP); return m; }`,
};
