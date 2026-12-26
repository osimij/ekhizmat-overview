/* Buying a car: a long two-tone fastback on the road over the pass */
import { ink, flat, road, peak, outline, line } from '../kit.mjs';
export default {
  ground: 'lavender', pitch: 15, aim: [.02, .62, 0], span: 4.606, lift: .33,
  inks: { BODY: [[.73, .098, 252], [.73, .098, 252], [.67, .1, 254]], TYRE: ink.dark, GLASS: ink.glass, BONNET: flat(.84, .075, 250), WHITE: flat(.98, .007, 282), TAIL: flat(.75, .11, 20) },
  place: road({ back: [peak(.16, .82, .82, .72), peak(-.32, .7, .7, .66)] }),
  glsl: outline('side', [[-1.8, .34], [-1.9, .56], [-1.86, .78], [-1.62, .9], [-1, .91], [0, .89], [.9, .88], [1.4, .84], [1.8, .75], [2, .62], [2.05, .46], [2.02, .3], [1.9, .21], [1.6, .2], [0, .2], [-1.6, .22]])
    + outline('roof', [[-1.74, .82], [-1.46, .99], [-1.02, 1.18], [-.5, 1.31], [-.05, 1.33], [.34, 1.23], [.74, 1.03], [1.12, .82], [1, .6], [-1.6, .6]])
    + outline('pane', [[-1.25, 1.01], [-1, 1.12], [-.5, 1.23], [-.06, 1.24], [.28, 1.16], [.56, 1.05], [.79, .935], [.79, .935], [.3, .938], [-.4, .945], [-1, .965]])
    + line('split', [[-1.95, .82], [-1.7, .8], [-1.2, .69], [-.8, .71], [.3, .66], [1.3, .56], [2.1, .53]]) + `
    const vec2 WX = vec2(-1.17, 1.17);
    /* how far the nose falls back towards its corners, and the way round it from the wheel (1.2) to the middle (2.9) */
    float bow(vec3 p){ float z = p.z * p.z; return (.14 * z + .6 * z * z) * smoothstep(1.1, 1.8, p.x); }
    float way(vec3 p){ return p.x + 1.1 * (.8 - abs(p.z)); }
    vec2 hub(vec3 p){ return vec2(p.x < 0. ? p.x - WX.x : p.x - WX.y, p.y - .375); }
    float wide(vec3 p){ return .66 - .42 * (p.y - .85) - .14 * smoothstep(-.5, -1.8, p.x); }
    vec2 hull(vec3 p){ float z = abs(p.z), t = abs(p.x) / 2.; t *= t; t *= t; float a = smax(side(p.xy + vec2(bow(p) - .1 * z * z * step(p.x, 0.), 0.)), z - .82 + .16 * t * t + .2 * (p.y - .5) * (p.y - .5), .15);
      float b = smax(roof(p.xy + vec2(.26 * z * z * smoothstep(-.2, .6, p.x), .06 * z * z)), z - wide(p), .12); return vec2(smin(a, b, .06) * (p.x > .9 ? .62 : 1.), a - b); }
    vec2 map(vec3 p){ float far = box3(p - vec3(.05, .67, 0.), vec3(2.05, .7, .86), .1); if (far > .25) return vec2(far, 0.);
      float d = hull(p).x, z = abs(p.z); float r = length(hub(p)); d = smax(d, -max(r - .425, .4 - z), .02);
      vec2 m = vec2(d, 0.); add(m, slab(r - .37, z - .62, .15, .04), 1.); return m; }
    float paint(vec3 p, vec3 n, float id){ float z = abs(p.z);
      if (id == 1.) return length(hub(p)) < .265 && z > .7 ? 4. : n.z > .95 ? 1. : 2.;
      if (length(hub(p)) < .445) return 2.; bool top = hull(p).y > 0.;
      if (top){ float e = pane(p.xy); if (abs(n.z) > .2 && e < .02) return e > 0. ? 4. : abs(p.x + .13 + .12 * (p.y - .9)) < .022 ? 1. : 2.;
        if (z < wide(p) - .1 && p.x > -1.4 && p.x < 1. - .2 * z * z) return 2.; }
      float w = way(p), lip = mix(.73, .645, smoothstep(1.2, 2.1, w));
      if (p.y < .3 + .06 * smoothstep(1.7, 2.3, w)) return 2.;
      if (p.x > 1.1 && abs(p.y - lip) < .036 * smoothstep(1.52, 2.2, w)) return 2.;
      if (box2(vec2(p.x + 1.8, p.y - .725), vec2(.2, .036), .034) < 0.) return 5.;
      if (p.x > .9 && p.y > lip && z < .55 + .05 * smoothstep(.95, 1.3, p.x)) return 3.;
      return p.y < split(p.x) ? 4. : 0.; }`,
};
