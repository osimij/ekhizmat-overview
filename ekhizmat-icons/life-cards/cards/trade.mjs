/* Exporting and importing: three containers stacked on the quay */
import { ink, outside, cloud, block } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.2, 0], span: 4.6, lift: .43,
  inks: { A: ink.coral, B: ink.teal, C: ink.butter, BAR: ink.plaster, LOCK: ink.slate },
  place: outside({ back: [cloud(.28, .98, .9)] }),
  glsl: `
    /* a container along x: corrugated sides, a framed door at the +x end */
    float crate(vec3 q){ float w = .022 * smoothstep(-.35, .35, cos(q.x * 21.)) * step(abs(q.x), 1.36); float d = box3(q, vec3(1.5, .5, .56), .03); return max(d, -max(box3(q, vec3(1.38, .4, .7), .01), .535 + w - abs(q.z))) * .85; }
    vec2 one(vec3 p, vec3 c, float a, float id){ vec3 q = at(p, c, a); vec2 m = vec2(crate(q), id); vec3 d = vec3(q.x - 1.51, q.y, abs(abs(q.z) - .25) - .1); add(m, cap(d, vec3(0., -.4, 0.), vec3(0., .4, 0.), .028), BAR); add(m, box3(vec3(q.x - 1.5, q.y, q.z), vec3(.02, .44, .012), .005), LOCK); return m; }
    vec2 map(vec3 p){ vec2 m = one(p, vec3(-.1, .5, .45), 0., A), k = one(p, vec3(.05, .5, -.78), 0., B); if (k.x < m.x) m = k; k = one(p, vec3(.12, 1.51, -.2), -4., C); if (k.x < m.x) m = k; return m; }`,
};
