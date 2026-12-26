/* Public procurement: the sealed bid, handed in before it is opened */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, .88, .1], span: 3.9, lift: .385,
  inks: { PAPER: ink.butter, FLAP: ink.apricot, SEAL: ink.coral, FILE: ink.ocean, PAGE: ink.plaster, TAB: ink.lilac },
  place: room({ on: 'arch', x: -.05, y: 1.45, r: 1.35 }),
  glsl: `
    vec3 env(vec3 p){ vec3 q = at(p, vec3(-.1, .5, .5), -12.); q.yz *= rot(-9.); return q - vec3(0., .72, 0.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 b = at(p, vec3(0., 0., .1), -4.); add(m, box3(b - vec3(0., .13, 0.), vec3(1.4, .13, .92), .04), FILE); add(m, box3(b - vec3(.04, .13, .04), vec3(1.4, .085, .92), .02), PAGE); b = at(p, vec3(.02, .26, .1), -16.); add(m, box3(b - vec3(0., .12, 0.), vec3(1.3, .12, .84), .04), TAB); add(m, box3(b - vec3(.04, .12, .04), vec3(1.3, .078, .84), .02), PAGE);
      vec3 q = env(p); add(m, box3(q, vec3(1.16, .72, .07), .05), PAPER); float f = max(q.y - .7, dot(vec2(abs(q.x), -q.y) - vec2(0., .1), normalize(vec2(.8, 1.16)))); add(m, slab(f, q.z - .075, .03, .02), FLAP);
      vec3 w = q - vec3(0., -.03, .12); float a = atan(w.y, w.x); add(m, slab(length(w.xy) - .23 - .014 * sin(a * 5.) - .01 * cos(a * 3.), w.z, .05, .035), SEAL); add(m, slab(abs(length(w.xy) - .13) - .02, w.z - .05, .02, .01), SEAL); return m; }`,
};
