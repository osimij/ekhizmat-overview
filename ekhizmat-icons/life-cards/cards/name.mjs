/* Changing a name: a folded name card with the new name just written, the pencil beside it */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'green', aim: [.05, .84, .2], span: 4.1, lift: .39,
  inks: { CARD: ink.plaster, OLD: ink.aqua, NEW: ink.ocean, PENCIL: ink.apricot, WOOD: ink.wood, RUBBER: ink.rose },
  place: room({ on: 'disc', x: -.1, y: 1.75, r: 1.25 }),
  glsl: `
    const float LEAN = -24.;
    vec3 face(vec3 p){ vec3 q = at(p, vec3(0., 0., -.25), -8.); q.z -= .72; q.yz *= rot(LEAN); return q; }   /* the front leaf: y up the leaf, z out of it */
    vec3 pencil(vec3 p){ vec3 q = at(p, vec3(.12, .13, 1.12), 12.); return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = face(p); add(m, box3(q - vec3(0., .82, 0.), vec3(1.42, .82, .035), .03), CARD);
      vec3 b = at(p, vec3(0., 0., -.25), -8.); b.z += .72; b.yz *= rot(-LEAN); add(m, box3(b - vec3(0., .82, 0.), vec3(1.42, .82, .035), .03), CARD);
      q = pencil(p); float r = length(q.yz), hex = max(abs(q.z), max(abs(q.z * .5 + q.y * .866), abs(q.z * .5 - q.y * .866)));
      add(m, slab(hex - .125, q.x - .12, .95, .015), PENCIL); add(m, max(max((r - .125 * (1. - (-q.x - .82) / .42)) * .92, -q.x - 1.2), q.x + .8), WOOD);
      add(m, slab(r - .128, q.x - 1.16, .1, .02), OLD); add(m, slab(r - .12, q.x - 1.34, .13, .06), RUBBER); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id == WOOD) return pencil(p).x < -1.08 ? NEW : WOOD; if (id != CARD) return id; vec3 q = face(p); if (q.z < .02) return id;
      if (box2(q.xy - vec2(-.42, 1.2), vec2(.68, .055), .05) < 0. && n2(q.xy * vec2(9., 5.)) > .28 + .3 * smoothstep(-.5, .3, q.x)) return OLD;
      float x = q.x + .1, y = q.y - .62, a = .2 * (1. - .35 * smoothstep(-1., .9, x)), w = 10.5, s = a * sin(x * w), c = a * w * cos(x * w);
      if (abs(x) < .95 && abs(y - s + .04 * x) / sqrt(1. + c * c) < .036) return NEW; if (box2(q.xy - vec2(-.05, .27), vec2(1.02, .014), .01) < 0.) return OLD; return id; }`,
};
