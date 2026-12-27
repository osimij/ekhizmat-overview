/* History. The cards on the site are drawn in ../../life-cards since 2026-12-27 (docs/life-events-card-design-guide.md). */
/* Units are arbitrary: a picture is about four units wide. x right, y up, z towards us. */
const n = ([x, y, z]) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const view = { yaw: 30, pitch: 24, sun: n([-.95, 1, .5]), ks: .24, ka: .3 };

/* a smooth closed outline through a few points (a point given twice is a sharp corner), as a GLSL distance function; and a smooth line y(x) through points */
const f4 = v => v.toFixed(4), hermite = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const outline = (name, P, k = 4) => { const n = P.length, at = i => P[(i + n) % n], v = P.flatMap((_, i) => Array.from({ length: '' + at(i) === '' + at(i + 1) ? 1 : k }, (_, j) => [0, 1].map(e => hermite(at(i - 1)[e], at(i)[e], at(i + 1)[e], at(i + 2)[e], j / k)))), N = v.length;
  return `const vec2 ${name}_[${N}] = vec2[${N}](${v.map(q => `vec2(${q.map(f4)})`).join(',')});
    float ${name}(vec2 p){ float d = 1e3, s = 1.; for (int i = 0, j = ${N - 1}; i < ${N}; j = i, i++){ vec2 a = ${name}_[i], e = ${name}_[j] - a, w = p - a, b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= a.y, p.y < ${name}_[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }
    `; };
const line = (name, P) => `float ${name}(float x){ const vec2 v[${P.length}] = vec2[${P.length}](${P.map(q => `vec2(${q.map(f4)})`).join(',')}); for (int i = 1; i < ${P.length}; i++) if (x < v[i].x) return mix(v[i - 1].y, v[i].y, smoothstep(v[i - 1].x, v[i].x, x)); return v[${P.length - 1}].y; }
    `;

export const SCENES = {
  /* a long fastback in two colours: dark glass over the top, a light flank, one slim lamp across the nose */
  car: { ...view, pitch: 15, aim: [.02, .62, 0], span: 4.7, glsl: outline('side', [[-1.8, .34], [-1.9, .56], [-1.86, .78], [-1.62, .9], [-1, .91], [0, .89], [.9, .88], [1.4, .84], [1.8, .75], [2, .62], [2.05, .46], [2.02, .3], [1.9, .21], [1.6, .2], [0, .2], [-1.6, .22]])
    + outline('roof', [[-1.74, .82], [-1.46, .99], [-1.02, 1.18], [-.5, 1.31], [-.05, 1.33], [.34, 1.23], [.74, 1.03], [1.12, .82], [1, .6], [-1.6, .6]])
    + outline('pane', [[-1.25, 1.01], [-1, 1.12], [-.5, 1.23], [-.06, 1.24], [.28, 1.16], [.56, 1.05], [.79, .935], [.79, .935], [.3, .938], [-.4, .945], [-1, .965]])
    + line('split', [[-1.95, .82], [-1.7, .8], [-1.2, .69], [-.8, .71], [.3, .66], [1.3, .56], [2.1, .53]]) + `
    const vec2 WX = vec2(-1.17, 1.17);
    /* how far the nose falls back towards its corners, and the way round it from the wheel (1.2) to the middle (2.9) */
    float bow(vec3 p){ float z = p.z * p.z; return (.14 * z + .6 * z * z) * smoothstep(1.1, 1.8, p.x); }
    float way(vec3 p){ return p.x + 1.1 * (.8 - abs(p.z)); }
    vec2 hub(vec3 p){ return vec2(p.x < 0. ? p.x - WX.x : p.x - WX.y, p.y - .375); }
    float wide(vec3 p){ return .66 - .42 * (p.y - .85) - .14 * smoothstep(-.5, -1.8, p.x); }
    vec2 hull(vec3 p){ float z = abs(p.z), t = abs(p.x) / 2.; t *= t; t *= t; float a = smax(side(p.xy + vec2(bow(p) - .1 * z * z * step(p.x, 0.), 0.)), z - .82 + .16 * t * t + .2 * (p.y - .5) * (p.y - .5), .15);
      float b = smax(roof(p.xy + vec2(.26 * z * z * smoothstep(-.2, .6, p.x), .06 * z * z)), z - wide(p), .12); return vec2(smin(a, b, .06) * (p.x > .9 ? .62 : 1.), a - b); }
    vec2 map(vec3 p){ float far = box3(p - vec3(.05, .67, 0.), vec3(2.05, .7, .86), .1); if (far > .25) return vec2(far, 0.);
      float d = hull(p).x, z = abs(p.z); float r = length(hub(p)); d = smax(d, -max(r - .425, .4 - z), .02);
      vec2 m = vec2(d, 0.); add(m, slab(r - .37, z - .62, .15, .04), 1.); return m; }
    float relief(vec3 p, vec3 n, float id){ return 0.; }
    float paint(vec3 p, vec3 n, float id){ float z = abs(p.z);
      if (id == 1.) return length(hub(p)) < .265 && z > .7 ? 4. : n.z > .95 ? 1. : 2.;
      if (length(hub(p)) < .445) return 2.; bool top = hull(p).y > 0.;
      if (top){ float e = pane(p.xy); if (abs(n.z) > .2 && e < .02) return e > 0. ? 4. : abs(p.x + .13 + .12 * (p.y - .9)) < .022 ? 1. : 2.;
        if (z < wide(p) - .1 && p.x > -1.4 && p.x < 1. - .2 * z * z) return 2.; }
      float w = way(p), lip = mix(.73, .645, smoothstep(1.2, 2.1, w));
      if (p.y < .3 + .06 * smoothstep(1.7, 2.3, w)) return 2.;
      if (p.x > 1.1 && abs(p.y - lip) < .036 * smoothstep(1.52, 2.2, w)) return 2.;
      if (box2(vec2(p.x + 1.8, p.y - .725), vec2(.2, .036), .034) < 0.) return 5.;
      if (p.x > .9 && p.y > lip && z < .55 + .05 * smoothstep(.95, 1.3, p.x)) return 3.;
      return p.y < split(p.x) ? 4. : 0.; }
    vec4 lamp(vec3 p, vec3 n){ return vec4(0); }` },

  wedding: { ...view, aim: [0, 1.02, 0], span: 4.3, glsl: `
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
    float relief(vec3 p, vec3 n, float id){ if (id != 2.) return 0.; vec3 a = p - vec3(-.42, 1.41, .1), b = p - vec3(.36, 1.74, .02); b.xy *= rot(-52.); return abs(length(a.xz) - .52) < .08 && abs(a.y) < .16 ? dent(a) : dent(b); }
    float paint(vec3 p, vec3 n, float id){ return id; } vec4 lamp(vec3 p, vec3 n){ return vec4(0); }` },

  home: { ...view, aim: [.02, 1.22, .3], span: 4.2, glsl: `
    float arch(vec2 p, float w, float h){ return p.y > h ? length(p - vec2(0., h)) - w : max(abs(p.x) - w, -p.y); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = p - vec3(0., .16, 0.); float o = arch(q.xy, 1., 1.55), i = arch(q.xy + vec2(0., .2), .74, 1.75);
      add(m, slab(smax(o, -i, .03), q.z, .2, .05), 0.); add(m, slab(max(i, -q.y) - .02, q.z + .16, .03, .01), 2.);
      add(m, box3(p - vec3(0., .08, .56), vec3(1.26, .08, .92), .05), 4.);
      vec3 d = q - vec3(-.73, .02, .12); d.xz *= rot(27.); d.x -= .72; add(m, slab(arch(d.xy, .71, 1.53), d.z, .055, .035), 1.);
      add(m, length(vec3(d.xy - vec2(.5, .95), abs(d.z) - .12)) - .075, 3.);
      vec3 k = p - vec3(.3, .215, 1.12); k.xz *= rot(-8.); float r = length(k.xz + vec2(.46, 0.));
      float key = slab(abs(r - .215) - .085, k.y, .055, .045); key = min(key, box3(k - vec3(.2, 0., 0.), vec3(.42, .055, .075), .045)); key = min(key, box3(k - vec3(.5, 0., .13), vec3(.085, .055, .15), .045)); add(m, key, 3.); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == 1.){ vec3 d = p - vec3(-.73, .18, .12); d.xz *= rot(27.); float x = d.x / .355, e = abs(fract(x) - .5); if (d.x < .03 || d.x > 1.41) return 0.;
        return -.045 * smoothstep(.43, .5, e) + 0.008 * sin((d.x + .05 * sin(d.y * 2.3 + floor(x) * 2.)) * 74. + 3. * noise(vec3(d.x * 4., d.y * 1.6, floor(x) * 5.))); }
      return id == 0. ? .012 * noise(p * 9.) : 0.; }
    float paint(vec3 p, vec3 n, float id){ if (id == 4.){ vec2 c = cells(lie(p, n) * 4.6); float r = .07 + .13 * fract(c.y * 7.); if (c.x < r) return c.y < .35 ? 0. : 5.; } return id; }
    /* the hall is lit, and its light falls out through the gap */
    vec4 lamp(vec3 p, vec3 n){ vec3 c = vec3(1., .885, .63);
      if (p.z < -.09 && p.z > -.2 && n.z > .7 && arch(p.xy - vec2(0., .16), .76, 1.55) < 0.) return vec4(c, .82);
      if (n.y < .6 || p.z < -.14 || p.y > .4) return vec4(0); if (p.z < .12) return vec4(c, .75 * smoothstep(.74, .7, abs(p.x)));
      float z = p.z - .1, l = z < .64 ? -.73 + z * 1.96 : .52 + (z - .64) * .1, r = .72 + z * .55; float a = smoothstep(0., .05, p.x - l) * smoothstep(-.02, .06 + z * .1, r - p.x) * smoothstep(2.4, .3, z);
      return vec4(c, a * .85); }` },

  job: { ...view, aim: [.05, 1.4, 0], span: 3.7, glsl: `
    vec2 map(vec3 p){ vec3 w = p; p.xz *= rot(14.); vec2 m = vec2(1e3, 0.);
      add(m, box3(p - vec3(0., 1.12, .05), vec3(.82, .16, .74), .15), 0.);
      vec3 b = p - vec3(0., 2.02, -.66); b.yz *= rot(-9.); b.z -= .16 * b.x * b.x; add(m, box3(b, vec3(.72, .68, .13), .125) * .9, 0.);
      add(m, box3(p - vec3(0., 1.25, -.8), vec3(.13, .42, .05), .04), 1.);
      add(m, cap(p, vec3(0., .34, 0.), vec3(0., 1., 0.), .085), 1.);
      float a = atan(p.z, p.x), s = 6.28318 / 5.; a = mod(a + .3, s) - s * .5; vec3 q = vec3(length(p.xz) * cos(a), p.y, length(p.xz) * sin(a));
      add(m, cap(q, vec3(0., .36, 0.), vec3(.78, .27, 0.), .07), 1.); add(m, length(q - vec3(.8, .13, 0.)) - .13, 1.);
      vec3 c = p - vec3(.2, 1.72, -.4); c.yz *= rot(-7.); add(m, box3(c, vec3(.3, .38, .03), .028), 2.);
      add(m, min(cap(p, vec3(.18, 2.1, -.44), vec3(-.02, 2.76, -.62), .028), cap(p, vec3(.22, 2.1, -.44), vec3(.46, 2.75, -.6), .028)), 3.);
      return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != 0.) return 0.; p.xz *= rot(14.); n.xz *= rot(14.); return .014 * weave(lie(p, n) * 9.5); }
    float paint(vec3 p, vec3 n, float id){ if (id == 2.){ vec3 q = p; q.xz *= rot(14.); q -= vec3(.2, 1.72, -.4); q.yz *= rot(-7.); if (q.z > 0. && (length(q.xy - vec2(0., .1)) < .1 || (q.y > -.2 && q.y < -.03 && length(q.xy - vec2(0., -.2)) < .17))) return 3.; } return id; }
    vec4 lamp(vec3 p, vec3 n){ return vec4(0); }` },

  /* a gahvora: the cradle with its carrying bar */
  baby: { ...view, aim: [0, .98, 0], span: 3.9, glsl: `
    float arch(vec2 p, float w, float h){ return p.y > h ? length(p - vec2(0., h)) - w : max(abs(p.x) - w, -p.y); }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); float x = abs(p.x) - 1.12;
      float o = arch(vec2(p.z, p.y - .16), .62, .98), i = arch(vec2(p.z, p.y - 1.02), .4, .12); add(m, slab(smax(o, -i, .04), x, .075, .05), 0.);
      float c = smax(abs(length(vec2(p.z, p.y - 1.95)) - 1.84) - .085, max(abs(p.z) - .92, p.y - 1.), .1); add(m, slab(c, x, .1, .05), 0.);
      add(m, box3(vec3(p.x, p.y - .66, abs(p.z) - .53), vec3(1.1, .2, .055), .045), 0.); add(m, box3(p - vec3(0., .52, 0.), vec3(1.08, .05, .52), .03), 0.);
      add(m, cap(p, vec3(-1.3, 1.66, 0.), vec3(1.3, 1.66, 0.), .062), 0.); add(m, length(vec3(abs(p.x) - 1.32, p.y - 1.66, p.z)) - .1, 3.);
      vec3 q = p - vec3(.28, .86, 0.); float u = p.x, v = p.z - p.y, k = 6.4, st = .03 * sqrt(min(abs(sin((u + v) * k)), abs(sin((u - v) * k))));
      float d = box3(q, vec3(.76, .21 + .05 * cos(p.x * 1.7), .5), .19); d = smin(d, box3(p - vec3(.3, .72, .63), vec3(.68, .3, .075), .07), .16); add(m, d - st, 1.);
      add(m, box3(p - vec3(-.44, .93, .02), vec3(.13, .2, .55), .11) - .01, 2.);
      q = p - vec3(-.78, .96, 0.); add(m, box3(q, vec3(.26, .15 - .08 * dot(q.xz, q.xz), .4), .13) * .9, 2.);
      return m; }
    float relief(vec3 p, vec3 n, float id){ if (id != 0.) return 0.; vec2 q = abs(abs(p.x) - 1.12) < .11 ? p.yz : p.xy; return .0045 * sin((q.y + .04 * sin(q.x * 3.)) * 62. + 3. * noise(vec3(q.x * 1.6, q.y * 5., 2.))); }
    float paint(vec3 p, vec3 n, float id){ return id; } vec4 lamp(vec3 p, vec3 n){ return vec4(0); }` },

  biz: { ...view, aim: [0, 1.2, .1], span: 4.05, glsl: `
    float pile(vec3 p, float r){ float d = 1e3; for (int i = 0; i < 3; i++) for (int j = 0; j < 2; j++) d = min(d, length(p - vec3(float(i - 1) * r * 1.98, r, (float(j) - .5) * r * 1.98)) - r);
      for (int i = 0; i < 2; i++) d = min(d, length(p - vec3((float(i) - .5) * r * 1.98, r * 2.5, 0.)) - r); return d; }
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); const float W = 1.26, s = .36;
      vec3 a = p - vec3(0., 2.3, .06); a.yz *= rot(20.); float b = sqrt(abs(sin((p.x + W) * 3.14159 / s)));
      add(m, box3(a - vec3(0., .05 * b, 0.), vec3(W, .06, .74), .05) * .85, 1.);
      float u = mod(p.x + W, s) - s * .5, f = p.y > 1.93 ? abs(p.x) - W : max(length(vec2(u, p.y - 1.93)) - s * .5 + .004, abs(p.x) - W); add(m, slab(max(f, p.y - 2.06), p.z - .745 - .02 * b, .045, .03) * .8, 1.);
      add(m, min(cap(vec3(abs(p.x), p.yz), vec3(1.12, .05, .62), vec3(1.12, 2.02, .62), .052), cap(vec3(abs(p.x), p.yz), vec3(1.12, .05, -.5), vec3(1.12, 2.44, -.5), .052)), 0.);
      add(m, box3(p - vec3(0., .4, .16), vec3(1.02, .38, .52), .05), 0.); add(m, box3(p - vec3(0., .8, .2), vec3(1.22, .055, .74), .045), 0.);
      add(m, pile(p - vec3(-.6, .85, .5), .15), 3.); add(m, pile(p - vec3(.2, .85, .52), .115), 4.);
      vec3 q = p - vec3(.8, 1.05, .34); q.xz *= rot(24.); add(m, (length(q / vec3(.3, .2, .21)) - 1.) * .19, 5.); return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == 5.){ vec3 q = p - vec3(.8, 1.05, .34); q.xz *= rot(24.); return .012 * abs(sin(atan(q.z, q.y) * 5.)); }
      if (id != 0.) return id == 1. ? .004 * weave(lie(p, n) * 16.) : 0.; if (p.y > .74) return .004 * sin(p.z * 60. + 3. * noise(vec3(p.x * 1.6, p.z * 5., 1.)));
      float y = p.y / .256, e = abs(fract(y) - .5); return -.04 * smoothstep(.44, .5, e) + .0035 * sin(p.y * 66. + 3. * noise(vec3(p.x * 1.6, p.y * 5., floor(y) * 4.))); }
    float paint(vec3 p, vec3 n, float id){ return id == 1. && mod(floor((min(p.x, 1.2) + 1.26) / .36), 2.) > .5 ? 2. : id; }
    vec4 lamp(vec3 p, vec3 n){ return vec4(0); }` },

  /* a tapchan in the garden: tea, and nowhere to hurry to */
  ret: { ...view, aim: [0, .72, 0], span: 4.35, glsl: `
    const vec3 T = vec3(.02, 1.0, .16);
    vec2 map(vec3 p){ vec2 m = vec2(1e3, 0.); vec3 q = vec3(abs(p.x) - 1.36, p.y, abs(p.z) - .94);
      add(m, box3(p - vec3(0., .5, 0.), vec3(1.46, .1, 1.04), .05), 0.); add(m, cap(q, vec3(0., .1, 0.), vec3(0., .5, 0.), .1), 0.);
      /* rail on the two far sides */
      float r = min(box3(p - vec3(0., 1.2, -.96), vec3(1.44, .06, .06), .05), box3(p - vec3(-1.38, 1.2, 0.), vec3(.06, .06, 1.02), .05));
      float ux = mod(p.x + .23, .46) - .23, uz = mod(p.z + .24, .48) - .24; if (abs(p.x) < 1.6) r = min(r, max(cap(vec3(ux, p.y, p.z + .96), vec3(0., .55, 0.), vec3(0., 1.2, 0.), .045), abs(p.x) - 1.44)); r = min(r, max(cap(vec3(p.x + 1.38, p.y, uz), vec3(0., .55, 0.), vec3(0., 1.2, 0.), .045), abs(p.z) - 1.02)); add(m, r * .8, 0.);
      float ch = .028 * sqrt(abs(sin(p.x * 9.))); add(m, box3(p - vec3(.03, .68, .02), vec3(1.3, .09, .88), .085) - ch, 1.);
      for (int i = 0; i < 2; i++){ vec3 b = p - vec3(float(i) * 1.22 - .6, .98, -.64); float e = box2(vec2(b.x, length(b.yz)), vec2(.56, .2), .1); add(m, e, 2.); }
      add(m, box3(p - T + vec3(0., .06, 0.), vec3(.6, .045, .42), .04), 0.); vec3 l = vec3(abs(p.x - T.x) - .5, p.y - .84, abs(p.z - T.z) - .32); add(m, box3(l, vec3(.045, .1, .045), .03), 0.);
      vec3 t = p - T - vec3(-.12, .2, -.04); float pot = length(t * vec3(1., 1.08, 1.)) - .23; pot = smin(pot, cap(t, vec3(.16, -.04, .03), vec3(.36, .14, .06), .04), .08);
      vec2 h = vec2(length(t.xy - vec2(-.24, .01)) - .12, t.z); pot = min(pot, length(h) - .034); pot = smin(pot, slab(length(t.xz) - .1, t.y + .2, .035, .02), .03); add(m, pot, 4.); add(m, min(slab(length(t.xz) - .11, t.y - .2, .028, .02), length(t - vec3(0., .27, 0.)) - .045), 3.);
      for (int i = 0; i < 2; i++){ vec3 c = p - T - (i == 0 ? vec3(.36, .0, .2) : vec3(-.38, .0, .24)); float w = abs(length(c - vec3(0., .13, 0.)) - .125) - .014; w = smax(w, c.y - .13, .012); add(m, w, 3.); add(m, slab(length(c.xz) - .1, c.y - .085, .01, .006), 5.); }
      return m; }
    float relief(vec3 p, vec3 n, float id){ if (id == 2.) return .01 * weave(vec2(p.x * 10., atan(p.y - .98, p.z + .64) * 2.4)); if (id != 0.) return 0.; bool side = p.x < -1.3 && p.y > .62; vec2 q = side ? p.zy : p.xy; if (n.y > .7) q = p.xz; if (n.x > .7) q = p.zy; return .0045 * sin((q.y + .03 * sin(q.x * 2.)) * 62. + 3. * noise(vec3(q.x * 1.6, q.y * 5., 2.))); }
    float paint(vec3 p, vec3 n, float id){ return id; } vec4 lamp(vec3 p, vec3 n){ return vec4(0); }` },
};
