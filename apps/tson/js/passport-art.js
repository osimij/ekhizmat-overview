/* ============================================================
   passport-art.js — страница паспорта, нарисованная кодом.

   Один рисунок на три роли, и поэтому он один:
     · документ на стекле сканера до съёмки (бумага приглушена);
     · он же под лучом сканера — бумага белеет там, где луч уже прошёл;
     · сам снимок, который отдаёт мок-сканер (mock/api.js).
   Геометрия у всех трёх общая, иначе в момент съёмки картинка прыгала бы.

   Пропорция — 125 × 88 мм, настоящая страница паспорта. Страница 1 — данные,
   фотография и машиночитаемая зона, страница 2 — штампы адресной регистрации.

   paper и ink — любые значения CSS: в разметку приходят токены, в data-URL
   снимка — уже вычисленные цвета. values — то, что напечатано в документе;
   без них строки остаются полосками: до съёмки прочитать нечего.
   ============================================================ */
const W = 250;
const H = 176;
const R = 8;   // скругление листа

export function passportArt(page, { paper, ink, values = null } = {}) {
  const fill = o => `fill="${ink}" fill-opacity="${o}"`;
  const bar = (x, y, w, h, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" ${fill(o)}/>`;
  const frame = (x, y, w, h, r, o) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${ink}" stroke-opacity="${o}"/>`;
  const text = (x, y, size, o, value, more = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" ${fill(o)} ${more}>${escape(value)}</text>`;
  /* Строка документа: тихая подпись и значение под ней. */
  const line = (x, y, w, value) => (value
    ? bar(x, y, Math.min(w * 0.4, 26), 1.8, 0.2) + text(x, y + 9.5, 7, 0.82, value)
    : bar(x, y, Math.min(w * 0.4, 26), 1.8, 0.12) + bar(x, y + 5.2, w, 3.4, 0.2));

  const v = values || {};
  const face = `
    <rect x="16" y="38" width="62" height="78" rx="5" ${fill(0.07)}/>
    <circle cx="47" cy="69" r="13" ${fill(0.24)}/>
    <path d="M21 116c1-17 11.500-27 26-27s25 10 26 27z" ${fill(0.24)}/>`;

  const mrz = v.mrz || ['P<TJK' + '<'.repeat(39), '<'.repeat(44)];
  /* Нижние углы зоны — те же, что у листа, иначе они торчат за скругление. */
  const zone = `
    <path d="M0 132h${W}v${H - 132 - R}a${R} ${R} 0 0 1-${R} ${R}h-${W - 2 * R}a${R} ${R} 0 0 1-${R}-${R}z" ${fill(0.045)}/>
    ${mrz.map((row, i) => text(16, 150 + i * 13, 8, values ? 0.72 : 0.3, row,
      `font-family="ui-monospace, Menlo, Consolas, monospace" textLength="218" lengthAdjust="spacing"`)).join('')}`;

  const data = `
    ${text(16, 24, 7.5, 0.6, 'ҶУМҲУРИИ ТОҶИКИСТОН', 'font-weight="600" letter-spacing="0.6"')}
    ${text(234, 24, 7.5, 0.6, 'ШИНОСНОМА', 'font-weight="600" letter-spacing="0.6" text-anchor="end"')}
    ${face}
    ${line(92, 40, 74, v.surname)}
    ${line(92, 60, 92, v.given)}
    ${line(92, 80, 40, v.birth)}${line(150, 80, 12, v.sex)}
    ${line(92, 100, 66, v.place)}
    ${line(188, 40, 46, v.number)}
    ${line(188, 80, 40, v.issued)}
    ${line(188, 100, 40, v.expires)}
    ${zone}`;

  /* Штамп: рамка с тремя строками и круглая печать, наехавшая на угол. */
  const stamp = (y, rows, o) => `
    ${frame(16, y, 218, 54, 5, o)}
    ${rows ? rows.map((row, i) => text(28, y + 17 + i * 13, 7, 0.82, row)).join('')
      : bar(28, y + 13, 96, 3.4, 0.2) + bar(28, y + 26, 128, 3.4, 0.2) + bar(28, y + 39, 70, 3.4, 0.2)}
    <circle cx="204" cy="${y + 27}" r="18" fill="none" stroke="${ink}" stroke-opacity="${o}"/>
    <circle cx="204" cy="${y + 27}" r="12.500" fill="none" stroke="${ink}" stroke-opacity="${o * 0.7}"/>`;
  const address = `
    ${text(16, 24, 7.5, 0.6, 'ҚАЙДИ СУРОҒА', 'font-weight="600" letter-spacing="0.6"')}
    ${stamp(38, v.address, 0.34)}
    ${stamp(104, null, 0.16)}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="system-ui, sans-serif">
    <rect width="${W}" height="${H}" rx="${R}" fill="${paper}"/>
    ${page === 1 ? data : address}
  </svg>`;
}

const escape = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
