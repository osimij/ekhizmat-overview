/* A whole poster: the object from scenes.mjs standing in a place from places.mjs, both printed with
   the same inks. The place is a few big flat shapes; the sun lays one shadow, a close step darker. */
uniform float lift, zoom;
const int P = 6;                                   /* the place's inks follow the object's six */
/* one whole shadow: the thing is taken a little fuller, so its gaps and folds close up */
float shadow(vec3 a, vec3 d){ float t = .02; for (int i = 0; i < 120; i++){ vec3 p = a + d * t; float m = min(thing(p).x - .085, place(p).x); if (m < .002) return 1.; t += m * .8; if (t > 9.) break; } return 0.; }
void main(){
  seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(frame) * 26699u + 1u; rnd(); rnd();
  vec2 u = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5) / res.x - vec2(.5, 0.), pp = u * 380.;
  vec2 w = vec2(n2(u * 9. + 4.), n2(u * 9. + 19.)) - .5, z = vec2(n2(pp * .9), n2(pp * .9 + 40.)) - .5;
  float g = n2(pp * .55) * .5 + n2(pp * 1.3) * .5 - .5, h, id; vec2 v = u + w * .004 + z * .0012, uv = vec2(v.x, v.y - lift) * span * zoom;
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
  vec4 L = lamp(p, gn); c = mix(c, pal[6], step(.35, L.a + g * .3) * step(.02, L.a)); o = vec4(c, 1.);
}
