/* Communications, internet, post: the tower on the hill */
import { ink, outside, hill, cloud } from '../kit.mjs';
export default {
  ground: 'blue', aim: [.12, 1.62, 0], span: 5.01, lift: 0.402, glow: 'BEACON',
  inks: { MAST: ink.coral, WHITE: ink.plaster, DISH: ink.butter, HUT: ink.teal, DARK: ink.slate, BEACON: ink.light },
  place: outside({ back: [cloud(-.27, .98, .9), hill(.25, .52, .5), hill(-.35, .5, .45, 'LOW')] }),
  glsl: `
    float wide(float y){ return mix(.62, .13, pow(clamp(y / 3.1, 0., 1.), .75)); }
    float dish(vec3 q, float r){ float b = max(abs(length(q - vec3(0., 0., 1.1 * r)) - 1.3 * r) - .025, q.z + .02 * r); return min(b, min(cap(q, vec3(0., 0., -.2 * r), vec3(0., 0., .6 * r), .018), length(q - vec3(0., 0., .62 * r)) - .055)); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = at(p, vec3(-.05, 0., -.1), -12.); float w = wide(q.y); vec2 a = abs(q.xz);
      float leg = length(a - w) - .05; float f = floor(q.y / .52 + .5) * .52; f = clamp(f, .52, 2.6); float ring = max(length(vec2(max(a.x, a.y) - wide(f), q.y - f)) - .03, max(a.x, a.y) - wide(f) - .05);
      float t = fract(q.y / .52), s = abs(mod(floor(q.y / .52), 2.) - t) * 2. - 1.; float x = min(max(abs(q.x - s * w) * .72, abs(a.y - w)), max(abs(q.z - s * w) * .72, abs(a.x - w))) - .024;
      add(m, max(min(leg, min(ring, x)) * .62, abs(q.y - 1.52) - 1.52), MAST); add(m, box3(q - vec3(0., 3.08, 0.), vec3(.24, .04, .24), .02), DARK); add(m, cap(q, vec3(0., 3.1, 0.), vec3(0., 3.62, 0.), .035), MAST); add(m, length(q - vec3(0., 3.68, 0.)) - .085, BEACON);
      add(m, box3(vec3(abs(q.x) - .3, q.y - 2.78, q.z - .1), vec3(.05, .24, .07), .03), WHITE); add(m, box3(vec3(q.x, q.y - 2.78, q.z - .33), vec3(.07, .24, .05), .03), WHITE);
      vec3 d = at(p, vec3(-.12, 1.95, .5), -6.); add(m, dish(d, .38) * .9, DISH); d = at(p, vec3(.42, 1.42, .22), -62.); add(m, dish(d, .3) * .9, DISH);
      vec3 h = at(p, vec3(1.22, 0., .1), -12.); add(m, box3(h - vec3(0., .36, 0.), vec3(.46, .36, .4), .03), HUT); add(m, box3(h - vec3(0., .76, 0.), vec3(.54, .05, .48), .03), WHITE); add(m, box3(h - vec3(-.12, .32, .4), vec3(.15, .28, .025), .01), WHITE); add(m, box3(vec3(q.x, q.y - .04, q.z), vec3(.82, .04, .82), .02), DARK); return m; }`,
};
