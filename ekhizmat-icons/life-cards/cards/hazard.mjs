/* Hazardous production: the marked drums, stood apart behind a cone */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.02, .05], span: 4.2, lift: .41,
  inks: { DRUM: ink.blue, OTHER: ink.butter, LABEL: ink.plaster, MARK: ink.dark, CONE: ink.coral, WOOD: ink.wood },
  place: room({ on: 'band', y: .95 }),
  glsl: `
    float drum(vec3 q){ float r = length(q.xz); float rib = .035 * (smoothstep(.05, 0., abs(q.y - .52)) + smoothstep(.05, 0., abs(q.y - 1.0)) + smoothstep(.05, 0., abs(q.y - 1.48)) + smoothstep(.05, 0., abs(q.y - .04))); float d = slab(r - .52 - rib, q.y - .76, .76, .03) * .8; return max(d, -slab(r - .47, q.y - 1.56, .08, .02)); }
    vec3 a_(vec3 p){ return p - vec3(-.62, .16, .18); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 w = p - vec3(-.05, 0., -.1); add(m, box3(w - vec3(0., .13, 0.), vec3(1.38, .035, .98), .015), WOOD); add(m, box3(vec3(w.x, w.y - .05, abs(abs(w.z) - .45) - .45), vec3(1.38, .05, .08), .015), WOOD);
      add(m, drum(a_(p)), DRUM); add(m, drum(p - vec3(.55, .16, .05)), OTHER); add(m, drum(p - vec3(-.02, .16, -.72)), DRUM); add(m, cyl(a_(p) - vec3(.22, 1.5, .1), .09, .04, .02), LABEL); add(m, cyl(p - vec3(.75, 1.66, .15), .09, .04, .02), LABEL);
      vec3 c = p - vec3(1.42, 0., .92); c /= .92; add(m, min(cone(c - vec3(0., .5, 0.), .3, .07, .46, .03), box3(c - vec3(0., .05, 0.), vec3(.4, .05, .4), .04)) * .92, CONE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id == CONE){ return p.y > .36 && p.y < .6 ? LABEL : id; } if (id != DRUM && id != OTHER) return id; vec3 q = id == DRUM ? a_(p) : p - vec3(.55, .16, .05); if (length(q.xz) > .6 || q.y > 1.45) return id; float s = (atan(q.x, q.z) - .5) * .53; vec2 u = vec2(s, q.y - .77); float d = abs(u.x) + abs(u.y); if (d > .36) return id; if (d > .325) return MARK;
      return id == DRUM ? (min(max(abs(u.x) - .032 - .02 * step(0., u.y), abs(u.y - .06) - .11), length(u + vec2(0., .13)) - .038) < 0. ? MARK : LABEL) : (min(length(u + vec2(0., .06)) - .095, max(dot(vec2(abs(u.x), u.y) - vec2(0., .2), normalize(vec2(1., .42))), -u.y - .02)) < 0. ? CONE : LABEL); }`,
};
