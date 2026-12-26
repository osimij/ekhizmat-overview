/* Legal practice: the advocate's briefcase and the codes they work from */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, .95, .1], span: 4.1, lift: .385,
  inks: { LEATHER: ink.clay, STRAP: ink.wood, METAL: ink.gold, A: ink.ocean, B: ink.lilac, PAGE: ink.plaster },
  place: room({ on: 'band', y: .7 }),
  glsl: `
    vec3 bag(vec3 p){ return at(p, vec3(-.42, 0., .1), -12.); }
    /* a book standing, its spine towards us */
    void book(inout vec2 m, vec3 p, float x, float w, float h, float t, float id){ vec3 q = at(p, vec3(x, 0., -.32), -12.); q.xy *= rot(t); q -= vec3(0., h, 0.); add(m, max(box3(q, vec3(w, h, .5), .04), -box3(q - vec3(0., .1, -.1), vec3(w - .045, h, .52), .01)), id); add(m, box3(q - vec3(0., -.02, -.06), vec3(w - .04, h - .05, .42), .01), PAGE); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); book(m, p, .82, .17, .86, 0., A); book(m, p, 1.18, .15, .76, 0., B); book(m, p, 1.56, .16, .82, 9., A);
      vec3 q = bag(p); add(m, box3(q - vec3(0., .68, 0.), vec3(1.05, .66, .3), .12), LEATHER); add(m, box3(q - vec3(0., .98, .06), vec3(1.07, .38, .3), .1), STRAP); add(m, box3(vec3(abs(q.x) - .62, q.y - .72, q.z - .34), vec3(.075, .3, .05), .03), LEATHER); add(m, box3(vec3(abs(q.x) - .62, q.y - .56, q.z - .4), vec3(.1, .075, .03), .02), METAL);
      vec3 h = q - vec3(0., 1.47, 0.); add(m, max(box3(h, vec3(.34, .24, .055), .08), -box3(h, vec3(.24, .15, .3), .06)), LEATHER); add(m, box3(vec3(abs(h.x) - .29, h.y + .1, h.z), vec3(.07, .05, .08), .02), METAL); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != LEATHER) return 0.; vec3 q = bag(p); return q.z > .2 && q.y < .6 ? seam(q.y - .2) : 0.; }
    float paint(vec3 p, vec3 n, float id){ if (id != A && id != B || n.z < .4) return id; return abs(p.y - 1.2) < .025 || abs(p.y - 1.3) < .025 || abs(p.y - .3) < .025 ? METAL : id; }`,
};
