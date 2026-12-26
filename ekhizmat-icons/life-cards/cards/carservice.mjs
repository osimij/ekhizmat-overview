/* Car service, driving school, car sales: the car up on the lift */
import { ink, flat, room } from '../kit.mjs';
import car from './car.mjs';
export default {
  ground: 'pink', pitch: 15, aim: [.05, 1.12, 0], span: 4.99, lift: 0.382,
  inks: { ...car.inks, BODY: ink.teal, BONNET: flat(.88, .055, 190) },
  place: room({ back: 1.7, on: 'band', y: 1.0 }),
  glsl: car.glsl.replace('vec2 map(', 'vec2 body(').replace('float paint(', 'float coat(').replace(/float relief\(.*\n/, '\n') + `
    const vec3 UP = vec3(0., 1.02, 0.);
    vec2 map(vec3 p){ vec2 m = body(p - UP); for (int i = 0; i < 2; i++){ vec3 q = p - vec3(-.05, 0., i == 0 ? -1.22 : 1.22); add(m, box3(q - vec3(0., .05, 0.), vec3(.42, .05, .24), .02), GLASS); add(m, box3(q - vec3(0., i == 0 ? 1.5 : .62, 0.), vec3(.15, i == 0 ? 1.5 : .62, .1), .03), BONNET); }
      vec3 a = vec3(abs(p.x + .05), p.y - 1.12, abs(p.z)); add(m, box3(a - vec3(0., 0., 1.0), vec3(.2, .09, .3), .03), GLASS); add(m, cap(a, vec3(.06, 0., 1.02), vec3(.72, 0., .62), .055), GLASS); return m; }
    float paint(vec3 p, vec3 n, float id){ if (p.y < 1.2 && p.y > .98 && abs(p.x) < .85 && abs(p.z) > .56 && abs(p.z) < 1.5 && id == GLASS) return GLASS; return abs(p.z) > .9 || p.y < 1. ? id : coat(p - UP, n, id); }`,
};
