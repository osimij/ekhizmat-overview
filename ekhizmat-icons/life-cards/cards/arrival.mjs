/* Coming to Tajikistan: the passport open at the visa, the border stamp put down beside it */
import { ink, outside, peak } from '../kit.mjs';
export default {
  ground: 'pink', aim: [.1, .95, .1], span: 4.2, lift: .38,
  inks: { COVER: ink.teal, PAGE: ink.plaster, TINT: ink.aqua, STAMP: ink.coral, WOOD: ink.wood, DARK: ink.slate },
  place: outside({ back: [peak(.12, .82, .8, .72), peak(-.34, .7, .7, .66)] }),
  glsl: `
    /* the book stands open towards us; side -1 is the left page, 1 the right */
    vec3 leaf(vec3 p, float side){ vec3 q = p - vec3(-.3, 0., -.5); q.yz *= rot(-5.); q.xz *= rot(side > 0. ? 6. : -44.); return q - vec3(side * .74, 1.06, 0.); }
    vec3 tool(vec3 p){ return p - vec3(1.5, 0., .55); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); for (int i = 0; i < 2; i++){ vec3 q = leaf(p, float(i) * 2. - 1.); add(m, box3(q - vec3(0., 0., -.05), vec3(.77, 1.06, .04), .035), COVER); add(m, box3(q - vec3(0., 0., .03), vec3(.71, 1.0, .055), .03), PAGE); }
      vec3 q = tool(p); add(m, cyl(q - vec3(0., .1, 0.), .4, .1, .03), DARK); add(m, cyl(q - vec3(0., .27, 0.), .33, .1, .06), WOOD); float h = cone(q - vec3(0., .58, 0.), .12, .1, .26, .03); h = smin(h, ell(q - vec3(0., .98, 0.), vec3(.22, .24, .22)), .12); add(m, h, WOOD); return m; }
    float ringed(vec2 q, float R){ float r = length(q); return min(abs(r - R) - .035, min(abs(r - R * .7) - .016, box2(q, vec2(R * .46, .05), .02))); }
    float paint(vec3 p, vec3 n, float id){ if (id != PAGE) return id; vec3 a = leaf(p, -1.), b = leaf(p, 1.); vec3 q = b.x > -.72 && abs(b.z - .03) < .07 ? b : a; bool right = b.x > -.72 && abs(b.z - .03) < .07; if (q.z < .06) return id;
      if (right){ vec2 s = q.xy - vec2(.06, .3); s *= rot(16.); if (ringed(s, .42) < 0.) return STAMP; vec2 t = q.xy - vec2(-.1, -.52); t *= rot(-5.); float e = box2(t, vec2(.42, .24), .05); if (abs(e) < .024 || box2(t - vec2(0., .06), vec2(.26, .025), .02) < 0. || box2(t + vec2(.06, .06), vec2(.2, .025), .02) < 0.) return COVER; return id; }
      if (box2(q.xy - vec2(-.22, .42), vec2(.3, .38), .04) < 0.){ vec2 f = q.xy - vec2(-.22, .42); return min(length(f - vec2(0., .09)) - .13, max(length(f - vec2(0., -.36)) - .24, -f.y - .38)) < 0. ? COVER : TINT; }
      for (int i = 0; i < 4; i++) if (box2(q.xy - vec2(-.04 - .1 * mod(float(i), 2.), -.2 - .18 * float(i)), vec2(.48 - .1 * mod(float(i), 2.), .03), .03) < 0.) return TINT; return id; }`,
};
