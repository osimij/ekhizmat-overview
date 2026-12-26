/* Electronic signature and information security: signed on the phone, kept behind a shield */
import { ink, room, outline } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, 1.12, .1], span: 4., lift: .39, glow: 'SCREEN',
  inks: { PHONE: ink.slate, SCREEN: ink.plaster, INKED: ink.ocean, LINE: ink.sky, SHIELD: ink.teal, MARK: ink.white },
  place: room({ on: 'disc', x: -.15, y: 1.8, r: 1.2 }),
  glsl: outline('crest', [[0, .78], [.3, .66], [.62, .6], [.62, .6], [.6, .1], [.38, -.38], [0, -.72], [0, -.72], [-.38, -.38], [-.6, .1], [-.62, .6], [-.62, .6], [-.3, .66]]) + `
    vec3 phone(vec3 p){ vec3 q = at(p, vec3(-.34, 0., -.15), -14.); q.yz *= rot(-9.); return q - vec3(0., 1.24, 0.); }
    vec3 badge(vec3 p){ vec3 q = at(p, vec3(.86, 0., .72), -16.); q.yz *= rot(-6.); return q - vec3(0., .75, 0.); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = phone(p); add(m, slab(box2(q.xy, vec2(.72, 1.24), .16), q.z, .075, .035), PHONE); add(m, slab(box2(q.xy, vec2(.63, 1.14), .1), q.z - .06, .025, .008), SCREEN); add(m, box3(q - vec3(.73, .4, 0.), vec3(.02, .16, .03), .01), PHONE);
      vec3 s = badge(p); add(m, slab(crest(s.xy), s.z, .1, .05), SHIELD); vec2 k = s.xy; float c = min(cap(vec3(k, s.z - .1), vec3(-.24, .06, 0.), vec3(-.06, -.14, 0.), .055), cap(vec3(k, s.z - .1), vec3(-.06, -.14, 0.), vec3(.28, .26, 0.), .055)); add(m, c, MARK); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != SCREEN) return id; vec3 q = phone(p); if (box2(q.xy - vec2(0., 1.0), vec2(.16, .035), .03) < 0.) return PHONE;
      for (int i = 0; i < 3; i++) if (box2(q.xy - vec2(i == 2 ? -.18 : -.04, .7 - .17 * float(i)), vec2(i == 2 ? .28 : .42, .032), .03) < 0.) return LINE; float x = q.x, y = q.y + .16, w = 12.5, a = .15 * (1. - .5 * smoothstep(-.4, .5, x)), s = a * sin(x * w), c = a * w * cos(x * w); if (abs(x) < .46 && abs(y - s) / sqrt(1. + c * c) < .026) return INKED; if (abs(q.y + .42) < .012 && abs(q.x) < .5) return LINE; return box2(q.xy - vec2(0., -.76), vec2(.46, .13), .1) < 0. ? INKED : id; }`,
};
