/* Work and professional development: a desk ready for the day, the lamp on */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.1, 0], span: 4.1, lift: .4, glow: 'BULB',
  inks: { WOOD: ink.wood, SHELL: ink.plaster, SCREEN: ink.ocean, LAMP: ink.coral, BULB: ink.light, LINE: ink.sky },
  place: room({ on: 'band', y: .78 }),
  glsl: `
    vec3 lap(vec3 p){ return at(p, vec3(-.1, 1.28, .02), -8.); }
    vec3 lid(vec3 p){ vec3 q = lap(p) - vec3(0., .05, -.32); q.yz *= rot(-14.); return q - vec3(0., .43, 0.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); add(m, box3(p - vec3(0., 1.2, 0.), vec3(1.55, .07, .78), .04), WOOD); add(m, box3(vec3(abs(p.x) - 1.36, p.y - .57, abs(p.z) - .62), vec3(.07, .57, .07), .03), WOOD);
      add(m, box3(p - vec3(.93, .87, -.02), vec3(.46, .27, .66), .03), WOOD); add(m, box3(p - vec3(.93, .87, .66), vec3(.4, .2, .03), .02), SHELL); add(m, box3(p - vec3(.93, .93, .7), vec3(.11, .025, .03), .02), LAMP);
      vec3 q = lap(p); add(m, box3(q - vec3(0., .025, .1), vec3(.62, .028, .42), .02), SHELL); add(m, box3(lid(p), vec3(.62, .43, .03), .025), SHELL);
      vec3 l = p - vec3(1.12, 1.27, -.3); add(m, cyl(l - vec3(0., .04, 0.), .24, .04, .03), LAMP); add(m, min(cap(l, vec3(0., .05, 0.), vec3(.18, .72, 0.), .035), cap(l, vec3(.18, .72, 0.), vec3(-.22, 1.2, .08), .035)), LAMP);
      vec3 h = l - vec3(-.36, 1.1, .12); h.xy *= rot(-34.); add(m, max(cone(h, .34, .12, .2, .03), -cone(h - vec3(0., -.06, 0.), .3, .08, .2, .02)), LAMP); add(m, length(h - vec3(0., -.12, 0.)) - .14, BULB);
      vec3 c = p - vec3(-1.12, 1.27, .32); add(m, max(cyl(c - vec3(0., .16, 0.), .15, .16, .03), -cyl(c - vec3(0., .22, 0.), .115, .16, .02)), LAMP); add(m, max(length(vec2(length(vec2(c.x + .15, c.y - .16)) - .09, c.z)) - .025, c.x + .12), LAMP); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != SHELL) return id; vec3 s = lid(p); if (s.z > .02 && box2(s.xy, vec2(.56, .37), .02) < 0.){ if (box2(s.xy - vec2(-.22, .16), vec2(.2, .035), .03) < 0. || box2(s.xy - vec2(-.12, .02), vec2(.3, .025), .02) < 0. || box2(s.xy - vec2(-.16, -.1), vec2(.26, .025), .02) < 0.) return LINE; return SCREEN; }
      vec3 q = lap(p); return q.y > .04 && q.y < .06 && box2(q.xz - vec2(0., -.02), vec2(.5, .16), .03) < 0. ? LINE : id; }`,
};
