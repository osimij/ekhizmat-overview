/* A veterinary clinic: a puppy in a collar, one paw bandaged */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.12, .1], span: 3.9, lift: .4,
  inks: { COAT: ink.apricot, EAR: ink.clay, CONE: ink.sky, DARK: ink.dark, WHITE: ink.plaster, TOY: ink.teal },
  place: room({ on: 'window', x: .35, y: 2.15, r: .9, rug: [0, .15, 1.7, 1.1] }),
  glsl: `
    vec3 dog(vec3 p){ return at(p, vec3(-.18, 0., -.1), -22.); }
    vec3 head(vec3 p){ vec3 q = dog(p) - vec3(0., 1.84, .3); q.yz *= rot(-6.); return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = dog(p), s = vec3(abs(q.x), q.yz);
      float d = ell(q - vec3(0., .82, -.18), vec3(.5, .74, .5)); d = smin(d, ell(q - vec3(0., 1.12, .1), vec3(.36, .5, .32)), .2); d = smin(d, ell(s - vec3(.42, .36, .0), vec3(.24, .36, .44)), .1); d = smin(d, cap(s, vec3(.21, .95, .3), vec3(.23, .12, .46), .135), .08); d = smin(d, ell(s - vec3(.23, .1, .56), vec3(.15, .1, .2)), .05); d = smin(d, ell(s - vec3(.5, .1, .4), vec3(.15, .1, .26)), .05); d = smin(d, cap(q, vec3(.1, .3, -.6), vec3(.62, .22, -.7), .09), .1);
      vec3 h = head(p); float k = ell(h, vec3(.4, .38, .37)); k = smin(k, ell(h - vec3(0., -.1, .36), vec3(.21, .17, .25)), .1); add(m, min(d, k) * .9, COAT);
      vec3 e = vec3(abs(h.x) - .36, h.y - .08, h.z - .04); e.xy *= rot(18.); add(m, ell(e - vec3(.02, -.12, 0.), vec3(.1, .3, .19)) * .8, EAR); add(m, ell(h - vec3(0., -.02, .6), vec3(.085, .06, .06)), DARK); add(m, length(vec3(abs(h.x) - .16, h.y - .08, h.z - .335)) - .05, DARK);
      vec3 c = h - vec3(0., -.12, .08); c = c.xzy; float cone1 = max(cone(c, .36, .84, .36, .02), -cone(c - vec3(0., .02, 0.), .33, .82, .37, .01)); add(m, cone1 * .8, CONE);
      vec3 b = q - vec3(.225, .3, .43); add(m, cap(b, vec3(0., -.1, .02), vec3(0., .16, -.02), .16), WHITE); vec3 t = p - vec3(1.2, .24, .55); add(m, length(t) - .24, TOY); return m; }
    float relief(vec3 p, vec3 n, float id){ return id == WHITE ? seam((abs(fract(p.y * 7. + p.x * 2.) - .5)) * .14) : 0.; }
    float paint(vec3 p, vec3 n, float id){ if (id == TOY){ vec3 t = p - vec3(1.2, .24, .55); return abs(t.y + t.x * .4) < .045 ? WHITE : id; } if (id != COAT) return id; vec3 q = dog(p); return ell(q - vec3(0., .95, .42), vec3(.24, .42, .3)) < 0. || ell(head(p) - vec3(0., -.12, .42), vec3(.17, .12, .3)) < 0. ? WHITE : id; }`,
};
