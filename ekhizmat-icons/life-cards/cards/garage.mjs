/* Owning a car: a wheel off for the season, the spare ones, the toolbox */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, .86, .1], span: 4.2, lift: .37,
  inks: { TYRE: ink.slate, RIM: ink.plaster, BOX: ink.coral, STEEL: ink.steel },
  place: room({ on: 'band', y: .9 }),
  glsl: `
    float tread(float a){ return .016 * smoothstep(-.1, .4, cos(a * 26.)); }
    /* a wheel round the z axis: x distance, y ink */
    vec2 wheel(vec3 p){ float r = length(p.xy), a = atan(p.y, p.x); vec2 m = vec2(slab(abs(r - .72) - .27, p.z, .28, .12) - tread(a) * smoothstep(.85, .97, r), TYRE);
      float s = abs(fract(a / 6.28318 * 5. + .25) - .5) * 1.2566 * r; float rim = min(abs(r - .43) - .06, max(s - .085 - .06 * (1. - r * 2.), r - .44)); rim = min(rim, r - .15); add(m, slab(rim, p.z - .08, .14, .03), RIM); add(m, slab(r - .4, p.z, .08, .02), TYRE); return m; }
    vec3 lean(vec3 p){ vec3 q = at(p, vec3(-.62, 0., .72), -10.); q.yz *= rot(-14.); return q - vec3(0., .98, 0.); }
    vec3 tool(vec3 p){ return at(p, vec3(1.12, 0., .62), -14.); }
    vec2 map(vec3 p){ vec2 m = wheel(lean(p)); for (int i = 0; i < 2; i++){ vec2 w = wheel((p - vec3(-.12 + .05 * float(i), .29 + .57 * float(i), -.52)).xzy); if (w.x < m.x) m = w; }
      vec3 q = tool(p); add(m, box3(q - vec3(0., .36, 0.), vec3(.62, .34, .34), .06), BOX); add(m, box3(q - vec3(0., .75, 0.), vec3(.66, .06, .38), .04), BOX);
      add(m, min(cap(vec3(abs(q.x), q.yz), vec3(.36, .8, 0.), vec3(.32, 1.14, 0.), .035), cap(q, vec3(-.32, 1.16, 0.), vec3(.32, 1.16, 0.), .055)), STEEL); add(m, box3(vec3(abs(q.x) - .34, q.y - .66, q.z - .37), vec3(.07, .11, .03), .02), STEEL); return m; }`,
};
