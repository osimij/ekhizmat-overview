/* Replacing lost documents: the archive drawer pulled out, and the one folder found */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'blue', aim: [0, 1.12, .2], span: 4.31, lift: 0.391,
  inks: { STEEL: ink.butter, PULL: ink.gold, FOLDER: ink.plaster, FOUND: ink.coral, INSIDE: ink.apricot },
  place: room({ back: 1.6, on: 'band', y: .5 }),
  glsl: `
    const float OUT = .86;
    vec3 cab(vec3 p){ return at(p, vec3(-.3, 0., -.35), -6.); }
    float folder(vec3 q, float z, float up, float tab){ q -= vec3(0., 1.62 + up, z); return min(box3(q, vec3(.6, .42, .02), .015), box3(q - vec3(tab, .45, 0.), vec3(.17, .08, .02), .015)); }
    vec2 map(vec3 p){ vec3 q = cab(p); vec2 m = vec2(1e3, 0.); float body = box3(q - vec3(0., 1.2, 0.), vec3(.84, 1.2, .74), .05); body = max(body, -box3(q - vec3(0., 1.72, .5), vec3(.74, .3, .9), .02)); add(m, body, STEEL);
      /* the drawer that is out */
      vec3 d = q - vec3(0., 1.62, OUT); float tray = max(box3(d - vec3(0., -.02, 0.), vec3(.72, .26, .72), .03), -box3(d - vec3(0., .1, 0.), vec3(.66, .3, .66), .02)); add(m, tray, INSIDE); add(m, box3(d - vec3(0., .02, .74), vec3(.78, .34, .045), .03), STEEL);
      /* two shut fronts, and a pull on each */
      add(m, box3(vec3(q.x, abs(q.y - .66) - .37, q.z - .76), vec3(.76, .325, .035), .03), STEEL);
      vec3 h = vec3(q.x, abs(q.y - .66) - .37, q.z - .84); add(m, box3(h, vec3(.22, .04, .05), .035), PULL); add(m, box3(d - vec3(0., .02, .84), vec3(.22, .04, .05), .035), PULL);
      for (int i = 0; i < 4; i++) add(m, folder(q, .42 + .26 * float(i), i == 2 ? .42 : .02 * float(i), i == 2 ? .3 : -.36 + .24 * float(i)), i == 2 ? FOUND : FOLDER);
      return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != FOUND) return id; vec3 q = cab(p) - vec3(0., 2.04, .94); return q.z > 0. && box2(q.xy - vec2(-.16, .12), vec2(.3, .14), .03) < 0. ? FOLDER : id; }`,
};
