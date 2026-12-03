/* eKhizmat custom icons — the drawn set (source of truth).
   Each icon is a solid silhouette with its details cut out of it, in the
   colour of its service, and one key piece in a lighter tone of that colour:
   the seal, the coin, the child, the dome.

   Grid 24×24, live area 2…22. No outlines: mass first, and a line only where
   the thing itself is a line (a chain, a post, a rocker).

   b   body, filled with currentColor            bs  the same as a stroke
   k   the key piece, filled with --icon-key     ks  the same as a stroke
   (--icon-key falls back to currentColor, and the key never touches the body:
   a paper gap always runs round it, so the icon still reads in one colour)

   hue   the service's colour (palette in build.mjs)   why   what that colour says

   The line version this replaced is kept in line.mjs.
   Build: node ekhizmat-icons/build.mjs  →  svg/*.svg, sprite.svg, index.html */
const f = n => +(+n).toFixed(2);

/* ---------- geometry ---------- */
export const C = (cx, cy, r) => `M${f(cx - r)} ${f(cy)}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0z`;
export const R = (x, y, w, h, r = 0) => {
  r = Math.min(r, w / 2, h / 2);
  return `M${f(x + r)} ${f(y)}h${f(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${f(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${f(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}v${f(-(h - 2 * r))}a${r} ${r} 0 0 1 ${r} ${-r}z`;
};
/* a round-ended bar between two points */
export const bar = (x1, y1, x2, y2, t) => {
  const L = Math.hypot(x2 - x1, y2 - y1), h = t / 2, nx = -(y2 - y1) / L * h, ny = (x2 - x1) / L * h;
  return `M${f(x1 + nx)} ${f(y1 + ny)}L${f(x2 + nx)} ${f(y2 + ny)}A${h} ${h} 0 0 0 ${f(x2 - nx)} ${f(y2 - ny)}L${f(x1 - nx)} ${f(y1 - ny)}A${h} ${h} 0 0 0 ${f(x1 + nx)} ${f(y1 + ny)}z`;
};
/* a polyline as a filled outline (mitred), for cutting a tick out of a mass */
export const line = (pts, t) => {
  const h = t / 2, n = pts.length, A = [], B = [];
  const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  for (let i = 0; i < n; i++) {
    const p = pts[i], d0 = i > 0 ? unit(pts[i - 1], p) : null, d1 = i < n - 1 ? unit(p, pts[i + 1]) : null;
    if (!d0 || !d1) {
      const d = d0 || d1, s = d0 ? 1 : -1, ex = d[0] * h * s * .5, ey = d[1] * h * s * .5;
      A.push([p[0] + ex - d[1] * h, p[1] + ey + d[0] * h]); B.push([p[0] + ex + d[1] * h, p[1] + ey - d[0] * h]);
    } else {
      let mx = -d0[1] - d1[1], my = d0[0] + d1[0]; const ml = Math.hypot(mx, my); mx /= ml; my /= ml;
      const len = Math.min(h / (mx * -d0[1] + my * d0[0]), h * 2.2);
      A.push([p[0] + mx * len, p[1] + my * len]); B.push([p[0] - mx * len, p[1] - my * len]);
    }
  }
  return 'M' + [...A, ...B.reverse()].map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'z';
};
/* a band along an arc (degrees, y down: 90 is the bottom) */
export const arc = (cx, cy, r, a0, a1, t) => {
  const P = (rr, a) => `${f(cx + rr * Math.cos(a * Math.PI / 180))} ${f(cy + rr * Math.sin(a * Math.PI / 180))}`;
  const ro = r + t / 2, ri = r - t / 2, big = a1 - a0 > 180 ? 1 : 0, h = t / 2;
  return `M${P(ro, a0)}A${ro} ${ro} 0 ${big} 1 ${P(ro, a1)}A${h} ${h} 0 0 1 ${P(ri, a1)}A${ri} ${ri} 0 ${big} 0 ${P(ri, a0)}A${h} ${h} 0 0 1 ${P(ro, a0)}z`;
};
/* the state seal: an eight-lobed rosette, the 8-fold of the brand's star and girih tile */
export const seal = (cx, cy, Rr, n = 8) => {
  const rv = Rr / 1.129, c = 2 * rv * Math.sin(Math.PI / n), rho = f(0.6 * c);
  const pt = i => { const a = Math.PI / n + i * 2 * Math.PI / n; return `${f(cx + rv * Math.cos(a))} ${f(cy + rv * Math.sin(a))}`; };
  let d = `M${pt(0)}`;
  for (let i = 1; i <= n; i++) d += `A${rho} ${rho} 0 0 1 ${pt(i % n)}`;
  return d + 'z';
};
/* the brand's eight-pointed star: two squares, one turned */
export const star8 = (cx, cy, Rr) => {
  const ri = Rr * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  return 'M' + Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? ri : Rr; return f(cx + rr * Math.cos(a)) + ' ' + f(cy + rr * Math.sin(a)); }).join('L') + 'z';
};
/* a rhombus, the coin's mark */
export const rhomb = (cx, cy, h) => `M${f(cx)} ${f(cy - h)}l${h} ${h}-${h} ${h}-${h}-${h}z`;
/* four dots in a rhombus: the small ornament from the brand illustrations */
export const four = (cx, cy, d, r) => C(cx, cy - d, r) + C(cx - d, cy, r) + C(cx + d, cy, r) + C(cx, cy + d, r);
export const heart = (cx, cy, w) => {
  const s = w / 18.5, X = x => f(cx + (x - 12) * s), Y = y => f(cy + (y - 12.15) * s);
  const P = (...a) => a.map((v, i) => i % 2 ? Y(v) : X(v)).join(' ');
  return `M${P(12, 6.1)}C${P(10.9, 4.65, 9.4, 3.75, 7.75, 3.75)}C${P(4.9, 3.75, 2.75, 6.15, 2.75, 9.15)}C${P(2.75, 13.5, 6.9, 16.95, 10.85, 20.15)}Q${P(12, 21.05, 13.15, 20.15)}C${P(17.1, 16.95, 21.25, 13.5, 21.25, 9.15)}C${P(21.25, 6.15, 19.1, 3.75, 16.25, 3.75)}C${P(14.6, 3.75, 13.1, 4.65, 12, 6.1)}z`;
};

const B = (...d) => `<path class="b" d="${d.join('')}"/>`;
const K = (...d) => `<path class="k" d="${d.join('')}"/>`;
const BS = (d, w) => `<path class="bs" stroke-width="${w}" d="${d}"/>`;
const KS = (d, w) => `<path class="ks" stroke-width="${w}" d="${d}"/>`;

export const ICONS = {
  'cat-passport': { ru: 'Документы и паспорт', hue: 'blue', draws: 'A passport with the state seal on its cover', why: 'Trust and the state itself: the colour people already tie to identity papers.', svg:
    B('M6.25 2.25H16A3.25 3.25 0 0 1 19.25 5.5v13A3.25 3.25 0 0 1 16 21.75H6.25a1.5 1.5 0 0 1-1.5-1.5V3.75a1.5 1.5 0 0 1 1.5-1.5z',
      C(12, 9.4, 4.4), R(8.9, 15.2, 6.2, 1.5, .75), R(10.2, 18, 3.6, 1.5, .75)) +
    K(seal(12, 9.4, 3.35), C(12, 9.4, 1)) },
  'cat-family': { ru: 'Семья и дети', hue: 'rose', draws: 'A parent, and the child beside them', why: 'Warmth and care, without the alarm of red.', svg:
    B(C(7.5, 6.25, 3.25), 'M2.25 19.9v-3.4a5.25 5.25 0 0 1 10.5 0v3.4a1.1 1.1 0 0 1-1.1 1.1h-8.3a1.1 1.1 0 0 1-1.1-1.1z') +
    K(C(17.6, 11.6, 2.4), 'M13.75 20v-.95a3.85 3.85 0 0 1 7.7 0V20a1 1 0 0 1-1 1h-5.7a1 1 0 0 1-1-1z') },
  'cat-edu': { ru: 'Образование', hue: 'indigo', draws: 'An open book with one illuminated page', why: 'Depth and concentration: the colour of ink.', svg:
    B('M11.35 6.1C9.6 4.9 7.3 4.25 4.6 4.25A1.85 1.85 0 0 0 2.75 6.1v10.3a1.85 1.85 0 0 0 1.85 1.85c2.7 0 5 .55 6.75 1.75z',
      bar(5.7, 8.6, 8.9, 9.25, 1.4), bar(5.7, 12, 8.9, 12.65, 1.4)) +
    B('M12.65 6.1c1.75-1.2 4.05-1.85 6.75-1.85A1.85 1.85 0 0 1 21.25 6.1v10.3a1.85 1.85 0 0 1-1.85 1.85c-2.7 0-5 .55-6.75 1.75z', C(17, 11.1, 3.15)) +
    K(star8(17, 11.1, 2.3)) },
  'cat-health': { ru: 'Здоровье', hue: 'green', draws: 'The medical cross with a heart at its centre', why: 'The pharmacy cross: safety and recovery.', svg:
    B('M8.25 4.5a2 2 0 0 1 2-2h3.5a2 2 0 0 1 2 2v3.75h3.75a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-3.75v3.75a2 2 0 0 1-2 2h-3.5a2 2 0 0 1-2-2v-3.75H4.5a2 2 0 0 1-2-2v-3.5a2 2 0 0 1 2-2h3.75z', heart(12, 12.3, 8.6)) +
    K(heart(12, 12.35, 6.2)) },
  'cat-tax': { ru: 'Налоги и штрафы', hue: 'amber', draws: 'A torn-off receipt and the percent owed', why: 'Money, and a gentle “something is due”.', svg:
    B('M6.5 2.5H14A2.5 2.5 0 0 1 16.5 5v6.6A5.7 5.7 0 0 0 13 21.05l-.6.45-2.1-1.6-2.1 1.6-2.1-1.6L4 21.5V5a2.5 2.5 0 0 1 2.5-2.5z',
      R(6.9, 6.6, 6.6, 1.5, .75), R(6.9, 10.1, 4, 1.5, .75)) +
    K(C(17.25, 17.25, 4.6), bar(15.85, 18.65, 18.65, 15.85, 1.3), C(15.6, 15.65, .9), C(18.9, 18.85, .9)) },
  'cat-justice': { ru: 'Юстиция и нотариат', hue: 'violet', draws: 'Scales, level, under a finial', why: 'Dignity and impartiality: the colour of the robe.', svg:
    K(rhomb(12, 3.6, 1.9)) + BS('M12 7.6v12.4', 2) + B(R(7, 19.75, 10, 2, 1)) +
    BS('M4.5 9q3.75 0 7.5-1.5 3.75 1.5 7.5 1.5', 1.75) +
    BS('M4.5 9.2l-1.9 5.4M4.5 9.2l1.9 5.4M19.5 9.2l-1.9 5.4M19.5 9.2l1.9 5.4', 1.1) +
    B('M1.75 14.75h5.5a2.75 2.75 0 0 1-5.5 0z', 'M16.75 14.75h5.5a2.75 2.75 0 0 1-5.5 0z') },
  'cat-cert': { ru: 'Справки', hue: 'teal', draws: 'A sheet with the seal set into its corner', why: 'Calm and routine: everything is in order.', svg:
    B('M6.5 2.5h8A2.5 2.5 0 0 1 17 5v6.3a5.7 5.7 0 0 0-3.5 10.2h-7A2.5 2.5 0 0 1 4 19V5a2.5 2.5 0 0 1 2.5-2.5z',
      R(7, 6.6, 7, 1.5, .75), R(7, 10.1, 4.5, 1.5, .75)) +
    K(seal(17, 17, 4.6), C(17, 17, 1.3)) },
  'cat-transport': { ru: 'Транспорт и права', hue: 'cyan', draws: 'A car, number plate forward', why: 'Open road and sky: movement.', svg:
    B('M7.3 4.25h9.4a2.2 2.2 0 0 1 2.1 1.55l1.3 4.2h.4a1.75 1.75 0 0 1 1.75 1.75v5a1.75 1.75 0 0 1-1.75 1.75h-17a1.75 1.75 0 0 1-1.75-1.75v-5A1.75 1.75 0 0 1 3.5 10h.4l1.3-4.2a2.2 2.2 0 0 1 2.1-1.55z',
      'M8 6.25h8a.75.75 0 0 1 .7.5l.9 3H6.4l.9-3a.75.75 0 0 1 .7-.5z', C(5.5, 14.1, 1.3), C(18.5, 14.1, 1.3), R(8.2, 12, 7.6, 4.1, 1.2)) +
    B('M4.25 18.25h3.5v2a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1z', 'M16.25 18.25h3.5v2a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1z') +
    K(R(9.15, 12.95, 5.7, 2.2, .7)) },
  'cat-land': { ru: 'Земля и недвижимость', hue: 'terra', draws: 'A house with a lit arched door, and a poplar on its land', why: 'Earth, clay and brick.', svg:
    B('M8.2 4.3a1.5 1.5 0 0 1 2.1 0l5 4.9a1.5 1.5 0 0 1 .45 1.07v9.48H11.6v-5.4q0-1.95-2.35-3.2-2.35 1.25-2.35 3.2v5.4H2.75v-9.48a1.5 1.5 0 0 1 .45-1.07z') +
    K('M7.9 19.75v-5.2q0-1.35 1.35-2.25 1.35.9 1.35 2.25v5.2z') +
    B('M19.5 4.5c1.7 2.2 2.5 4.4 2.5 6.4a2.5 2.5 0 0 1-5 0c0-2 .8-4.2 2.5-6.4z') + BS('M19.5 15.5v4.25', 1.5) + BS('M2 21.25h20', 1.5) },
  'cat-culture': { ru: 'Культура и спорт', hue: 'pink', draws: 'A theatre mask, and a medal behind it', why: 'Celebration and energy.', svg:
    B('M5.5 5h8.57A4.25 4.25 0 0 0 17 9.81V12c0 5-2.9 8.5-6.5 9.5C6.9 20.5 4 17 4 12V6.5A1.5 1.5 0 0 1 5.5 5z',
      arc(7.9, 11.6, 1.5, 205, 335, 1.3), arc(13.1, 11.6, 1.5, 205, 335, 1.3), arc(10.5, 13.3, 3.2, 28, 152, 1.4)) +
    K(C(18.25, 5.75, 3.25)) },
  'cat-gov': { ru: 'Ведомства', hue: 'steel', draws: 'The state building: a dome over pointed arches', why: 'Institutional and even-handed: it takes no side.', svg:
    K('M7.4 11a4.6 4.6 0 0 1 9.2 0z') + BS('M12 5.5V2.6', 1.25) + B('M12.6 2l3.7 1.35-3.7 1.35z') +
    B('M3 11.9h18v1.75h-1v5.85h-2v-2.75q0-1.15-1.335-1.85-1.335.7-1.335 1.85v2.75h-2v-2.75q0-1.15-1.33-1.85-1.33.7-1.33 1.85v2.75h-2v-2.75q0-1.15-1.335-1.85Q6 15.6 6 16.75v2.75H4v-5.85H3z') +
    B(R(2.25, 20.25, 19.5, 1.75, .6)) },
  'cat-other': { ru: 'Другие услуги', hue: 'gray', draws: 'Three tiles and the eight-pointed star: everything else', why: 'Neutral: it makes no claim.', svg:
    B(R(2.75, 2.75, 7.75, 7.75, 2.4), R(13.5, 2.75, 7.75, 7.75, 2.4), R(2.75, 13.5, 7.75, 7.75, 2.4)) + K(star8(17.375, 17.375, 4.75)) },
  'cat-license': { ru: 'Лицензии', hue: 'slate', draws: 'A permit, its medal hanging on a ribbon', why: 'Formal and regulated.', svg:
    B('M4.75 3h14.5a2.5 2.5 0 0 1 2.5 2.5v7.99a4.6 4.6 0 0 0-8.82 2.26H4.75a2.5 2.5 0 0 1-2.5-2.5V5.5A2.5 2.5 0 0 1 4.75 3z',
      R(5.5, 6.4, 8, 1.5, .75), R(5.5, 9.9, 4.5, 1.5, .75)) +
    K(C(17.5, 15.25, 3.5)) + K('M15.5 17.5v5l2-1.25 2 1.25v-5z') },
  'cat-accred': { ru: 'Аккредитация', hue: 'olive', draws: 'The seal itself, checked', why: 'The laurel: merit that was earned.', svg:
    B(seal(12, 12, 9.75), C(12, 12, 6.1)) + K(C(12, 12, 5), line([[9.55, 12.1], [11.3, 13.85], [14.55, 10.05]], 1.5)) },
  'baby': { ru: 'Рождение ребёнка', hue: 'rose', draws: 'A gahvora, the rocking cradle, with the baby in it', why: 'The family colour: the same care, from the first day.', svg:
    K(C(9, 7.75, 2.05)) + BS('M3 3.75h18', 1.75) + BS('M4.75 3.75V19M19.25 3.75V19', 1.75) +
    B('M4.75 10.75h14.5V13a3.75 3.75 0 0 1-3.75 3.75h-7A3.75 3.75 0 0 1 4.75 13z', four(14.75, 13.6, 1.25, .6)) +
    BS('M2.5 18.4c3.5 3.4 15.5 3.4 19 0', 1.75) },
  'rings': { ru: 'Свадьба', hue: 'pink', draws: 'Two rings, one set with a stone', why: 'Celebration.', svg:
    K('M12.75 5L14.5 2.5h2L18.25 5 15.5 8.25z') + BS(C(8.5, 15.5, 5.25), 2) + BS(C(15.5, 15.5, 5.25), 2) },
  'move': { ru: 'Переезд', hue: 'cyan', draws: 'A car with the household on its roof', why: 'Movement, as in transport.', svg:
    K(R(8, 2.5, 5.25, 4, 1.1)) + K(C(15.35, 4.6, 1.9), C(15.35, 4.6, .65)) +
    B('M3.5 18.5a1.75 1.75 0 0 1-1.75-1.75V13.5A2.25 2.25 0 0 1 4 11.25h.9L7.2 8.2a1.5 1.5 0 0 1 1.25-.7h6.3a1.5 1.5 0 0 1 1.15.53l2.7 3.22H20a2.25 2.25 0 0 1 2.25 2.25v3.25a1.75 1.75 0 0 1-1.75 1.75H20a3 3 0 0 0-6 0h-4a3 3 0 0 0-6 0z',
      'M8.55 9h2.85v2.25H6.9z', 'M12.6 9h2l1.9 2.25h-3.9z') +
    B(C(7, 18.9, 2.1), C(17, 18.9, 2.1)) },
  'job': { ru: 'Поиск работы', hue: 'blue', draws: 'A briefcase under a lens', why: 'Steady and professional.', svg:
    BS('M8 6.75V5.5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.25', 1.75) +
    B('M5 6.75h12a2.75 2.75 0 0 1 2.75 2.75v2.43a5.55 5.55 0 0 0-7.42 7.82H5A2.75 2.75 0 0 1 2.25 17V9.5A2.75 2.75 0 0 1 5 6.75z', R(9.75, 10.5, 2.5, 2.25, .6)) +
    KS(C(17, 16.75, 3.6), 1.9) + KS('M19.9 19.65l1.9 1.9', 2) },
  'retire': { ru: 'Выход на пенсию', hue: 'amber', draws: 'An elder in a toqi, and his coin', why: 'Money again, this time yours: the golden years.', svg:
    B('M6.9 6.4l.55-3a1.2 1.2 0 0 1 1.18-1h2.74a1.2 1.2 0 0 1 1.18 1l.55 3z', rhomb(10, 4.45, .9)) +
    B('M6.9 7.4h6.2v2.2c0 2.9-1.5 5.1-3.1 6-1.6-.9-3.1-3.1-3.1-6z') +
    B('M2.75 21.5A7 5 0 0 1 11.95 16.75a5.6 5.6 0 0 0 1.63 4.75z') +
    K(C(17.5, 17.5, 4.5), rhomb(17.5, 17.5, 2.1)) },
  'biz': { ru: 'Открытие бизнеса', hue: 'teal', draws: 'A bazaar stall, fruit on the counter', why: 'Fresh and growing: trade.', svg:
    BS('M4.25 11.5v6M19.75 11.5v6', 1.5) +
    B('M4.6 3.25h14.8l2.1 5.1a2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0 2.375 2.375 0 0 1-4.75 0z') +
    B(R(2.75, 17.5, 18.5, 4, 1.2), four(12, 19.5, 1, .5)) +
    K(C(8.6, 14.8, 1.6), C(12, 14.8, 1.6), C(15.4, 14.8, 1.6)) },
};
