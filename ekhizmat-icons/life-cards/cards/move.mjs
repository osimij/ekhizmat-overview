/* Moving into a new home: the boxes just carried in, the lamp and the plant beside them */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.12, 0], span: 4.4, lift: .39, glow: 'SHADE',
  inks: { BOX: ink.wood, TAPE: ink.white, LEAF: ink.leaf, POT: ink.teal, SHADE: ink.butter, POLE: ink.slate },
  place: room({ on: 'window', x: -.5, y: 2.05, r: .95 }),
  glsl: `
    float leaf(vec3 p, float a, float t, float L){ p.xz *= rot(a); p.xy *= rot(-t); p.y -= L * .55; p.x += .3 * p.y * p.y; return ell(p, vec3(.05, L * .5, .15)) * .7; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(-.55, 0., -.1), -5.); add(m, box3(q - vec3(0., .5, 0.), vec3(.86, .5, .62), .03), BOX);
      q = at(p, vec3(-.62, 1., -.14), 9.); add(m, box3(q - vec3(0., .36, 0.), vec3(.6, .36, .48), .03), BOX);
      q = at(p, vec3(.98, 0., .5), -20.); add(m, box3(q - vec3(0., .34, 0.), vec3(.52, .34, .46), .03), BOX);
      vec3 t = p - vec3(1.0, .68, .48); add(m, max(cone(t - vec3(0., .2, 0.), .19, .26, .2, .03), -cone(t - vec3(0., .36, 0.), .14, .21, .1, .01)), POT); for (int i = 0; i < 6; i++) add(m, leaf(t - vec3(0., .34, 0.), float(i) * 61., 24. + 22. * mod(float(i), 2.), .72 - .16 * mod(float(i), 2.)), LEAF);
      vec3 l = p - vec3(1.0, 0., -.72); add(m, cyl(l - vec3(0., .05, 0.), .34, .05, .03), POLE); add(m, cyl(l - vec3(0., 1.2, 0.), .035, 1.2, .01), POLE); add(m, cone(l - vec3(0., 2.42, 0.), .5, .3, .32, .03), SHADE); return m; }
    float paint(vec3 p, vec3 n, float id){ if (id != BOX) return id; vec3 q = p.y > 1. ? at(p, vec3(-.62, 1., -.14), 9.) : p.x > .4 ? at(p, vec3(.98, 0., .5), -20.) : at(p, vec3(-.55, 0., -.1), -5.); float h = p.y > 1. ? .72 : p.x > .4 ? .68 : 1.;
      return abs(q.z) < .075 && q.y > h - .2 ? TAPE : id; }`,
};
