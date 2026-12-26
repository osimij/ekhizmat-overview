/* Getting divorced: the wedding's quilts and rings again, now in two piles with a gap between */
import { ink, room } from '../kit.mjs';
export default {
  ground: 'mint', aim: [0, .78, 0], span: 4.3, lift: .37,
  inks: { ROSE: ink.rose, BLUSH: ink.blush, BLUE: ink.blue, SKY: ink.sky, RING: ink.gold },
  place: room({ on: 'window', x: .1, y: 1.95, r: .9 }),
  glsl: `
    float quilt(vec3 p, float L, float h, float W, float st){ p.y -= .02 * cos(p.x * 2.4) * cos(p.z * 1.8); float puff = .03 * (1. - p.z * p.z / (W * W));
      float d = box2(p.xy, vec2(L, h + puff), h * .96); d = smax(d, -box2(p.xy - vec2(.4, 0.), vec2(L, .02), .02), .08); return slab(d, p.z, W, .14) - st; }
    float channels(vec3 p){ return .026 * sqrt(abs(sin(p.x * 12.))); }
    float diamonds(vec3 p){ float v = p.z - p.y, k = 6.4; return .028 * sqrt(min(abs(sin((p.x + v) * k)), abs(sin((p.x - v) * k)))); }
    float band(vec3 p, float R){ return length(max(abs(vec2(length(p.xz) - R, p.y)) - vec2(.026, .075), 0.)) - .028; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 a;
      a = at(p, vec3(-.98, .27, .12), 4.); a.x = -a.x; add(m, quilt(a, .74, .25, .8, channels(a)), ROSE);
      a = at(p, vec3(-.98, .73, .1), -3.); add(m, quilt(a, .64, .2, .7, diamonds(a)), BLUSH);
      a = at(p, vec3(1.02, .27, -.12), -4.); a.x = -a.x; add(m, quilt(a, .74, .25, .8, diamonds(a)), BLUE);
      a = at(p, vec3(1.02, .73, -.12), 3.); add(m, quilt(a, .64, .2, .7, channels(a)), SKY);
      add(m, band(p - vec3(-.98, 1.05, .12), .36), RING); add(m, band(p - vec3(1.02, 1.05, -.1), .36), RING); return m; }`,
};
