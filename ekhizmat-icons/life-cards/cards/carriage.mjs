/* Passenger and freight transport: the morning bus on its route */
import { ink, road, block, cloud } from '../kit.mjs';
export default {
  ground: 'green', aim: [.12, .98, 0], span: 4.95, lift: .385, glow: 'LAMP',
  inks: { BODY: ink.coral, ROOF: ink.plaster, PANE: ink.glass, TYRE: ink.dark, RIM: ink.steel, LAMP: ink.light },
  place: road({ near: 1.6, far: 1.4, back: [cloud(-.26, .98, .9), block(-.42, .14, .58), block(-.28, .13, .68), block(.42, .15, .48), block(.28, .12, .56)] }),
  glsl: `
    float wheel(vec3 p){ return slab(length(vec2(abs(p.x) - 1.12, p.y - .36)) - .34, abs(p.z) - .68, .13, .04); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); float d = box3(p - vec3(0., 1.16, 0.), vec3(2.0, .88, .8), .2); d = smax(d, -(length(vec2(abs(p.x) - 1.12, p.y - .36)) - .42), .02); add(m, d, BODY); add(m, wheel(p), TYRE); add(m, slab(length(vec2(abs(p.x) - 1.12, p.y - .36)) - .18, abs(p.z) - .76, .07, .03), RIM);
      add(m, box3(p - vec3(-.3, 2.08, 0.), vec3(.6, .08, .4), .05), ROOF); vec3 l = vec3(p.x - 1.98, p.y - .7, abs(p.z) - .55); add(m, ell(l, vec3(.06, .11, .13)), LAMP); add(m, box3(p - vec3(2.0, .42, 0.), vec3(.05, .09, .72), .04), RIM);
      add(m, min(cap(vec3(p.xy, abs(p.z)), vec3(1.92, 1.72, .74), vec3(2.12, 1.6, .94), .025), ell(vec3(p.x - 2.13, p.y - 1.44, abs(p.z) - .96), vec3(.05, .16, .08))), TYRE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != BODY) return id; if (p.y > 1.9) return ROOF; if (p.x > 1.8 && abs(p.z) < .74){ if (box2(vec2(p.z, p.y - 1.32), vec2(.66, .38), .1) < 0.) return PANE; if (box2(vec2(p.z, p.y - 1.8), vec2(.42, .06), .03) < 0.) return LAMP; }
      if (abs(p.z) > .7){ if (p.x > .98 && p.x < 1.62 && p.y > .36 && box2(vec2(p.x - 1.42, p.y - 1.16), vec2(.2, .68), .05) < 0.) return PANE; float u = mod(p.x + 1.9, .62) - .31; if (p.x < 1.1 && p.x > -1.88 && box2(vec2(u, p.y - 1.42), vec2(.26, .28), .06) < 0.) return PANE; if (abs(p.y - .92) < .05 && p.x < 1.16) return ROOF; } return id; }`,
};
