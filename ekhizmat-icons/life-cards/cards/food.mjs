/* Cafe, shop, food production: the tandoor hot, the first round loaves out */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, .86, .15], span: 4.1, lift: .39, glow: 'FIRE',
  inks: { OVEN: ink.clay, FIRE: ink.light, BREAD: ink.apricot, CLOTH: ink.teal, BRICK: ink.brick },
  place: room({ on: 'band', y: 1.05 }),
  glsl: `
    float loaf(vec3 q){ float r = length(q.xz); return slab(r - .5, q.y - .1 * smoothstep(.3, .42, r) + .04, .085, .08) * .85; }
    vec3 l1(vec3 p){ return p - vec3(1.28, .13, .72); } vec3 l3(vec3 p){ vec3 q = at(p, vec3(.72, .62, .62), -34.); q.yz *= rot(66.); return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = p - vec3(-.52, 0., -.2); float r = length(q.xz); add(m, cyl(q - vec3(0., .12, 0.), 1.12, .12, .05), BRICK);
      float pr = .5 + .56 * sqrt(clamp(1. - pow(clamp((q.y - .2) / 1.3, 0., 1.), 2.4), 0., 1.)); float d = slab((r - pr) * .6, q.y - .78, .66, .12); d = smin(d, tor(q - vec3(0., 1.42, 0.), .54, .1), .1); d = max(d, -slab(r - .47 - .3 * smoothstep(1.3, .6, q.y), q.y - 1.3, .8, .05) * .9); add(m, d, OVEN); add(m, cyl(q - vec3(0., .92, 0.), .74, .06, .02), FIRE);
      vec3 b = at(p, vec3(1.1, 0., .66), -14.); add(m, box3(b - vec3(0., .035, 0.), vec3(.78, .035, .62), .02), CLOTH);
      add(m, loaf(l1(p)), BREAD); add(m, loaf(l3(p)), BREAD); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == BRICK){ vec3 q = p - vec3(-.52, 0., -.2); return seam(bricks(vec2(atan(q.z, q.x) * 1.12, q.y + .001), vec2(.34, .12))); } return 0.; }
    float paint(vec3 p, vec3 n, float id){ if (id == OVEN){ vec3 q = p - vec3(-.52, 0., -.2); return length(q.xz) < .5 && p.y < 1.36 ? FIRE : id; } if (id != BREAD) return id; vec3 q = l3(p); if (q.y < -.04 || length(q) > .56) q = l1(p); if (q.y < -.04) return id; float r = length(q.xz), a = atan(q.z, q.x); if (r < .055) return OVEN; vec2 c = r * vec2(cos(a), sin(a)); float s = 6.28318 / 8.; a = mod(a, s) - s * .5; if (length(vec2(r * cos(a) - .2, r * sin(a))) < .032) return OVEN; return abs(r - .345) < .014 ? OVEN : id; }
    `,
};
