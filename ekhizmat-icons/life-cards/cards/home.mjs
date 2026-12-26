/* Buying a home: the front door ajar, the hall light on, the key on the step */
import { ink, own } from '../kit.mjs';
export default {
  ground: 'cream', aim: [.02, 1.22, .3], span: 4.13, lift: .434, glow: 'HALL',
  inks: { FRAME: ink.white, DOOR: ink.teal, HALL: ink.light, KEY: ink.gold, STEP: ink.brick },
  /* the house wall, from the street */
  place: own(`
    vec2 place(vec3 p){ float w = max(max(p.z - .02, -.6 - p.z), -arch(p.xy - vec2(0., .1), .9, 1.6)); vec2 m = vec2(w * .9, 7.); if (p.y < m.x) m = vec2(p.y, 6.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ return vec2(id == 6. ? FLOOR : WALL, 0.); }
    `, []),
  glsl: `
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = p - vec3(0., .16, 0.); float o = arch(q.xy, 1., 1.55), i = arch(q.xy + vec2(0., .2), .74, 1.75);
      add(m, slab(smax(o, -i, .03), q.z, .2, .05), 0.); add(m, slab(max(i, -q.y) - .02, q.z + .16, .03, .01), 2.);
      add(m, box3(p - vec3(0., .08, .56), vec3(1.26, .08, .92), .05), 4.);
      vec3 d = q - vec3(-.73, .02, .12); d.xz *= rot(27.); d.x -= .72; add(m, slab(arch(d.xy, .71, 1.53), d.z, .055, .035), 1.);
      add(m, length(vec3(d.xy - vec2(.5, .95), abs(d.z) - .12)) - .075, 3.);
      vec3 k = p - vec3(.3, .215, 1.12); k.xz *= rot(-8.); float r = length(k.xz + vec2(.46, 0.));
      float key = slab(abs(r - .215) - .085, k.y, .055, .045); key = min(key, box3(k - vec3(.2, 0., 0.), vec3(.42, .055, .075), .045)); key = min(key, box3(k - vec3(.5, 0., .13), vec3(.085, .055, .15), .045)); add(m, key, 3.); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == 1.){ vec3 d = p - vec3(-.73, .18, .12); d.xz *= rot(27.); float x = d.x / .355, e = abs(fract(x) - .5); if (d.x < .03 || d.x > 1.41) return 0.;
        return -.045 * smoothstep(.43, .5, e) + 0.008 * sin((d.x + .05 * sin(d.y * 2.3 + floor(x) * 2.)) * 74. + 3. * noise(vec3(d.x * 4., d.y * 1.6, floor(x) * 5.))); }
      return id == 0. ? .012 * noise(p * 9.) : 0.; }
    /* the hall is lit, and its light falls out through the gap */
    float lamp(vec3 p, vec3 n){
      if (p.z < -.09 && p.z > -.2 && n.z > .7 && arch(p.xy - vec2(0., .16), .76, 1.55) < 0.) return .82;
      if (n.y < .6 || p.z < -.14 || p.y > .4) return 0.; if (p.z < .12) return .75 * smoothstep(.74, .7, abs(p.x));
      float z = p.z - .1, l = z < .64 ? -.73 + z * 1.96 : .52 + (z - .64) * .1, r = .72 + z * .55; float a = smoothstep(0., .05, p.x - l) * smoothstep(-.02, .06 + z * .1, r - p.x) * smoothstep(2.4, .3, z);
      return a * .85; }`,
};
