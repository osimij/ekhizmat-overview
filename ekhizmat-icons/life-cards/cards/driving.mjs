/* Getting a driving licence: the training ground, its traffic light and cones */
import { ink, road, poplar } from '../kit.mjs';
export default {
  ground: 'green', aim: [0, 1.28, 0], span: 4.74, lift: 0.415,
  inks: { CASE: ink.slate, RED: ink.coral, AMBER: ink.butter, GO: ink.green, CONE: ink.apricot, WHITE: ink.white },
  place: road({ near: 1.7, far: 1.3, back: [poplar(-.4, .42, .4, .058), poplar(-.29, .42, .3, .05), poplar(.36, .32, .36, .055)] }),
  glsl: `
    vec3 head(vec3 p){ return at(p, vec3(-.2, 1.98, -.3), -14.); }
    float traffic(vec3 p, float k){ p /= k; float d = min(cone(p - vec3(0., .56, 0.), .33, .07, .52, .03), box3(p - vec3(0., .05, 0.), vec3(.46, .05, .46), .045)); return d * k; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = head(p); add(m, box3(q, vec3(.42, 1.06, .3), .16), CASE);
      add(m, cyl(p - vec3(-.2, .5, -.3), .085, .5, .02), CASE); add(m, cone(p - vec3(-.2, .09, -.3), .52, .4, .09, .04), CASE);
      for (int i = 0; i < 3; i++){ vec3 l = q - vec3(0., .64 - .64 * float(i), .3); add(m, ell(l, vec3(.24, .24, .09)), RED + float(i)); float v = abs(length(l.xy) - .29) - .022; add(m, max(slab(v, l.z - .1, .15, .015), -l.y - .02), CASE); }
      add(m, traffic(p - vec3(1.16, 0., .1), 1.), CONE); add(m, traffic(p - vec3(-1.2, 0., .72), .86), CONE); add(m, traffic(p - vec3(.52, 0., 1.05), .86), CONE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != CONE) return id; float y = p.x > .9 ? p.y : p.y / .86; return y > .42 && y < .7 ? WHITE : id; }`,
};
