/* Admission and studies: the textbooks in a pile, the graduate's cap on top */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, .98, 0], span: 4.1, lift: .39,
  inks: { CAP: ink.slate, GOLD: ink.gold, ROSE: ink.coral, BLUE: ink.blue, GREEN: ink.teal, PAGE: ink.plaster },
  place: room({ on: 'arch', x: 0, y: 1.7, r: 1.25 }),
  glsl: `
    /* a book lying flat, its spine towards +z: x cover, y pages */
    vec2 book(vec3 p, vec3 b){ float c = max(box3(p, b, .05), -box3(p + vec3(0., 0., .1), vec3(b.x + .2, b.y - .055, b.z), .02)); float s = box3(p - vec3(0., 0., -.04), vec3(b.x - .05, b.y - .05, b.z - .07), .02); return vec2(c, s); }
    void put(inout vec2 m, vec3 p, vec3 c, float a, vec3 b, float id){ vec2 k = book(at(p, c, a), b); add(m, k.x, id); add(m, k.y, PAGE); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); put(m, p, vec3(0., .21, 0.), -72., vec3(1.02, .21, 1.28), BLUE); put(m, p, vec3(.05, .6, .02), 24., vec3(1.12, .18, .8), ROSE); put(m, p, vec3(-.03, .97, 0.), -8., vec3(1.0, .19, .74), GREEN);
      vec3 q = at(p, vec3(0., 1.16, 0.), 6.); add(m, cone(q - vec3(0., .2, 0.), .56, .5, .22, .05), CAP); vec3 t = q - vec3(0., .5, 0.); t.xy *= rot(5.); add(m, box3(t, vec3(.98, .045, .98), .03), CAP); add(m, cyl(t - vec3(0., .07, 0.), .09, .04, .03), GOLD);
      add(m, min(cap(t, vec3(0., .07, 0.), vec3(.5, .07, .98), .026), cap(t, vec3(.5, .06, 1.), vec3(.5, -.42, 1.02), .026)), GOLD); add(m, cone(t - vec3(.5, -.56, 1.02), .11, .05, .16, .02), GOLD); return m; }
    float paint(vec3 p, vec3 n, float id){ if (n.z < .5 && n.x > -.5 || id == PAGE) return id; if (id == ROSE){ float x = at(p, vec3(.05, .6, .02), 24.).x; if (abs(abs(x) - .75) < .05) return GOLD; } return id; }`,
};
