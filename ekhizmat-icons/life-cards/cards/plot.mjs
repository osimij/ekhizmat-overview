/* A plot and a house to build: the brick walls half up, the first rafters on */
import { ink, outside, tree } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, .98, 0], span: 4.5, lift: .405,
  inks: { BRICK: ink.brick, WOOD: ink.wood, SAND: ink.butter, FRAME: ink.white, BASE: ink.stone },
  place: outside({ back: [tree(-.3, .7, .95)] }),
  glsl: `
    float beam(vec3 p, vec3 a, vec3 b){ return cap(p, a, b, .055); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(0., 0., -.1), -4.);
      add(m, box3(q - vec3(0., .06, 0.), vec3(1.6, .06, 1.12), .03), BASE);
      float shell = max(box3(q - vec3(0., .75, 0.), vec3(1.42, .75, .94), .01), -box3(q - vec3(0., .8, 0.), vec3(1.24, .95, .76), .01));
      float cutB = max(1.02 - q.y, .62 - q.x), cutC = max(1.22 - q.y, .2 - q.x); shell = max(shell, max(q.y - 1.42, max(-cutB, -cutC)));
      shell = max(shell, -box3(q - vec3(-.66, .62, .9), vec3(.27, .52, .3), .01)); shell = max(shell, -box3(q - vec3(.42, .74, .9), vec3(.33, .27, .3), .01)); shell = max(shell, -box3(q - vec3(1.4, .72, 0.), vec3(.3, .27, .34), .01)); add(m, shell * .9, BRICK);
      vec3 w = q - vec3(.42, .74, .9); add(m, max(box3(w, vec3(.33, .27, .06), .01), -box3(w, vec3(.27, .21, .2), .01)), FRAME); add(m, box3(w, vec3(.025, .24, .04), .01), FRAME);
      /* rafters over the finished end */
      for (int i = 0; i < 4; i++){ float x = -1.32 + .46 * float(i); vec3 r = vec3(q.x - x, q.y, abs(q.z)); add(m, beam(r, vec3(0., 1.42, 1.04), vec3(0., 2.18, 0.)), WOOD); }
      add(m, beam(q, vec3(-1.42, 2.2, 0.), vec3(.16, 2.2, 0.)), WOOD); add(m, beam(vec3(q.xy, abs(q.z)), vec3(-1.42, 1.46, .9), vec3(.16, 1.46, .9)), WOOD);
      vec3 s = q - vec3(1.75, 0., 1.1); add(m, smax(length(s * vec3(1., 1.5, 1.)) - .5, -s.y, .05) * .7, SAND); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != BRICK || n.y > .5) return 0.; vec3 q = at(p, vec3(0., 0., -.1), -4.); return seam(bricks(vec2(abs(n.x) > .5 ? q.z : q.x, q.y), vec2(.32, .13))); }`,
};
