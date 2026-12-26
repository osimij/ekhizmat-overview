/* Passport, residence, citizenship: the passport standing half open, the identity card in front of it */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'cream', aim: [0, 1, .1], span: 3.8, lift: .38,
  inks: { COVER: ink.ocean, PAGES: ink.plaster, GOLD: ink.gold, CARD: ink.sky, FACE: ink.blue },
  place: room({ on: 'band', y: .62 }),
  glsl: `
    vec3 front(vec3 p){ return at(p, vec3(-1.02, 0., -.2), -14.); }
    vec3 card(vec3 p){ vec3 q = at(p, vec3(.3, 0., .74), -6.); q.yz *= rot(-9.); q.y -= .56; return q; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = front(p); add(m, box3(q - vec3(.74, 1.08, 0.), vec3(.76, 1.08, .045), .04), COVER);
      vec3 k = p - vec3(-1.02, 0., -.2); k.xz *= rot(-52.); add(m, box3(k - vec3(.74, 1.08, 0.), vec3(.76, 1.08, .045), .04), COVER);
      for (int i = 0; i < 3; i++){ vec3 g = p - vec3(-1.02, 0., -.2); g.xz *= rot(-24. - 9. * float(i)); add(m, box3(g - vec3(.71, 1.07, 0.), vec3(.7, 1.0, .02), .015), PAGES); }
      add(m, box3(card(p), vec3(.86, .55, .035), .03), CARD); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id == COVER){ vec3 q = front(p) - vec3(.76, 1.08, 0.); if (q.z < .03) return id; float r = length(q.xy - vec2(0., .12)); if (r < .3 && r > .235 || r < .13) return GOLD;
        if (box2(q.xy - vec2(0., .68), vec2(.4, .035), .03) < 0. || box2(q.xy - vec2(0., -.62), vec2(.26, .03), .03) < 0.) return GOLD; return id; }
      if (id == CARD){ vec3 q = card(p); if (q.z < .02) return id; if (q.y > .33) return FACE; vec2 f = q.xy - vec2(-.5, -.1); if (box2(f, vec2(.24, .33), .04) < 0.) return min(length(f - vec2(0., .08)) - .1, max(length(f - vec2(0., -.3)) - .19, -f.y - .33)) < 0. ? FACE : PAGES;
        if (box2(q.xy - vec2(.26, .12), vec2(.38, .035), .03) < 0. || box2(q.xy - vec2(.16, -.06), vec2(.28, .035), .03) < 0.) return FACE; if (box2(q.xy - vec2(.55, -.3), vec2(.13, .09), .03) < 0.) return GOLD; } return id; }`,
};
