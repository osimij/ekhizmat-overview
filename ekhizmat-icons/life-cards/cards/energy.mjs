/* Energy, oil and gas: one fuel pump, and a can being filled */
import { ink, road, cloud, hill } from '../kit.mjs';
export default {
  ground: 'mint', aim: [.05, 1.32, 0], span: 4.31, lift: 0.43, glow: 'SCREEN',
  inks: { BODY: ink.coral, PANEL: ink.plaster, SCREEN: ink.butter, HOSE: ink.slate, KERB: ink.stone, CAN: ink.ocean },
  place: road({ near: 1.7, far: 1.5, back: [cloud(-.27, .96, .85), hill(.3, .5, .55)] }),
  glsl: `
    vec3 pump(vec3 p){ return at(p, vec3(-.18, .14, -.1), -14.); }
    float bend(vec3 q, vec3 a, vec3 b, vec3 c, float r){ float d = 1e3; vec3 o = a; for (int i = 1; i <= 10; i++){ float t = float(i) / 10.; vec3 e = mix(mix(a, b, t), mix(b, c, t), t); d = min(d, cap(q, o, e, r)); o = e; } return d; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); add(m, box3(p - vec3(0., .07, 0.), vec3(1.65, .07, .9), .05), KERB); vec3 q = pump(p); add(m, box3(q - vec3(0., 1.2, 0.), vec3(.72, 1.2, .46), .1), BODY); add(m, box3(q - vec3(0., 1.1, .46), vec3(.56, .95, .04), .04), PANEL); add(m, box3(q - vec3(0., 1.72, .5), vec3(.42, .24, .03), .03), SCREEN);
      add(m, box3(q - vec3(0., .1, 0.), vec3(.78, .1, .52), .04), HOSE); add(m, box3(q - vec3(0., 2.5, 0.), vec3(.6, .16, .4), .06), PANEL);
      /* the nozzle on its hook at the side, the hose falling back to the foot */
      add(m, box3(q - vec3(.76, 1.5, .05), vec3(.07, .26, .16), .04), HOSE); vec3 h = q - vec3(.92, 1.52, .08); add(m, box3(h, vec3(.075, .21, .11), .05), CAN); add(m, cap(h, vec3(0., .16, .05), vec3(0., .4, .26), .045), KERB); add(m, max(length(vec2(length(h.yz - vec2(-.05, .13)) - .13, h.x)) - .03, -h.z + .1), HOSE);
      add(m, bend(q, vec3(.92, 1.34, .06), vec3(1.45, -.35, .28), vec3(.7, .5, .1), .05), HOSE);
      vec3 c = at(p, vec3(1.2, .14, .5), -12.); add(m, box3(c - vec3(0., .34, 0.), vec3(.3, .34, .17), .07), CAN); add(m, max(box3(c - vec3(-.04, .74, 0.), vec3(.16, .1, .06), .05), -box3(c - vec3(-.04, .71, 0.), vec3(.1, .05, .2), .03)), CAN); add(m, cyl(c - vec3(.2, .73, 0.), .07, .07, .02), HOSE); return m; }
    float paint(vec3 p, vec3 n, float id){ vec3 q = pump(p); if (id == PANEL && q.y < 1.3 && q.z > .4){ vec2 d = q.xy - vec2(0., .82); float r = length(d - vec2(0., -.06)) - .19; vec2 e = vec2(abs(d.x), d.y); float tip = max(dot(e - vec2(0., .34), normalize(vec2(1., .5))), -d.y + .0); if (min(r, tip) < 0.) return CAN; } if (id == SCREEN && q.z > .52) return box2(q.xy - vec2(-.1, 1.79), vec2(.22, .04), .02) < 0. || box2(q.xy - vec2(-.16, 1.64), vec2(.16, .03), .02) < 0. ? HOSE : id; return id; }`,
};
