/* Pets and livestock: a sheep in the meadow, tagged and healthy */
import { ink, outside, hill, cloud } from '../kit.mjs';
export default {
  ground: 'mint', aim: [.05, 1.08, 0], span: 4.1, lift: .39,
  inks: { WOOL: ink.plaster, FACE: ink.slate, TAG: ink.gold, FENCE: ink.wood, GRASS: ink.leaf },
  place: outside({ back: [cloud(-.27, .92, .85), hill(-.3, .56, .5), hill(.4, .5, .5, 'LOW')] }),
  glsl: `
    /* wool: tufts set round an egg */
    float wool(vec3 p, vec3 c, vec3 r, float k){ vec3 q = p - c; float d = ell(q, r); if (d > .5) return d - .15; for (int i = 0; i < 34; i++){ float y = 1. - 2. * (float(i) + .5) / 34., a = 2.4 * float(i), s = sqrt(1. - y * y); d = min(d, length(q - vec3(s * cos(a), y, s * sin(a)) * r) - k); } return d; }
    vec3 head(vec3 p){ vec3 q = at(p, vec3(1.12, 1.52, .22), 28.); q.xy *= rot(18.); return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); add(m, wool(p, vec3(-.12, 1.08, 0.), vec3(.88, .54, .52), .27), WOOL);
      for (int i = 0; i < 4; i++){ vec3 l = p - vec3(i < 2 ? -.68 : .48, 0., mod(float(i), 2.) < .5 ? -.3 : .32); add(m, cap(l, vec3(0., .07, 0.), vec3(0., .62, 0.), .1), FACE); }
      vec3 h = head(p); float f = ell(h - vec3(.12, -.06, 0.), vec3(.38, .25, .23)); add(m, f, FACE); vec3 e = vec3(h.x + .1, h.y - .08, abs(h.z) - .3); e.yz *= rot(24.); add(m, ell(e, vec3(.1, .055, .2)), FACE); add(m, wool(h, vec3(-.14, .16, 0.), vec3(.17, .12, .19), .12), WOOL);
      add(m, box3(h - vec3(-.02, -.08, .42), vec3(.02, .1, .07), .02), TAG); add(m, wool(p, vec3(-1.12, 1.12, 0.), vec3(.09, .1, .08), .1), WOOL);
      for (int i = 0; i < 4; i++) add(m, box3(p - vec3(-1.86 + 1.18 * float(i), .58, -1.12), vec3(.075, .58, .06), .035), FENCE); add(m, box3(vec3(p.x, abs(p.y - .62) - .22, p.z + 1.04), vec3(2.1, .065, .035), .03), FENCE);
      for (int i = 0; i < 3; i++){ vec3 g = p - (i == 0 ? vec3(-1.35, 0., .75) : i == 1 ? vec3(1.62, 0., .5) : vec3(.2, 0., 1.1)); for (int j = 0; j < 3; j++){ vec3 b = g; b.xy *= rot(24. * float(j - 1)); add(m, ell(b - vec3(0., .12, 0.), vec3(.05, .19, .045)) * .8, GRASS); } } return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != FACE) return id; vec3 h = head(p); return length(vec2(h.x - .22, h.y - .03)) < .035 && abs(h.z) > .1 ? WOOL : id; }`,
};
