/* Certification and instrument testing: a dial scale and the weights it is checked against */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, 1.15, .1], span: 4.26, lift: 0.387,
  inks: { BODY: ink.teal, DIAL: ink.white, MARK: ink.slate, NEEDLE: ink.coral, PAN: ink.steel, BRASS: ink.gold },
  place: room({ on: 'window', x: -.15, y: 2.2, r: .85 }),
  glsl: `
    vec3 face(vec3 p){ return at(p, vec3(-.36, 1.16, -.1), -14.); }
    float weight(vec3 q, float k){ q /= k; float d = cyl(q - vec3(0., .3, 0.), .3, .3, .04); d = smin(d, cyl(q - vec3(0., .66, 0.), .09, .1, .02), .06); return min(d, ell(q - vec3(0., .8, 0.), vec3(.17, .11, .17))) * k; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = face(p); add(m, box3(q - vec3(0., -1.04, .1), vec3(.86, .12, .62), .08), BODY); add(m, box3(q - vec3(0., -.8, 0.), vec3(.42 + .14 * smoothstep(-.6, -1., q.y), .3, .22), .1) * .9, BODY); add(m, slab(length(q.xy) - .76, q.z, .24, .1), BODY); add(m, slab(length(q.xy) - .63, q.z - .23, .03, .01), DIAL); add(m, slab(abs(length(q.xy) - .66) - .04, q.z - .24, .04, .02), PAN);
      add(m, cyl(q - vec3(0., .86, 0.), .13, .16, .03), PAN); vec3 b = q - vec3(0., 1.18, .02); add(m, max(cone(b, .74, .95, .1, .03), -cone(b - vec3(0., .06, 0.), .72, .93, .1, .02)), PAN); add(m, weight(q - vec3(.12, 1.12, .1), .78), BRASS);
      add(m, weight(p - vec3(1.12, 0., .52), 1.), BRASS); add(m, weight(p - vec3(1.66, 0., .3), .72), BRASS); add(m, weight(p - vec3(.72, 0., .92), .56), BRASS); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != DIAL) return id; vec3 q = face(p); vec2 u = q.xy; float r = length(u); if (r < .07) return MARK; float a = atan(u.x, u.y); vec2 k = u; k *= rot(38.); if (abs(k.x) < .024 * (1.2 - k.y) && k.y > 0. && k.y < .5) return NEEDLE; float s = 6.28318 / 12.; float t = (abs(fract(a / s + .5) - .5)) * s * r; return r > .47 && r < .57 && t < .017 ? MARK : id; }`,
};
