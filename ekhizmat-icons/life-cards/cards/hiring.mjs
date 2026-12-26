/* Hiring: a new office chair, nobody in it yet, the pass waiting on its back */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [.02, 1.4, 0], span: 4.1, lift: .42,
  inks: { SEAT: ink.green, FRAME: ink.slate, PASS: ink.plaster, CORD: ink.coral },
  place: room({ on: 'window', x: -.5, y: 2.1, r: 1 }),
  glsl: `
    vec3 turned(vec3 p){ p.xz *= rot(-6.); return p; }
    vec3 back(vec3 p){ vec3 b = turned(p) - vec3(0., 2.05, -.62); b.yz *= rot(-9.); b.z -= .16 * b.x * b.x; return b; }
    vec3 pass(vec3 p){ return back(p) - vec3(.16, -.12, .2); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 b = back(p); add(m, box3(b, vec3(.72, .7, .13), .125) * .9, SEAT); vec3 k = pass(p); add(m, box3(k, vec3(.21, .28, .03), .025), PASS); add(m, min(cap(k, vec3(-.03, .28, 0.), vec3(-.2, .84, -.08), .022), cap(k, vec3(.03, .28, 0.), vec3(.2, .84, -.08), .022)), CORD);
      p = turned(p); add(m, box3(p - vec3(0., 1.12, .05), vec3(.84, .16, .76), .15), SEAT); add(m, box3(p - vec3(0., 1.25, -.8), vec3(.13, .42, .05), .04), FRAME);
      vec3 r = vec3(abs(p.x) - .92, p.y, p.z); add(m, min(cap(r, vec3(-.1, 1.02, .0), vec3(0., 1.1, .0), .05), cap(r, vec3(0., 1.1, 0.), vec3(0., 1.5, 0.), .05)), FRAME); add(m, box3(r - vec3(0., 1.56, .06), vec3(.09, .06, .4), .055), FRAME);
      add(m, cap(p, vec3(0., .34, 0.), vec3(0., 1., 0.), .085), FRAME); float a = atan(p.z, p.x), s = 6.28318 / 5.; a = mod(a + .3, s) - s * .5; vec3 q = vec3(length(p.xz) * cos(a), p.y, length(p.xz) * sin(a)); add(m, cap(q, vec3(0., .36, 0.), vec3(.78, .27, 0.), .07), FRAME); add(m, length(q - vec3(.8, .13, 0.)) - .13, FRAME); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != PASS) return id; vec3 k = pass(p); if (k.z < .02) return id; return min(length(k.xy - vec2(0., .07)) - .075, max(length(k.xy - vec2(0., -.2)) - .14, -.19 - k.y)) < 0. ? SEAT : id; }`,
};
