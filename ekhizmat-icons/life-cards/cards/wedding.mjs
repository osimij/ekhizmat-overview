/* Getting married: the family quilts folded in their niche, two rings on top */
import { ink, soft, own } from '../kit.mjs';
export default {
  ground: 'pink', aim: [0, 1.02, 0], span: 4.3, lift: .4,
  inks: { QUILT: ink.rose, TOP: ink.blush, RING: ink.gold },
  /* the niche where the quilts are kept */
  place: own(`
    float vault(vec2 p, float w, float h, float c){ return p.y > h ? max(length(p - vec2(-c, h)), length(p - vec2(c, h))) - (w + c) : max(abs(p.x) - w, -p.y); }
    vec2 place(vec3 p){ float v = vault(p.xy - vec2(.06, -.2), 1.42, .98, .22); float wall = max(p.z + 1.06, -max(v, -(p.z + 1.75))); vec2 m = vec2(wall * .9, 7.); if (p.y < m.x) m = vec2(p.y, 6.); return m; }
    vec2 spot(vec3 p, vec3 n, float id, float g){ if (id == 6.) return vec2(FLOOR, 0.); if (p.z < -1.7) return vec2(LIGHT, -1.); return vec2(WALL, n.z < .5 ? 1. : 0.); }
    `, []),
  glsl: `
    /* folded once: a loop on one side, two open ends on the other */
    float quilt(vec3 p, float L, float h, float W, float st){ p.y -= .03 * cos(p.x * 1.6) * cos(p.z * 1.5); float puff = .035 * (1. - p.z * p.z / (W * W));
      float d = box2(p.xy, vec2(L, h + puff), h * .96); d = smax(d, -box2(p.xy - vec2(.55, 0.), vec2(L, .022), .02), .09); return slab(d, p.z, W, .16) - st; }
    float channels(vec3 p){ return .03 * sqrt(abs(sin(p.x * 11.))); }
    float diamonds(vec3 p){ float v = p.z - p.y, k = 5.6; return .034 * sqrt(min(abs(sin((p.x + v) * k)), abs(sin((p.x - v) * k)))); }
    float band(vec3 p, float R){ return length(max(abs(vec2(length(p.xz) - R, p.y)) - vec2(.035, .1), 0.)) - .035; }
    vec2 map(vec3 p){ vec3 a = p - vec3(0., .34, 0.); a.xz *= rot(-3.); a.x = -a.x; vec2 m = vec2(quilt(a, 1.48, .32, .93, channels(a)), 0.);
      a = p - vec3(.04, .97, 0.); a.xz *= rot(4.); add(m, quilt(a, 1.3, .28, .82, diamonds(a)), 1.);
      a = p - vec3(-.42, 1.41, .1); add(m, band(a, .52), 2.);
      a = p - vec3(.36, 1.74, .02); a.xy *= rot(-52.); add(m, band(a, .52), 2.); return m; }
    float dent(vec3 a){ return .021 * smoothstep(0., .8, cells(vec2(atan(a.z, a.x) * 3.2, a.y * 6. + .5)).x); }
    float relief(vec3 p, vec3 n, float id){ if (id != 2.) return 0.; vec3 a = p - vec3(-.42, 1.41, .1), b = p - vec3(.36, 1.74, .02); b.xy *= rot(-52.); return abs(length(a.xz) - .52) < .08 && abs(a.y) < .16 ? dent(a) : dent(b); }`,
};
