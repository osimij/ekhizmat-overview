/* eKhizmat custom icons — the drawn set (source of truth).
   Grid 24×24, live area 2…22, stroke 1.5, round caps and joins, currentColor:
   the same metrics as the utility glyphs in design-system/assets/icons.svg,
   so the two sit on one line without a seam.

   class "k" — the key shape: the one part that carries the meaning (the seal,
               the coin, the cradle). Unfilled by default; a host may fill it
               with --icon-key.
   class "s" — a solid detail, always filled with currentColor ("j" keeps its
               round-joined stroke).

   Build: node ekhizmat-icons/build.mjs  →  svg/*.svg, sprite.svg, index.html */
const f = n => +n.toFixed(2);

/* The state seal: an eight-lobed rosette (the 8-fold of the brand's star and
   girih tile). One function so every seal is the same drawing at any size. */
export function seal(cx, cy, R, n = 8) {
  const rv = R / 1.129, c = 2 * rv * Math.sin(Math.PI / n), rho = f(0.6 * c);
  const pt = i => { const a = Math.PI / n + i * 2 * Math.PI / n; return `${f(cx + rv * Math.cos(a))} ${f(cy + rv * Math.sin(a))}`; };
  let d = `M${pt(0)}`;
  for (let i = 1; i <= n; i++) d += `A${rho} ${rho} 0 0 1 ${pt(i % n)}`;
  return d + 'Z';
}
const p = (d, c) => `<path${c ? ` class="${c}"` : ''} d="${d}"/>`;
const dot = (x, y, r) => `<circle class="s" cx="${x}" cy="${y}" r="${r}"/>`;
/* a portrait sheet whose bottom-right corner gives way to a mark */
const SHEET = 'M17 10.5V5a2.5 2.5 0 0 0-2.5-2.5h-8A2.5 2.5 0 0 0 4 5v14a2.5 2.5 0 0 0 2.5 2.5h4';

export const ICONS = {
  'cat-passport': { ru: 'Документы и паспорт', hue: 'blue', draws: 'A passport booklet with the state seal on its cover', svg:
    p(seal(12, 9.25, 3.5), 'k') + dot(12, 9.25, .9) +
    p('M6.25 2.5H16a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3H6.25A1.25 1.25 0 0 1 5 20.25V3.75A1.25 1.25 0 0 1 6.25 2.5z') +
    p('M9 15.5h6M10.25 18.25h3.5') },
  'cat-family': { ru: 'Семья и дети', hue: 'rose', draws: 'A parent with a child at their side', svg:
    `<circle class="k" cx="17" cy="12.75" r="2.5"/>` + p('M12.75 20.5v-.25a4.25 4.25 0 0 1 8.5 0v.25', 'k') +
    `<circle cx="8.75" cy="7" r="3.25"/>` + p('M2.75 20.5v-.75a6 6 0 0 1 6-6c1.3 0 2.5.4 3.5 1.1') },
  'cat-edu': { ru: 'Образование', hue: 'indigo', draws: 'An open book, one page read', svg:
    p('M12 6.5C13.75 5 16.25 4.25 19.5 4.25A1.75 1.75 0 0 1 21.25 6v10.5a1.75 1.75 0 0 1-1.75 1.75c-3.25 0-5.75.5-7.5 2z', 'k') +
    p('M12 6.5C10.25 5 7.75 4.25 4.5 4.25A1.75 1.75 0 0 0 2.75 6v10.5a1.75 1.75 0 0 0 1.75 1.75c3.25 0 5.75.5 7.5 2V6.5') +
    p('M5.75 8.5c1.4.1 2.5.35 3.5.8M5.75 12c1.4.1 2.5.35 3.5.8') },
  'cat-health': { ru: 'Здоровье', hue: 'green', draws: 'A heart with its pulse', svg:
    p('M12 6.1C10.9 4.65 9.4 3.75 7.75 3.75c-2.85 0-5 2.4-5 5.4 0 4.35 4.15 7.8 8.1 11a1.8 1.8 0 0 0 2.3 0c3.95-3.2 8.1-6.65 8.1-11 0-3-2.15-5.4-5-5.4-1.65 0-3.15.9-4.25 2.35z', 'k') +
    p('M6.75 11.75h2.5L10.75 9l2.5 5.25 1.5-2.5h2.5') },
  'cat-tax': { ru: 'Налоги и штрафы', hue: 'amber', draws: 'A torn-off receipt and the percent owed', svg:
    `<circle class="k" cx="17.25" cy="17.25" r="4.5"/>` + p('M15.6 18.9l3.3-3.3') + dot(15.6, 15.75, .8) + dot(18.9, 18.75, .8) +
    p('M16.5 10.25V5A2.5 2.5 0 0 0 14 2.5H6.5A2.5 2.5 0 0 0 4 5v16.25l2.25-1.5 2.25 1.5 2-1.35') +
    p('M7.25 7.5h6M7.25 11.25h3.25') },
  'cat-justice': { ru: 'Юстиция и нотариат', hue: 'violet', draws: 'Scales, both pans level', svg:
    p('M2.25 13.75h5a2.5 2.5 0 0 1-5 0z', 'k') + p('M16.75 13.75h5a2.5 2.5 0 0 1-5 0z', 'k') +
    p('M12 3.5v16.75M8 20.5h8') + p('M4.75 7.75c2.75 0 4.75-1.5 7.25-1.5s4.5 1.5 7.25 1.5') +
    p('M2.5 13.75l2.25-6 2.25 6M17 13.75l2.25-6 2.25 6') },
  'cat-cert': { ru: 'Справки', hue: 'teal', draws: 'A sheet carrying the state seal', svg:
    p(seal(17.25, 17.25, 4.5), 'k') + dot(17.25, 17.25, 1.15) + p(SHEET) + p('M7.5 7.5h6M7.5 11.25h3.5') },
  'cat-transport': { ru: 'Транспорт и права', hue: 'slate', draws: 'A car, number plate forward', svg:
    p('M5.75 10.5L7.1 6.1a2.25 2.25 0 0 1 2.15-1.6h5.5a2.25 2.25 0 0 1 2.15 1.6l1.35 4.4z', 'k') +
    `<rect x="2.75" y="10.5" width="18.5" height="7" rx="2.5"/>` +
    p('M5.25 17.5v1.75a1 1 0 0 0 1 1H7.5a1 1 0 0 0 1-1V17.5M15.5 17.5v1.75a1 1 0 0 0 1 1h1.25a1 1 0 0 0 1-1V17.5') +
    p('M10.25 14h3.5') + dot(6.5, 14, .9) + dot(17.5, 14, .9) },
  'cat-land': { ru: 'Земля и недвижимость', hue: 'terra', draws: 'A house with an arched door, its plot and a poplar', svg:
    p('M19 5.75c1.5 1.9 2.25 3.9 2.25 5.75a2.25 2.25 0 0 1-4.5 0c0-1.85.75-3.85 2.25-5.75z', 'k') + p('M19 11.5v8.25') +
    p('M2.5 11.25l5-5.55a1.25 1.25 0 0 1 1.8 0l5 5.55') + p('M4.25 9.5v10.25M12.5 9.5v10.25') +
    p('M6.9 19.75v-3.5a1.5 1.5 0 0 1 3 0v3.5') + p('M2 19.75h20') },
  'cat-culture': { ru: 'Культура и спорт', hue: 'pink', draws: 'A theatre mask', svg:
    p('M4 4.5c2.5.9 5.2 1.25 8 1.25s5.5-.35 8-1.25V11c0 5.5-3.6 9.25-8 10.25C7.6 20.25 4 16.5 4 11z', 'k') +
    p('M7.25 10.5q1.25-1.5 2.5 0M14.25 10.5q1.25-1.5 2.5 0') + p('M8.25 14c1 1.6 2.3 2.4 3.75 2.4s2.75-.8 3.75-2.4') },
  'cat-gov': { ru: 'Ведомства', hue: 'steel', draws: 'The domed state building under its flag', svg:
    p('M7 12.25a5 5 0 0 1 10 0z', 'k') + p('M12 7.25v-4.5') + p('M12 2.75l3.5 1.35-3.5 1.35z', 's j') +
    p('M3.5 12.25h17M2.75 20.5h18.5') + p('M5 12.25v8.25M9.75 12.25v8.25M14.25 12.25v8.25M19 12.25v8.25') },
  'cat-other': { ru: 'Другие услуги', hue: 'gray', draws: 'Three tiles and a rhombus: everything else', svg:
    p('M17.25 12.75l4.5 4.5-4.5 4.5-4.5-4.5z', 'k') +
    `<rect x="3" y="3" width="7.5" height="7.5" rx="2.25"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2.25"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2.25"/>` },
  'cat-license': { ru: 'Лицензии', hue: 'cyan', draws: 'A permit with a medal on a ribbon', svg:
    `<circle class="k" cx="17.5" cy="15" r="3.5"/>` + p('M15.5 18v3.75l2-1.25 2 1.25V18') +
    p('M21.5 9.75V5.5A2.5 2.5 0 0 0 19 3H5a2.5 2.5 0 0 0-2.5 2.5V13A2.5 2.5 0 0 0 5 15.5h6.75') + p('M6 7.25h7.5M6 11h4') },
  'cat-accred': { ru: 'Аккредитация', hue: 'olive', draws: 'The seal itself, checked', svg:
    p(seal(12, 12, 9.5), 'k') + p('M8.25 12.25l2.75 2.75 4.75-5.5') },
  'baby': { ru: 'Рождение ребёнка', hue: 'rose', draws: 'A gahvora, the rocking cradle, with the baby in it', svg:
    p('M4.5 10.25h15v2.25a3.5 3.5 0 0 1-3.5 3.5H8a3.5 3.5 0 0 1-3.5-3.5z', 'k') +
    `<circle cx="8.5" cy="8.4" r="1.85"/>` + p('M3.25 4.25h17.5') + p('M4.5 4.25V19M19.5 4.25V19') +
    p('M2.5 17.75c3.5 3.5 15.5 3.5 19 0') },
  'rings': { ru: 'Свадьба', hue: 'pink', draws: 'Two rings, one set with a stone', svg:
    p('M13 5.25L14.5 3h2L18 5.25 15.5 9z', 'k') + p('M13 5.25h5') +
    `<circle cx="8.5" cy="15" r="5.75"/><circle cx="15.5" cy="15" r="5.75"/>` },
  'move': { ru: 'Переезд', hue: 'slate', draws: 'A car with the household tied to its roof', svg:
    `<rect class="k" x="7.25" y="3.75" width="5" height="4.5" rx="1"/>` + `<circle cx="14.25" cy="6.4" r="1.85"/>` +
    p('M5.25 17.75H4.5a1.75 1.75 0 0 1-1.75-1.75V13.5a2 2 0 0 1 2-2h1L8 8.25h7l3 3.25h1.25a2 2 0 0 1 2 2V16a1.75 1.75 0 0 1-1.75 1.75H19M9.25 17.75H15') +
    p('M5.75 11.5H18') + `<circle cx="7.25" cy="17.75" r="2"/><circle cx="17" cy="17.75" r="2"/>` },
  'job': { ru: 'Поиск работы', hue: 'indigo', draws: 'A briefcase under a lens', svg:
    `<circle class="k" cx="16.75" cy="16.5" r="3.75"/>` + p('M19.5 19.25l2.25 2.25') +
    p('M19.25 10.75V9.5a2.5 2.5 0 0 0-2.5-2.5H5.25a2.5 2.5 0 0 0-2.5 2.5V17a2.5 2.5 0 0 0 2.5 2.5h5.5') +
    p('M8 7V5.75a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2V7') },
  'retire': { ru: 'Выход на пенсию', hue: 'amber', draws: 'An elder in a toqi, and the coin he is owed', svg:
    `<circle class="k" cx="17.25" cy="17.25" r="4.5"/>` + p('M17.25 15.5L19 17.25 17.25 19 15.5 17.25z', 's j') +
    p('M7.6 8.25l.45-3.3a1.25 1.25 0 0 1 1.24-1.08h2.42a1.25 1.25 0 0 1 1.24 1.08l.45 3.3z', 's j') +
    p('M7.75 8.25a3.4 3.4 0 1 0 5.5 0') +
    p('M2.75 20.75v-.5a6 6 0 0 1 4.1-5.7') },
  'biz': { ru: 'Открытие бизнеса', hue: 'teal', draws: 'A market stall under its awning', svg:
    p('M4.75 3.5h14.5l2 5a2.3125 2.3125 0 0 1-4.625 0 2.3125 2.3125 0 0 1-4.625 0 2.3125 2.3125 0 0 1-4.625 0 2.3125 2.3125 0 0 1-4.625 0z', 'k') +
    p('M4.5 13.25v7.25h15v-7.25') + p('M10 20.5v-3.75h4v3.75') },
};
