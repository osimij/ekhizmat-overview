/* eKhizmat custom icons — pack 3, sculpted gouache two-tone.
   Designed from the ground up with the organic silhouette craft of the
   curved car reference and the warm, tactile two-tone gouache style of
   the dining / percent / shop reference:
     - Hand-crafted smooth Bézier silhouettes with optical warmth and poise
       (no raw boxes, no skinny strokes, no post-process blurring).
     - Curated gouache palette anchored directly on the reference swatches
       (cornflower blue #517cb6/#a9c4e1, leaf green #3daa4a/#94d090,
       warm coral #fa5d4e/#fcb5aa), with semantic colours per subject.
     - 2–4 bold, immediately legible forms per 24×24 icon:
         b  main rich gouache tone (currentColor)
         k  airy pastel partner tone (--icon-key)
         w  crisp paper detail (--icon-paper, #fff in light, panel in dark)

   Build: node ekhizmat-icons/build.mjs  →  v3/svg/*.svg, v3/sprite.svg */

const f = n => +(+n).toFixed(2);

/* ---------- curated gouache palette (light & dark) ---------- */
export const PALETTE3 = {
  light: {
    blue:   ['#517cb6', '#a9c4e1'], // reference shop blue
    navy:   ['#28529e', '#a2c7f6'], // Passport pairs match the Offset cover and its 78% back sheet on each panel.
    green:  ['#3daa4a', '#94d090'], // reference dining green
    coral:  ['#fa5d4e', '#fcb5aa'], // reference percent coral
    rose:   ['#eb566e', '#f9b3be'], // the middle of the user's pink-to-red heart, one flat colour
    indigo: ['#5f6ec4', '#afb8ec'], // storybook periwinkle ink
    amber:  ['#e5921c', '#f9d386'], // sunny marigold gold
    violet: ['#8a65be', '#cbb8e9'], // soft judicial amethyst
    teal:   ['#29a094', '#90d8d0'], // fresh official seafoam
    cyan:   ['#2e9ac7', '#94d2ec'], // highway sky azure
    terra:  ['#dc7244', '#f4b596'], // sunbaked roof terracotta
    pink:   ['#dc5c96', '#f5aecb'], // festive berry-rose
    steel:  ['#5b7796', '#aebfd4'], // architectural civic slate-blue
    slate:  ['#447c94', '#9ec5d5'], // official spruce-cerulean
    sky:    ['#3b89e8', '#a6cefc'], // bright daylight sky blue
    emerald:['#2c854e', '#8ec9a4'], // deep treasury emerald green
    olive:  ['#6da147', '#b4d799'], // fresh laurel sage
    gray:   ['#7c838e', '#c1c6cf'], // warm pebble neutral
    umber:  ['#96694c', '#dcbfa6'], // bare earth
    toffee: ['#b06c35', '#f0cda9'], // a cow's coat and cream
  },
  dark: {
    blue:   ['#84b4ee', '#4a71a3'],
    navy:   ['#86aeff', '#355080'],
    green:  ['#74d680', '#3d8247'],
    coral:  ['#ff887c', '#b8534a'],
    rose:   ['#ff7d90', '#a84a5a'],
    indigo: ['#94a1f4', '#5763ad'],
    amber:  ['#f7c062', '#ad7a28'],
    violet: ['#bb9ceb', '#70559e'],
    teal:   ['#64cfc4', '#2e7c75'],
    cyan:   ['#6bc8ef', '#327a9c'],
    terra:  ['#f29d77', '#aa5c3c'],
    pink:   ['#f28cba', '#a64b75'],
    steel:  ['#92aecf', '#536b87'],
    slate:  ['#7cb6cf', '#417187'],
    sky:    ['#74b4ff', '#3165a8'],
    emerald:['#63ca88', '#25663e'],
    olive:  ['#9dcf7a', '#5b853e'],
    gray:   ['#acb3bd', '#6d737e'],
    umber:  ['#d0a488', '#7c5a44'],
    toffee: ['#e5a877', '#86552f'],
  },
};

/* ---------- clean sculptural geometry helpers ---------- */
const C = (cx, cy, r) =>
  `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;

const E = (cx, cy, rx, ry, deg = 0) => {
  const rad = deg * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
  const dx = rx * ca, dy = rx * sa;
  return `M${f(cx - dx)} ${f(cy - dy)}a${f(rx)} ${f(ry)} ${f(deg)} 1 0 ${f(2 * dx)} ${f(2 * dy)}a${f(rx)} ${f(ry)} ${f(deg)} 1 0 ${f(-2 * dx)} ${f(-2 * dy)}z`;
};

const R = (x, y, w, h, r = 0) => R4(x, y, w, h, r, r, r, r);

const R4 = (x, y, w, h, tl, tr, br, bl) => {
  const clamp = v => Math.max(0, Math.min(v, w / 2, h / 2));
  tl = clamp(tl); tr = clamp(tr); br = clamp(br); bl = clamp(bl);
  const seg = (rx, dx, dy) => rx ? `a${f(rx)} ${f(rx)} 0 0 1 ${f(dx)} ${f(dy)}` : '';
  return `M${f(x + tl)} ${f(y)}h${f(w - tl - tr)}${seg(tr, tr, tr)}v${f(h - tr - br)}${seg(br, -br, br)}h${f(-(w - br - bl))}${seg(bl, -bl, -bl)}v${f(-(h - bl - tl))}${seg(tl, tl, -tl)}z`;
};

/* smooth round-ended capsule between two points */
const pill = (x1, y1, x2, y2, t) => {
  const L = Math.hypot(x2 - x1, y2 - y1), h = t / 2;
  const nx = -(y2 - y1) / L * h, ny = (x2 - x1) / L * h;
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A${f(h)} ${f(h)} 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A${f(h)} ${f(h)} 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}z`;
};

/* silky sinusoidal undulating badge (Image 2's coral % rosette — zero pinched cusps) */
const waveSeal = (cx, cy, rOuter, rInner, lobes = 8, phaseDeg = -90) => {
  const N = lobes * 2;
  const dth = Math.PI / lobes;
  const k = 0.37;
  const ph = phaseDeg * Math.PI / 180;
  const pt = i => {
    const a = ph + i * dth;
    const r = i % 2 === 0 ? rOuter : rInner;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), -Math.sin(a), Math.cos(a), r];
  };
  const p0 = pt(0);
  let d = `M${f(p0[0])} ${f(p0[1])}`;
  for (let i = 0; i < N; i++) {
    const a = pt(i), b = pt((i + 1) % N);
    const l1 = k * a[4] * dth, l2 = k * b[4] * dth;
    d += `C${f(a[0] + a[2] * l1)} ${f(a[1] + a[3] * l1)} ${f(b[0] - b[2] * l2)} ${f(b[1] - b[3] * l2)} ${f(b[0])} ${f(b[1])}`;
  }
  return d + 'z';
};

/* softly rounded 8-pointed brand star (same two-square star as packs 1 & 2, sculpted for pack 3) */
const star8Soft = (cx, cy, Rr) => {
  const ri = Rr * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? ri : Rr;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let d = '';
  for (let i = 0; i < 16; i++) {
    const prev = pts[(i + 15) % 16], cur = pts[i], next = pts[(i + 1) % 16];
    const t = i % 2 === 0 ? 0.34 : 0.25;
    const a = mix(cur, prev, t), b = mix(cur, next, t);
    d += (i === 0 ? `M${f(a[0])} ${f(a[1])}` : `L${f(a[0])} ${f(a[1])}`) +
      `Q${f(cur[0])} ${f(cur[1])} ${f(b[0])} ${f(b[1])}`;
  }
  return d + 'z';
};

/* soft 5-pointed celebratory star (for the golden trophy cup) */
const star5 = (cx, cy, rOut, rIn) => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? rOut : rIn;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  let d = '';
  for (let i = 0; i < 10; i++) {
    const prev = pts[(i + 9) % 10], cur = pts[i], next = pts[(i + 1) % 10];
    const t = i % 2 === 0 ? 0.24 : 0.2;
    const a = mix(cur, prev, t), b = mix(cur, next, t);
    d += (i === 0 ? `M${f(a[0])} ${f(a[1])}` : `L${f(a[0])} ${f(a[1])}`) +
      `Q${f(cur[0])} ${f(cur[1])} ${f(b[0])} ${f(b[1])}`;
  }
  return d + 'z';
};

/* helper to emit layered paths in painting order */
const B = (...d) => `<path class="b" d="${d.join('')}"/>`;
const K = (...d) => `<path class="k" d="${d.join('')}"/>`;
const W = (...d) => `<path class="w" d="${d.join('')}"/>`;

/* One toolbox for every new icon: shapes.mjs re-exports these with a few more. */
export { f, C, E, R, R4, pill, waveSeal, star8Soft, star5, B, K, W };

/* The gallery and downloads still get one flat drawing. The app sprite also
   exposes its parts for animation, in this same paint order. */
function layered(layers) {
  return { layers, svg: Object.values(layers).join('') };
}

/* ---------- bespoke sculptural shapes ---------- */

/* Image 1 right-hand car — faithful organic dome roof, curved hood smile,
   plump round side-mirror ears, tilted oval headlamps, and sturdy planted wheels */
const CAR3_BODY =
  'M4.9 9.55L5.78 5.9C6.08 4.75 6.95 4.2 8.25 4.05Q12 3.6 15.75 4.05C17.05 4.2 17.92 4.75 18.22 5.9L19.1 9.55' +
  'C20.72 10.3 21.48 11.95 21.48 14.35V18.75C21.48 19.55 20.88 20.1 20.08 20.1H18.88C18.08 20.1 17.48 19.55 17.48 18.75V17.45' +
  'H6.52V18.75C6.52 19.55 5.92 20.1 5.12 20.1H3.92C3.12 20.1 2.52 19.55 2.52 18.75V14.35C2.52 11.95 3.28 10.3 4.9 9.55z';
const CAR3_GLASS =
  'M6.45 9.55L7.18 6.32C7.34 5.74 7.78 5.45 8.5 5.36Q12 4.94 15.5 5.36C16.22 5.45 16.66 5.74 16.82 6.32L17.55 9.55' +
  'Q12 8.38 6.45 9.55z';
const CAR3_MIRRORS = E(3.05, 8.88, 1.18, 1.05, -10) + E(20.95, 8.88, 1.18, 1.05, 10);

/* Apple SF Symbols heart.fill silhouette from heart.svg, scaled cleanly to 24×24 */
const SF_HEART =
  'M2.3 9.08C2.3 13.25 5.78 17.33 11.29 20.85C11.5 20.98 11.8 21.12 12 21.12C12.21 21.12 12.5 20.98 12.71 20.85' +
  'C18.21 17.33 21.7 13.25 21.7 9.08C21.7 5.63 19.33 3.18 16.16 3.18C14.35 3.18 12.88 4.04 12 5.37' +
  'C11.13 4.05 9.65 3.18 7.84 3.18C4.67 3.18 2.3 5.63 2.3 9.08z';

/* Image 2 exact 4-scallop puffy awning — four identical plush half-circle scallops */
const SHOP_AWNING =
  'M4.8 6.85H19.2C20.0 6.85 20.62 7.28 20.98 7.98L21.85 9.75C21.95 9.98 22.0 10.22 22.0 10.48' +
  'A2.5 2.5 0 0 1 17.0 10.48A2.5 2.5 0 0 1 12.0 10.48A2.5 2.5 0 0 1 7.0 10.48A2.5 2.5 0 0 1 2.0 10.48' +
  'C2.0 10.22 2.05 9.98 2.15 9.75L3.02 7.98C3.38 7.28 4.0 6.85 4.8 6.85z';

/* Sculpted fiscal receipt with 3 equal, silky waves along the bottom edge (x = 3.4..18.2, center = 10.8) */
const TAX_RECEIPT =
  'M6.0 3.7H15.6C17.15 3.7 18.2 4.75 18.2 6.3V19.6' +
  'C18.2 20.68 17.05 21.32 16.12 20.8C15.42 20.42 14.88 19.65 14.1 19.65' +
  'C13.32 19.65 12.78 20.42 12.08 20.8C11.28 21.24 10.32 21.24 9.52 20.8' +
  'C8.82 20.42 8.28 19.65 7.5 19.65C6.72 19.65 6.18 20.42 5.48 20.8' +
  'C4.55 21.32 3.4 20.68 3.4 19.6V6.3C3.4 4.75 4.45 3.7 6.0 3.7z';

/* Plump Image-2 style % with hollow O-rings and rounded diagonal slash, centered at (10.8, 12.0) */
const TAX_PERCENT =
  pill(8.15, 14.85, 13.45, 9.15, 1.85) +
  C(8.5, 9.55, 1.82) + C(8.5, 9.55, 0.72) +
  C(13.1, 14.45, 1.82) + C(13.1, 14.45, 0.72);

/* ---------- the 20 icons ---------- */
export const ICONS3 = {
  'cat-passport': {
    ru: 'Документы и паспорт',
    hue: 'navy',
    why: 'Deep midnight navy — official passport cover and civic trust.',
    draws: 'A tactile passport booklet with peeking pages and the state rosette',
    ...layered({
      pages: K(R4(8.4, 3.55, 12.1, 17.65, 1.6, 3.0, 3.0, 1.6)),
      cover: B(R4(3.5, 2.55, 14.7, 18.65, 1.65, 3.0, 3.0, 1.65)) +
        K(waveSeal(10.85, 9.7, 4.05, 3.4, 8)) +
        W(C(10.85, 9.7, 1.42), R(7.45, 15.85, 6.8, 1.85, 0.92)),
    }),
  },

  'cat-family': {
    ru: 'Семья и дети',
    hue: 'sky',
    why: 'Bright sky blue — openness, warmth, and family care.',
    draws: 'A larger figure on the left with a smaller figure nestled behind on the right',
    ...layered({
      /* bigger person in front on the left */
      left: B(C(8.05, 8.35, 2.95)),
      shoulders: B('M8.05 12.75C4.35 12.75 2.0 14.92 2.0 17.38C2.0 18.1 2.5 18.55 3.25 18.55H12.85C13.6 18.55 14.1 18.1 14.1 17.38C14.1 14.92 11.75 12.75 8.05 12.75z'),
      /* smaller person on the right (tucked behind with a uniform curved cutout division) */
      right: K(C(16.6, 9.12, 2.42)),
      partner: K('M16.6 12.95C15.48 12.95 14.45 13.2 13.58 13.68C14.76 14.8 15.3 16.08 15.26 17.42C15.24 17.88 15.15 18.26 14.98 18.55H20.8C21.52 18.55 22.0 18.1 22.0 17.38C22.0 15.0 19.82 12.95 16.6 12.95z'),
    }),
  },

  'cat-edu': {
    ru: 'Образование',
    hue: 'indigo',
    why: 'Storybook periwinkle ink — curiosity, focus, and study.',
    draws: 'An open curved book with a ribbon bookmark',
    svg:
      /* left curved page */
      B('M11.45 6.8C9.85 5.25 7.25 4.45 4.55 4.65C3.25 4.75 2.45 5.6 2.45 6.9V16.7C2.45 17.9 3.35 18.78 4.55 18.72C7.3 18.58 9.75 19.12 11.3 20.18C11.4 20.25 11.45 20.15 11.45 20.0V6.8z') +
      /* right curved page */
      K('M12.55 6.8C14.15 5.25 16.75 4.45 19.45 4.65C20.75 4.75 21.55 5.6 21.55 6.9V16.7C21.55 17.9 20.65 18.78 19.45 18.72C16.7 18.58 14.25 19.12 12.7 20.18C12.6 20.25 12.55 20.15 12.55 20.0V6.8z') +
      /* silk ribbon bookmark tucked gracefully over the right page top */
      B('M15.1 4.95C15.1 4.45 15.5 4.1 16.0 4.1H17.55C18.05 4.1 18.45 4.45 18.45 4.95V12.45C18.45 12.95 17.88 13.22 17.48 12.92L16.78 12.38L16.08 12.92C15.68 13.22 15.1 12.95 15.1 12.45V4.95z'),
  },

  'cat-health': {
    ru: 'Здоровье',
    hue: 'rose',
    why: 'Warm blush rose — care, heartbeat, and vitality.',
    draws: 'A full sculpted heart with a compact medical plus inside',
    ...layered({
      heart: B(SF_HEART),
      /* compact single-loop rounded plus centered optically in the heart (12, 11.45) */
      cross: W('M11.9 8.35H12.1C12.66 8.35 13.0 8.69 13.0 9.25V10.17C13.0 10.35 13.1 10.45 13.28 10.45H14.2C14.76 10.45 15.1 10.79 15.1 11.35V11.55C15.1 12.11 14.76 12.45 14.2 12.45H13.28C13.1 12.45 13.0 12.55 13.0 12.73V13.65C13.0 14.21 12.66 14.55 12.1 14.55H11.9C11.34 14.55 11.0 14.21 11.0 13.65V12.73C11.0 12.55 10.9 12.45 10.72 12.45H9.8C9.24 12.45 8.9 12.11 8.9 11.55V11.35C8.9 10.79 9.24 10.45 9.8 10.45H10.72C10.9 10.45 11.0 10.35 11.0 10.17V9.25C11.0 8.69 11.34 8.35 11.9 8.35z'),
    }),
  },

  'cat-tax': {
    ru: 'Налоги и штрафы',
    hue: 'emerald',
    why: 'Deep treasury emerald — finance, receipts, and clarity.',
    draws: 'A scalloped fiscal receipt carrying a bold percent sign',
    ...layered({
      /* companion receipt slip peeking warmly behind on top-right */
      slip: K(R4(7.6, 2.45, 13.0, 14.6, 2.4, 2.75, 2.4, 2.4)),
      receipt: B(TAX_RECEIPT),
      percent: W(TAX_PERCENT),
    }),
  },

  'cat-justice': {
    ru: 'Юстиция и нотариат',
    hue: 'violet',
    why: 'Soft judicial amethyst — impartiality, dignity, and law.',
    draws: 'Balanced sculpted scales crowned with a soft finial',
    ...layered({
      /* crowning orb with crisp breathing room */
      stand: K(C(12, 3.85, 1.75)) +
      /* sturdy central column + softly filleted pedestal base */
      B('M10.9 7.2H13.1L13.4 17.75C13.45 18.42 13.95 18.85 14.62 18.85H16.45C17.25 18.85 17.85 19.4 17.85 20.1C17.85 20.8 17.25 21.3 16.45 21.3H7.55C6.75 21.3 6.15 20.8 6.15 20.1C6.15 19.4 6.75 18.85 7.55 18.85H9.38C10.05 18.85 10.55 18.42 10.6 17.75L10.9 7.2z'),
      /* clean single-piece sculpted V-yoke hangers (zero knobby caps!) */
      left: B('M5.3 7.95L8.05 14.1H6.62L5.3 10.75L3.98 14.1H2.55L5.3 7.95z'),
      right: B('M18.7 7.95L21.45 14.1H20.02L18.7 10.75L17.38 14.1H15.95L18.7 7.95z'),
      /* gently bowed thick balance beam sitting cleanly over the yokes */
      beam: B('M4.3 7.45C7.1 7.35 9.6 6.35 12 6.35C14.4 6.35 16.9 7.35 19.7 7.45C20.32 7.48 20.78 7.95 20.75 8.58C20.72 9.18 20.22 9.62 19.6 9.6C16.55 9.48 14.1 8.52 12 8.52C9.9 8.52 7.45 9.48 4.4 9.6C3.78 9.62 3.28 9.18 3.25 8.58C3.22 7.95 3.68 7.48 4.3 7.45z'),
      /* two plush curved balance bowls */
      leftPan: K('M2.8 13.45H7.8C8.36 13.45 8.76 13.98 8.62 14.54C8.18 16.28 6.86 17.4 5.3 17.4C3.74 17.4 2.42 16.28 1.98 14.54C1.84 13.98 2.24 13.45 2.8 13.45z'),
      rightPan: K('M16.2 13.45H21.2C21.76 13.45 22.16 13.98 22.02 14.54C21.58 16.28 20.26 17.4 18.7 17.4C17.14 17.4 15.82 16.28 15.38 14.54C15.24 13.98 15.64 13.45 16.2 13.45z'),
    }),
  },

  'cat-cert': {
    ru: 'Справки',
    hue: 'teal',
    why: 'Fresh seafoam teal — verified, stamped, and in order.',
    draws: 'An official sheet with a folded corner and undulating seal',
    ...layered({
      /* rounded document sheet with exact flush dog-ear seam */
      paper: B('M5.65 2.45H12.25L16.85 7.05V18.35C16.85 19.75 15.75 20.85 14.35 20.85H5.65C4.25 20.85 3.15 19.75 3.15 18.35V4.95C3.15 3.55 4.25 2.45 5.65 2.45z') +
      /* soft rounded folded corner ear — 100% flush with sheet diagonal */
      K('M12.25 2.45L16.85 7.05H13.85C12.95 7.05 12.25 6.35 12.25 5.45V2.45z'),
      /* clean inscription bars */
      line: W(R(5.65, 8.9, 7.6, 1.85, 0.92)),
      sign: W(R(5.65, 12.35, 5.1, 1.85, 0.92)),
      /* undulating rosette seal with crisp dark center */
      seal: K(waveSeal(16.7, 16.8, 4.95, 4.25, 8)) +
        B(C(16.7, 16.8, 1.82)),
    }),
  },

  'cat-transport': {
    ru: 'Транспорт и права',
    hue: 'cyan',
    why: 'Highway sky azure — open road and movement.',
    draws: 'A softly curved car from the front with rounded mirrors and angled headlamps',
    ...layered({
      body: B(CAR3_BODY) +
        B(CAR3_MIRRORS),
      glass: K(CAR3_GLASS),
      lampL: W(E(5.52, 12.22, 1.44, 1.18, -26)),
      lampR: W(E(18.48, 12.22, 1.44, 1.18, 26)),
    }),
  },

  'cat-land': {
    ru: 'Земля и недвижимость',
    hue: 'terra',
    why: 'Sunbaked terracotta — clay roof tiles, brick, and hearth.',
    draws: 'A cozy house with a warm arched door beside a cypress on its plot',
    ...layered({
      /* full gable house wall — rises cleanly into the roof peak (zero hollow gap!) */
      house: B('M3.25 10.35L9.35 5.05L15.45 10.35V18.65C15.45 19.75 14.55 20.65 13.45 20.65H5.25C4.15 20.65 3.25 19.75 3.25 18.65V10.35z') +
      /* plush overhanging pitched roof with rounded eaves */
      K('M8.3 3.7C8.9 3.16 9.8 3.16 10.4 3.7L16.65 9.25C17.32 9.85 17.38 10.88 16.78 11.55C16.18 12.22 15.15 12.28 14.48 11.68L9.35 7.12L4.22 11.68C3.55 12.28 2.52 12.22 1.92 11.55C1.32 10.88 1.38 9.85 2.05 9.25L8.3 3.7z'),
      /* cozy rounded doorway & window */
      door: W(R4(5.1, 14.35, 3.6, 6.3, 1.8, 1.8, 0, 0)),
      window: W(R(10.35, 14.25, 3.3, 3.15, 0.95)),
      /* sculpted cypress tree beside the house — softly rounded crown & clean breathing room */
      tree: B(R(18.88, 14.95, 1.65, 5.7, 0.82)) +
        K('M19.05 6.75C19.35 6.22 20.05 6.22 20.35 6.75C21.65 8.9 22.25 11.1 22.25 13.1C22.25 14.72 21.14 15.95 19.7 15.95C18.26 15.95 17.15 14.72 17.15 13.1C17.15 11.1 17.75 8.9 19.05 6.75z'),
    }),
  },

  'cat-culture': {
    ru: 'Культура и спорт',
    hue: 'amber',
    why: 'Sunny marigold gold — celebration, spotlight, and triumph.',
    draws: 'A sculpted golden trophy cup with curved handles and a star',
    svg:
      /* plush curved side handles */
      K('M6.35 5.15H4.4C3.1 5.15 2.18 6.18 2.34 7.48C2.65 10.22 4.48 12.28 7.15 12.82L7.62 10.85C5.9 10.48 4.72 9.25 4.42 7.25H6.35V5.15z') +
      K('M17.65 5.15H19.6C20.9 5.15 21.82 6.18 21.66 7.48C21.35 10.22 19.52 12.28 16.85 12.82L16.38 10.85C18.1 10.48 19.28 9.25 19.58 7.25H17.65V5.15z') +
      /* pedestal stem */
      K(R(10.55, 14.55, 2.9, 4.15, 0.7)) +
      /* sculpted trophy chalice */
      B('M7.15 3.45H16.85C17.82 3.45 18.58 4.25 18.52 5.22L18.28 8.95C18.02 12.88 15.48 15.45 12.0 15.45C8.52 15.45 5.98 12.88 5.72 8.95L5.48 5.22C5.42 4.25 6.18 3.45 7.15 3.45z') +
      /* plump grounded pedestal base */
      B('M7.55 17.85H16.45C17.38 17.85 18.1 18.55 18.1 19.45C18.1 20.32 17.38 20.95 16.45 20.95H7.55C6.62 20.95 5.9 20.32 5.9 19.45C5.9 18.55 6.62 17.85 7.55 17.85z') +
      /* warm celebratory star emblem */
      W(star5(12, 8.95, 3.15, 1.48)),
  },

  'cat-gov': {
    ru: 'Ведомства',
    hue: 'steel',
    why: 'Architectural civic slate-blue — steady, institutional, and balanced.',
    draws: 'The domed Palace of the Nation over three broad arches',
    svg:
      /* refined sculpted finial spire with softly rounded tip */
      B('M11.68 2.75C11.82 2.4 12.18 2.4 12.32 2.75C12.68 3.45 12.85 4.25 12.85 5.25H11.15C11.15 4.25 11.32 3.45 11.68 2.75z') +
      /* generous classical dome */
      K('M6.6 10.6C6.6 7.35 9.0 4.95 12 4.95C15.0 4.95 17.4 7.35 17.4 10.6z') +
      /* stately facade */
      B(R4(3.45, 11.2, 17.1, 8.85, 0.6, 0.6, 0.8, 0.8)) +
      /* sleek soft cornice roof bar */
      K(R(2.55, 9.95, 18.9, 2.0, 1.0)) +
      /* three broad airy white arches */
      W(R4(5.15, 13.45, 3.0, 5.75, 1.5, 1.5, 0, 0),
        R4(10.5, 13.45, 3.0, 5.75, 1.5, 1.5, 0, 0),
        R4(15.85, 13.45, 3.0, 5.75, 1.5, 1.5, 0, 0)) +
      /* grounded base plinth */
      B(R(2.35, 19.0, 19.3, 2.3, 1.15)),
  },

  'cat-other': {
    ru: 'Другие услуги',
    hue: 'gray',
    why: 'Warm pebble neutral — calm and unobtrusive for everything else.',
    draws: 'Three soft pebbles and the eight-pointed brand star',
    svg:
      B(R(2.75, 2.75, 8.0, 8.0, 2.75)) +
      K(R(13.25, 2.75, 8.0, 8.0, 2.75), R(2.75, 13.25, 8.0, 8.0, 2.75)) +
      B(star8Soft(17.25, 17.25, 4.75)),
  },

  'cat-license': {
    ru: 'Лицензии',
    hue: 'slate',
    why: 'Official spruce-cerulean — regulated authority and approval.',
    draws: 'A rounded permit card with a pinned ribbon medallion',
    ...layered({
      /* flowing dark ribbon tails emerging cleanly beneath the medallion */
      ribbon: B('M14.35 15.1H19.05V20.85C19.05 21.48 18.38 21.85 17.88 21.5L16.7 20.68L15.52 21.5C15.02 21.85 14.35 21.48 14.35 20.85V15.1z'),
      /* permit card */
      card: B(R(2.4, 3.55, 19.2, 13.1, 2.75)),
      /* inscription bars */
      text: W(R(5.1, 6.85, 7.6, 1.9, 0.95), R(5.1, 10.55, 4.9, 1.9, 0.95)),
      /* light medallion seal contrasting crisply over card & ribbon */
      medal: K(C(16.7, 13.95, 3.85)) +
        B(C(16.7, 13.95, 1.68)),
    }),
  },

  'cat-accred': {
    ru: 'Аккредитация',
    hue: 'olive',
    why: 'Fresh laurel sage — earned distinction and verified merit.',
    draws: 'An undulating laurel rosette framing a checked medallion',
    svg:
      K(waveSeal(12, 12, 10.05, 8.55, 8)) +
      B(C(12, 12, 6.85)) +
      W(pill(8.8, 12.15, 11.15, 14.5, 2.05)) +
      W(pill(11.15, 14.5, 15.45, 9.65, 2.05)),
  },

  'baby': {
    ru: 'Рождение ребёнка',
    hue: 'coral',
    why: 'Warm joyful coral — new life, warmth, and welcome.',
    draws: 'A rounded baby carriage with a folding sun canopy',
    svg:
      /* gracefully curved push handle tucked cleanly behind the canopy & basket */
      B('M16.9 10.15C18.35 9.75 19.2 8.85 19.72 7.42C19.92 6.84 20.55 6.54 21.13 6.74C21.71 6.94 22.01 7.56 21.81 8.14C21.08 10.22 19.85 11.68 17.65 12.25z') +
      /* cozy quarter-dome folding sun canopy */
      K('M11.65 10.9V5.15C11.65 4.42 12.28 3.88 13.0 3.98C16.3 4.45 18.68 7.25 18.75 10.9z') +
      /* plump rounded pram basket */
      B('M3.2 11.2C3.2 10.48 3.78 9.9 4.5 9.9H17.65C18.38 9.9 18.95 10.48 18.95 11.2C18.95 15.1 16.05 17.35 11.08 17.35C6.1 17.35 3.2 15.1 3.2 11.2z') +
      /* two sturdy grounded wheels tucked cleanly under the basket */
      B(C(7.35, 18.35, 2.35), C(15.35, 18.35, 2.35)) +
      W(C(7.35, 18.35, 0.9), C(15.35, 18.35, 0.9)),
  },

  'rings': {
    ru: 'Свадьба',
    hue: 'pink',
    why: 'Festive berry-rose — romance and celebration.',
    draws: 'Two chunky interlocked wedding rings crowned with a gem',
    svg:
      /* left rich ring */
      B(C(8.35, 14.55, 5.65), C(8.35, 14.55, 3.05)) +
      /* right blush ring */
      K(C(15.65, 14.55, 5.65), C(15.65, 14.55, 3.05)) +
      /* true interlocking: left ring passes cleanly OVER right ring at the lower crossing */
      B('M13.94 15.34A5.65 5.65 0 0 1 11.18 19.44L9.88 17.19A3.05 3.05 0 0 0 11.37 14.97z') +
      /* compact sculpted diamond crown atop the right ring */
      B('M13.5 4.25C13.82 3.72 14.32 3.4 14.92 3.4H16.38C16.98 3.4 17.48 3.72 17.8 4.25L18.55 5.5C18.82 5.95 18.78 6.52 18.42 6.92L16.28 9.35C15.94 9.75 15.36 9.75 15.02 9.35L12.88 6.92C12.52 6.52 12.48 5.95 12.75 5.5L13.5 4.25z') +
      /* soft rounded facet sparkle */
      W('M15.32 4.88C15.5 4.68 15.8 4.68 15.98 4.88L16.48 5.45C16.62 5.62 16.64 5.86 16.52 6.05L15.95 6.88C15.8 7.1 15.5 7.1 15.35 6.88L14.78 6.05C14.66 5.86 14.68 5.62 14.82 5.45L15.32 4.88z'),
  },

  'move': {
    ru: 'Переезд',
    hue: 'teal',
    why: 'Fresh teal — a clean new start and smooth journey.',
    draws: 'A softly curved moving van with a packed cargo box',
    svg:
      /* plump rounded cargo box with carved semicircular wheel-well arch (cx = 7.3) */
      K('M4.75 5.2H12.3C13.45 5.2 14.4 6.15 14.4 7.3V16.85H10.38A3.15 3.15 0 0 0 4.22 16.85H3.5C2.78 16.85 2.2 16.28 2.2 15.55V7.75C2.2 6.35 3.35 5.2 4.75 5.2z') +
      /* packing-tape seal tab on the cargo box */
      B(R4(6.95, 5.2, 2.7, 3.15, 0, 0, 0.95, 0.95)) +
      /* friendly sculpted truck cab with carved wheel-well arch (cx = 17.1) and rounded front bumper */
      B('M13.85 8.15C13.85 7.45 14.42 6.9 15.12 6.9H17.3C18.48 6.9 19.42 7.55 19.92 8.6L21.35 11.45C21.65 12.08 21.85 12.75 21.85 13.45V15.45C21.85 16.22 21.22 16.85 20.45 16.85H20.18A3.15 3.15 0 0 0 14.02 16.85H13.85V8.15z') +
      /* lower chassis sill spanning cleanly between wheel wells */
      B(R(10.18, 15.3, 4.05, 1.55, 0.35)) +
      /* warm cab windshield window */
      W('M15.7 8.85H17.3C17.9 8.85 18.38 9.18 18.64 9.7L19.52 11.55C19.68 11.9 19.44 12.3 19.04 12.3H15.7C15.28 12.3 14.95 11.95 14.95 11.52V9.6C14.95 9.18 15.28 8.85 15.7 8.85z') +
      /* two sturdy grounded wheels with crisp white hubs */
      B(C(7.3, 17.45, 2.42), C(17.1, 17.45, 2.42)) +
      W(C(7.3, 17.45, 0.92), C(17.1, 17.45, 0.92)),
  },

  'job': {
    ru: 'Поиск работы',
    hue: 'indigo',
    why: 'Composed periwinkle indigo — capability, craft, and career.',
    draws: 'A sculpted briefcase with a soft curved lid flap and clasp',
    svg:
      /* soft arched top handle */
      B('M8.1 7.85V6.45C8.1 4.65 9.52 3.35 11.3 3.35H12.7C14.48 3.35 15.9 4.65 15.9 6.45V7.85H13.85V6.45C13.85 5.8 13.35 5.35 12.7 5.35H11.3C10.65 5.35 10.15 5.8 10.15 6.45V7.85z') +
      /* plump rounded leather body */
      B(R(2.55, 7.5, 18.9, 13.0, 3.0)) +
      /* softly draped overhanging top lid flap */
      K('M5.55 7.3H18.45C20.15 7.3 21.45 8.6 21.45 10.3V11.55C21.45 12.55 20.72 13.38 19.72 13.55L13.15 14.65C12.4 14.78 11.6 14.78 10.85 14.65L4.28 13.55C3.28 13.38 2.55 12.55 2.55 11.55V10.3C2.55 8.6 3.85 7.3 5.55 7.3z') +
      /* bold centered buckle clasp */
      B(R(9.85, 11.65, 4.3, 4.15, 1.35)) +
      W(R(10.95, 12.7, 2.1, 2.05, 0.72)),
  },

  'retire': {
    ru: 'Выход на пенсию',
    hue: 'amber',
    why: 'Warm marigold gold — well-earned rest and the golden years.',
    draws: 'A plush sculpted armchair with tapered wooden legs',
    svg:
      /* cute tapered legs (Image 2 chair craft) */
      B('M5.8 17.2H8.0L7.45 20.15C7.35 20.68 6.88 21.05 6.35 21.05C5.75 21.05 5.32 20.5 5.42 19.9L5.8 17.2z') +
      B('M16.0 17.2H18.2L18.58 19.9C18.68 20.5 18.25 21.05 17.65 21.05C17.12 21.05 16.65 20.68 16.55 20.15L16.0 17.2z') +
      /* plush arched cushioned backrest */
      K('M5.35 7.0C5.55 4.88 7.25 3.45 9.35 3.45H14.65C16.75 3.45 18.45 4.88 18.65 7.0L19.15 13.2H4.85L5.35 7.0z') +
      /* cozy rolled armrests & deep cushioned seat */
      B('M4.55 9.6C5.72 9.6 6.65 10.52 6.65 11.7V13.15H17.35V11.7C17.35 10.52 18.28 9.6 19.45 9.6C20.62 9.6 21.55 10.52 21.55 11.7V15.55C21.55 17.15 20.25 18.45 18.65 18.45H5.35C3.75 18.45 2.45 17.15 2.45 15.55V11.7C2.45 10.52 3.38 9.6 4.55 9.6z') +
      /* crisp seat-cushion tuck highlight */
      W(R(8.5, 14.35, 7.0, 1.3, 0.65)),
  },

  'biz': {
    ru: 'Открытие бизнеса',
    hue: 'blue',
    why: 'Friendly cornflower blue — open doors and trusted trade.',
    draws: 'A cozy storefront with a puffy four-scallop awning, window, and door',
    svg:
      /* building body */
      B(R4(3.65, 10.2, 16.7, 10.2, 0.4, 0.4, 2.2, 2.2)) +
      /* soft roof fascia sign bar with crisp breath above awning */
      K(R4(5.1, 3.85, 13.8, 2.25, 1.3, 1.3, 0.45, 0.45)) +
      /* puffy 4-scallop awning */
      K(SHOP_AWNING) +
      /* cozy rounded-square window + tall grounded doorway */
      W(R(5.85, 13.9, 4.25, 3.65, 1.15), R4(13.35, 13.7, 4.35, 6.7, 1.35, 1.35, 0, 0)) +
      /* friendly little doorknob dot */
      B(C(15.85, 17.1, 0.72)),
  },
};

// The signed-out walkthrough uses two additional subjects alongside cat-passport.
// They are not service categories, so keep them out of the category packs.
export const START_ICONS = {
  'start-phone': {
    device: B(R(3, 2, 13, 20, 3.2)) +
      W(R(7.325, 3.325, 4.35, 1.35, .675), R(7.325, 19.125, 4.35, 1.35, .675)),
    bubble: K('M11.8 6.2H19q3 0 3 3v3q0 3-3 3h-5.4l-3.1 2.1q-.8.5-.8-.5v-2Q8 14 8 12V9.8q0-3.6 3.8-3.6Z'),
    dot1: W(C(11.5, 10.8, 1)),
    dot2: W(C(15, 10.8, 1)),
    dot3: W(C(18.5, 10.8, 1)),
  },
  'start-folder': {
    back: K('M2 6.7q0-3 3-3h3.3q1.4 0 2.3 1.2L12 6.5h6.5q2.7 0 2.7 2.8v8H2Z'),
    sheet: '<g transform="rotate(-6 12 12)">' + W(R(4.3, 7.5, 14.7, 9.4, 1.6)) + '</g>',
    flap: B('M4.7 10h15.2q2.7 0 2.3 2.7l-1 5.4q-.45 2.5-3.1 2.5H5.7q-2.6 0-3-2.5l-.9-5.3Q1.4 10 4.7 10Z') +
      K(R(9, 12.5, 6, 1.8, .9)),
  },
};
