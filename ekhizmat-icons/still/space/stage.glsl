/* One camera, one sun, one sky for every life event. Colour comes from three steps per
   material (lit, turned away, deep), never from gloss: no reflections. Texture is of two kinds: each
   material's own relief, seen only by the way it takes the light, and one chalky grain over all. */
uniform vec2 res; uniform int frame; uniform vec3 pal[48];
uniform vec3 aim; uniform float yaw, pitch, span; uniform vec3 sun; uniform vec3 shade; uniform float ks, ka, grain;
out vec4 o;
uint seed;
float rnd(){ seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return float((w >> 22u) ^ w) / 4294967295.; }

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
POLY(4) POLY(5) POLY(6) POLY(7) POLY(8)

float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(h31(i), h31(i + e.yxx), f.x), mix(h31(i + e.xyx), h31(i + e.yyx), f.x), f.y), mix(mix(h31(i + e.xxy), h31(i + e.yxy), f.x), mix(h31(i + e.xyy), h31(i + e.yyy), f.x), f.y), f.z); }
/* distance to the nearest scattered point, and that point's own random number */
vec2 cells(vec2 p){ vec2 i = floor(p), m = vec2(9.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++){ vec2 g = i + vec2(x, y); vec2 c = g + .15 + .7 * vec2(h31(vec3(g, 1.7)), h31(vec3(g, 8.3))); float d = length(p - c); if (d < m.x) m = vec2(d, h31(vec3(g, 4.1))); } return m; }
/* over-and-under threads */
float weave(vec2 p){ vec2 c = floor(p), f = fract(p) - .5; bool o = mod(c.x + c.y, 2.) < 1.; vec2 q = o ? f : f.yx; return (1. - 2.6 * q.x * q.x) * (.55 + .45 * cos(q.y * 3.1416)); }
/* the two directions that lie in a surface facing n */
vec2 lie(vec3 p, vec3 n){ vec3 a = abs(n); return a.y > a.x && a.y > a.z ? p.xz : a.x > a.z ? p.zy : p.xy; }

vec2 map(vec3 p);
float relief(vec3 p, vec3 n, float id);      /* height, in scene units */
float paint(vec3 p, vec3 n, float id);
vec4 lamp(vec3 p, vec3 n);   /* light from inside the scene: colour, strength */
//SCENE

vec3 normal(vec3 p){ vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
vec3 bump(vec3 p, vec3 n, float id){ vec3 a = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, a); float e = .005, h = relief(p, n, id);
  return normalize(n - a * (relief(p + a * e, n, id) - h) / e - b * (relief(p + b * e, n, id) - h) / e); }
/* returns distance, or -1 */
float march(vec3 a, vec3 d, float far, out float id){ float t = .004; for (int i = 0; i < 170; i++){ vec2 m = map(a + d * t); if (m.x < .0009){ id = m.y; return t; } t += m.x * .82; if (t > far) break; } id = -1.; return -1.; }
void frame3(vec3 n, out vec3 a, out vec3 b){ a = normalize(abs(n.y) < .9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))); b = cross(n, a); }
void main(){
  seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(frame) * 26699u + 1u; rnd(); rnd();
  vec2 uv = ((gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) / res - .5) * span;
  float y = radians(yaw), q = radians(pitch); vec3 back = vec3(sin(y) * cos(q), sin(q), cos(y) * cos(q)), right = vec3(cos(y), 0., -sin(y)), up = cross(back, right);
  vec3 ro = aim + right * uv.x + up * uv.y + back * 9., rd = -back;
  float id, t = march(ro, rd, 20., id), g = ro.y / back.y; bool floorHit = t < 0. || g < t; vec3 n = vec3(0, 1, 0), gn = n, p;
  if (floorHit) p = ro + rd * g; else { p = ro + rd * t; n = normal(p); gn = n; n = bump(p, n, id); id = paint(p, gn, id); }
  vec3 a, b; frame3(sun, a, b); float r = sqrt(rnd()) * .055, w = rnd() * 6.2832; vec3 S = normalize(sun + (a * cos(w) + b * sin(w)) * r);
  frame3(n, a, b); float u = rnd(); w = rnd() * 6.2832; r = sqrt(u); vec3 D = normalize(a * cos(w) * r + b * sin(w) * r + n * sqrt(1. - u));
  float hs, hd; vec3 s0 = p + gn * .006; float nl = max(dot(n, S), 0.) * step(0., dot(gn, S)), V = nl > 0. && march(s0, S, 9., hs) < 0. ? 1. : 0.;
  float far = march(s0, D, 5., hd); bool open = far < 0.;
  if (floorHit){ float al = ks * (1. - V) + ka * (open ? 0. : pow(1. - far / 5., 3.)); vec4 L = lamp(p, n); float fade = smoothstep(span * .49, span * .34, length(uv)); al *= fade; L.a *= fade;
    vec3 c = shade; al *= 1. - L.a * .8; o = vec4(c * al + L.rgb * L.a * (1. - al), al + L.a * (1. - al)); return; }
  int i = int(id) * 3; vec3 lit = pal[i], mid = pal[i + 1], deep = pal[i + 2];
  float sky = open ? .55 + .45 * max(D.y, 0.) / 1. : 0.; if (open && D.y < 0.) sky = .5;
  vec3 c = deep + (mid - deep) * sky * 1.18 + (lit - mid) * min(nl * 1.25, 1.) * V;
  /* chalk: broken colour, strongest where light turns into shade */
  float k = noise(p * 74.) * .66 + noise(p * 37. + 7.) * .34;
  c = mix(c, lit, smoothstep(.5, .8, k) * grain * (1. - .5 * nl)); c = mix(c, mix(mid, deep, .55), smoothstep(.48, .2, k) * grain * .8);
  if (!open) c += (pal[int(hd) * 3 + 1] - deep) * .32;
  vec4 L = lamp(p, n); c = mix(c, L.rgb, L.a);
  o = vec4(c, 1.);
}
