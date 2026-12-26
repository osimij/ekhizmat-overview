/* Developing or reorganising a company: an office whose floors can still be moved */
import { ink, outside, block } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.34, 0], span: 4.5, lift: .415, glow: 'PANE',
  inks: { A: ink.plaster, B: ink.butter, C: ink.teal, PANE: ink.sky, DOOR: ink.ocean, BASE: ink.stone },
  place: outside({ back: [block(-.4, .15, .68), block(-.24, .13, .56), block(.4, .16, .5), block(.24, .12, .6)] }),
  glsl: `
    float unit(vec3 p, vec3 b){ return box3(p, b, .035); }
    /* windows sit a little proud of each storey, on both seen sides */
    float panes(vec3 q, vec3 b, float n, float k){ float s = 2. * b.x / n, u = mod(q.x + b.x, s) - s * .5; float f = max(box3(vec3(u, q.y, q.z - b.z), vec3(s * .33, b.y * .58, .03), .01), abs(q.x) - b.x + .02); float t = 2. * b.z / k, v = mod(q.z + b.z, t) - t * .5; return min(f, max(box3(vec3(v, q.y, q.x - b.x), vec3(t * .33, b.y * .58, .03), .01), abs(q.z) - b.z + .02)); }
    void put(inout vec2 m, vec3 p, vec3 c, vec3 b, float n, float k, float id){ vec3 q = p - c; add(m, unit(q, b), id); add(m, panes(q, b, n, k), PANE); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); add(m, box3(p - vec3(0., .05, 0.), vec3(1.5, .05, 1.1), .03), BASE);
      vec3 q = p - vec3(-.05, .42, 0.); add(m, unit(q, vec3(1.15, .32, .78)), A); add(m, box3(q - vec3(.0, -.05, .79), vec3(.24, .26, .03), .01), DOOR); add(m, box3(vec3(abs(q.x) - .72, q.y - .02, q.z - .79), vec3(.28, .17, .03), .01), PANE); add(m, box3(vec3(q.x - 1.16, q.y - .02, abs(q.z) - .36), vec3(.03, .17, .25), .01), PANE);
      put(m, p, vec3(.12, 1.06, .02), vec3(1.05, .31, .74), 4., 3., C); put(m, p, vec3(-.2, 1.7, -.02), vec3(.95, .31, .7), 4., 3., A); put(m, p, vec3(.3, 2.34, .1), vec3(.78, .31, .66), 3., 3., B); add(m, box3(p - vec3(.1, 2.72, -.05), vec3(.24, .1, .2), .03), BASE); return m; }`,
};
