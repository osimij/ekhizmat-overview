/* The one printer behind every life-event card: one camera, one sun, flat inks, one soft-edged flat shadow.
   A card's own GLSL (cards/<id>.mjs) is put in at the CARD line below. Do not tune this file for one card: it would change all of them.
   Guide: docs/life-events-card-design-guide.md */
uniform vec2 res; uniform int frame; uniform vec3 pal[48];
uniform vec3 aim; uniform float yaw, pitch, span, lift; uniform vec3 sun;
out vec4 o;
uint seed;
float rnd(){ seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return float((w >> 22u) ^ w) / 4294967295.; }

/* ---------- shapes: each returns a distance; b and h are HALF sizes, r and e a rounded edge ---------- */
float box3(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float box2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/* a flat outline given thickness, with a soft edge r */
float slab(float d, float z, float h, float r){ vec2 q = vec2(d + r, abs(z) - h + r); return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 e = b - a, q = p - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)) - r; }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
mat2 rot(float d){ float a = radians(d); return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void add(inout vec2 m, float d, float id){ if (d < m.x) m = vec2(d, id); }
#define POLY(N) float poly(vec2 p, vec2 v[N]){ float d = dot(p - v[0], p - v[0]), s = 1.; for (int i = 0, j = N - 1; i < N; j = i, i++){ vec2 e = v[j] - v[i], w = p - v[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= v[i].y, p.y < v[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }
POLY(3) POLY(4) POLY(5) POLY(6) POLY(7) POLY(8)

float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
/* distance to the nearest scattered point, and that point's own random number */
vec2 cells(vec2 p){ vec2 i = floor(p), m = vec2(9.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){ vec2 g = i + vec2(x, y); vec2 c = g + .15 + .7 * vec2(h31(vec3(g, 1.7)), h31(vec3(g, 8.3))); float d = length(p - c); if (d < m.x) m = vec2(d, h31(vec3(g, 4.1))); } return m; }
/* over-and-under threads */
float weave(vec2 p){ vec2 c = floor(p), f = fract(p) - .5; bool o = mod(c.x + c.y, 2.) < 1.; vec2 q = o ? f : f.yx; return (1. - 2.6 * q.x * q.x) * (.55 + .45 * cos(q.y * 3.1416)); }
/* the two directions that lie in a surface facing n */
vec2 lie(vec3 p, vec3 n){ vec3 a = abs(n); return a.y > a.x && a.y > a.z ? p.xz : a.x > a.z ? p.zy : p.xy; }
float n2(vec2 p){ return noise(vec3(p, 3.7)); }
/* standing things: a round post or drum, a cone or cup (r0 at the foot, r1 at the top), a ring lying flat, an egg */
float cyl(vec3 p, float r, float h, float e){ return slab(length(p.xz) - r, p.y, h, e); }
float cone(vec3 p, float r0, float r1, float h, float e){ float k = (r1 - r0) / (2. * h); return slab((length(p.xz) - mix(r0, r1, clamp((p.y + h) / (2. * h), 0., 1.))) / sqrt(1. + k * k), p.y, h, e); }
float tor(vec3 p, float R, float r){ return length(vec2(length(p.xz) - R, p.y)) - r; }
float ell(vec3 p, vec3 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / b; }
/* flat outlines: an arch standing on y = 0, a house front (half width w, wall h, roof top t) */
float arch(vec2 p, float w, float h){ return p.y > h ? length(p - vec2(0., h)) - w : max(abs(p.x) - w, -p.y); }
float gable(vec2 p, float w, float h, float t){ vec2 q = vec2(abs(p.x), p.y), n = normalize(vec2(t - h, w)); return max(max(q.x - w, -q.y), dot(q - vec2(0., t), n)); }
/* turn a point round the y axis at c, and set it on that spot */
vec3 at(vec3 p, vec3 c, float deg){ p -= c; p.xz *= rot(deg); return p; }
/* for relief(): a drawn line where d is 0; the joints of a brick wall, brick size s */
float seam(float d){ return -.04 * smoothstep(.024, 0., abs(d)); }
float bricks(vec2 q, vec2 s){ q /= s; q.x += .5 * mod(floor(q.y), 2.); vec2 f = (.5 - abs(fract(q) - .5)) * s; return min(f.x, f.y); }

vec2 map(vec3 p);
vec2 thing(vec3 p);
float relief(vec3 p, vec3 n, float id);      /* a drawn line where the height dips: seams, quilting, wood grain */
float paint(vec3 p, vec3 n, float id);       /* another ink on part of a surface */
float lamp(vec3 p, vec3 n);                  /* 0 to 1: where the card's `glow` ink falls as light, by day and by night */

/* ---------- the ground's five inks and the shapes that may stand behind; u.x -.5 to .5, u.y 0 to 1.333, in card widths ---------- */
const float FLOOR = 0., WALL = 1., LOW = 2., SHAPE = 3., LIGHT = 4.;
/* each is above 0 inside; peak and crown also say which side is in shade */
float peak(vec2 u, vec2 top, float l, float r){ vec2 d = u - top; return -d.y - sqrt(d.x * d.x * (d.x < 0. ? l * l : r * r) + .0012) + .035; }
float poplar(vec2 u, vec2 foot, float h, float w){ vec2 p = (u - foot) / vec2(w, h); float r = p.y < 0. || p.y > 1. ? -1. : pow(sin(3.1416 * pow(p.y, .8)), .55); return (r - abs(p.x)) * w; }
float fir(vec2 u, vec2 foot, float h, float w){ vec2 p = (u - foot) / vec2(w, h); if (p.y < 0. || p.y > 1.) return -1.; float k = p.y * 3., t = fract(k), i = floor(k); return ((1. - .24 * i) * (1. - .62 * t) * (i > 1.5 ? 1. - t : 1.) - abs(p.x)) * w; }
vec2 crown(vec2 u, vec2 o, float k){ u = (u - o) / k; vec2 c[4] = vec2[4](vec2(-.15, -.02), vec2(0., .035), vec2(.16, -.02), vec2(0., -.06)); float r[4] = float[4](.115, .13, .115, .13), d = 1e3, l = 1e3; vec2 q = (u + vec2(-.12, .72)) * 15.; float e = (n2(q) - .5) * .035 + (n2(q * 3.2) - .5) * .016;
  for (int i = 0; i < 4; i++){ d = min(d, length(u - c[i]) - r[i]); l = min(l, length(u - c[i] - vec2(-.045, .05)) - r[i] * .8); } return vec2(-(d + e) * k, l - e * 1.4 < 0. ? 0. : 1.); }
float block(vec2 u, float x, float w, float top){ return min(w * .5 - abs(u.x - x), top - u.y); }
float cloud(vec2 u, vec2 o, float k){ u = (u - o) / k; float d = min(min(length(u - vec2(-.075, .045)) - .045, length(u - vec2(.0, .07)) - .07), length(u - vec2(.085, .05)) - .05); d = min(d, box2(u - vec2(.0, .022), vec2(.15, .022), .022)); return -max(d, -u.y) * k; }
float hill(vec2 u, float x, float y, float w){ float d = (u.x - x) / w; return y - .16 * d * d - u.y; }
//CARD
vec3 normal(vec3 p){ vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
/* returns distance, or -1 */
float march(vec3 a, vec3 d, float far, out float id){ float t = .004; for (int i = 0; i < 170; i++){ vec2 m = map(a + d * t); if (m.x < .0009){ id = m.y; return t; } t += m.x * .82; if (t > far) break; } id = -1.; return -1.; }
void frame3(vec3 n, out vec3 a, out vec3 b){ a = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))); b = cross(n, a); }
const int P = 6;                                   /* the place's inks follow the object's six */
/* one whole shadow: the thing is taken a little fuller, so its gaps and folds close up */
float shadow(vec3 a, vec3 d){ float t = .02; for (int i = 0; i < 120; i++){ vec3 p = a + d * t; float m = min(thing(p).x - .085, place(p).x); if (m < .002) return 1.; t += m * .8; if (t > 9.) break; } return 0.; }
void main(){
  seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(frame) * 26699u + 1u; rnd(); rnd();
  vec2 u = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) / res.x - vec2(.5, 0.), pp = u * 380.;
  vec2 w = vec2(n2(u * 9. + 4.), n2(u * 9. + 19.)) - .5, z = vec2(n2(pp * .9), n2(pp * .9 + 40.)) - .5;
  float g = n2(pp * .55) * .5 + n2(pp * 1.3) * .5 - .5, h, id; vec2 v = u + w * .004 + z * .0012, uv = vec2(v.x, v.y - lift) * span;
  float y = radians(yaw), q = radians(pitch); vec3 back = vec3(sin(y) * cos(q), sin(q), cos(y) * cos(q)), right = vec3(cos(y), 0., -sin(y)), up = cross(back, right);
  vec3 ro = aim + right * uv.x + up * uv.y + back * 9., rd = -back, c; float t = march(ro, rd, 24., id);
  if (t < 0. || id > 5.5){
    vec2 k; if (t < 0.) k = sky(v, g); else { vec3 p = ro + rd * t, n = normal(p); k = spot(p, n, id, g);
      if (abs(k.y) < .5){ vec3 s = normalize(sun); float d = dot(n, s); if (d < .02 || shadow(p + n * .03, s) > .5) k.y = 1.; } k.y = max(k.y, 0.); }
    int i = (P + int(k.x)) * 3; float f = k.y; c = f < 1. ? mix(pal[i], pal[i + 1], f) : mix(pal[i + 1], pal[i + 2], f - 1.);
    o = vec4(c, 1.); return; }
  vec3 p = ro + rd * t, n = normal(p), gn = n; int i = int(paint(p, gn, id)) * 3; vec3 lit = pal[i], mid = pal[i + 1], deep = mix(mid, pal[i + 2], .62);
  float m0 = relief(p, gn, id), e = .02; vec3 ta, tb; frame3(gn, ta, tb); float dip = max(max(relief(p + ta * e, gn, id), relief(p - ta * e, gn, id)), max(relief(p + tb * e, gn, id), relief(p - tb * e, gn, id))) - m0;
  float f = dot(n, normalize(vec3(-.55, 1., .35))), a = smoothstep(-.03, .03, f - .5 + g * .16), b = smoothstep(-.03, .03, f - .02 + g * .2);
  if (distance(lit, mid) < .004) a = 1., b = 1.;                /* one ink from every side */
  c = mix(deep, mix(mid, lit, a), b); c = mix(c, deep, .34 * smoothstep(.009, .014, dip));
  float s = march(p + gn * .01, normalize(gn + vec3(-.3, .5, .3)), .34, h); if (s > 0.) c = mix(c, deep, smoothstep(-.05, .05, .16 - s + g * .16));
  float L = lamp(p, gn); c = mix(c, pal[GLOW * 3], step(.35, L + g * .3) * step(.02, L)); o = vec4(c, 1.);
}
