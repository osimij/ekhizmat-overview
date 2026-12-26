/* Jewellery and precious metals: one ring, one stone, in its box */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'lavender', aim: [0, .95, 0], span: 4.29, lift: 0.345,
  inks: { BOX: ink.berry, VELVET: ink.blush, RING: ink.gold, STONE: ink.aqua },
  place: room({ on: 'disc', x: -.1, y: 1.75, r: 1.15 }),
  glsl: `
    vec3 box(vec3 p){ return at(p, vec3(0., 0., 0.), -14.); }
    vec3 lid(vec3 p){ vec3 q = box(p) - vec3(0., .74, -.86); q.yz *= rot(-14.); return q; }
    float gem(vec3 q){ float a = atan(q.z, q.x), s = 6.28318 / 8.; a = mod(a, s) - s * .5; float r = length(q.xz) * cos(a); return max(max(q.y - .13, dot(vec2(r, q.y) - vec2(.29, 0.), normalize(vec2(1., 1.1)))), dot(vec2(r, q.y) - vec2(.29, 0.), normalize(vec2(1., -.85)))); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = box(p); float b = box3(q - vec3(0., .38, 0.), vec3(1.12, .38, .9), .12); b = max(b, -box3(q - vec3(0., .82, 0.), vec3(.98, .2, .76), .08)); add(m, b, BOX); add(m, box3(q - vec3(0., .56, .2), vec3(.98, .16, .54), .12), VELVET); add(m, box3(q - vec3(0., .56, -.46), vec3(.98, .16, .3), .12), VELVET);
      vec3 l = lid(p); float c = box3(l - vec3(0., .86, -.12), vec3(1.12, .86, .3), .12); c = max(c, -box3(l - vec3(0., .86, .16), vec3(.98, .72, .3), .08)); add(m, c, BOX); add(m, box3(l - vec3(0., .86, -.16), vec3(1., .74, .06), .02), VELVET);
      vec3 r = q - vec3(0., 1.02, .02); add(m, slab(abs(length(r.xy) - .45) - .055, r.z, .09, .04), RING); vec3 g = r - vec3(0., .66, 0.); add(m, gem(g), STONE); add(m, cone(r - vec3(0., .51, 0.), .06, .17, .06, .02), RING); add(m, box3(q - vec3(0., .4, .91), vec3(.13, .08, .04), .03), RING); return m; }`,
};
