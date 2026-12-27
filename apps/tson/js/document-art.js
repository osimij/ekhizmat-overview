/* ============================================================
   document-art.js — документ, нарисованный кодом.

   Один рисунок на три роли, поэтому он один:
     · документ на стекле сканера до съёмки (бумага приглушена);
     · он же за линией сканера — бумага белеет там, где линия прошла;
     · сам снимок, который отдаёт мок-сканер (mock/api.js).
   Геометрия у всех трёх общая, иначе в конце съёмки картинка прыгала бы.

   Видов три: паспорт (разворот 125 × 88 мм, passport-art.js), фотография
   3.5 × 4.5 и обычный лист A4. Рисунок показывает, ЧТО класть на стекло, —
   оператор узнаёт документ по форме раньше, чем прочтёт название.
   ============================================================ */
import { passportArt, portrait } from './passport-art.js';

/* Отношение ширины к высоте, радиус угла в долях высоты и доля места, которую
   документ занимает на стекле: фотография мельче листа и паспорта. */
export const SHAPE = {
  passport: { ratio: 250 / 176, round: 8 / 176, size: 1 },
  photo: { ratio: 35 / 45, round: 6 / 180, size: 0.74 },
  page: { ratio: 210 / 297, round: 6 / 297, size: 1 },
};

/* Рисунок для пункта чеклиста: каталог называет документ, форма следует из
   него (mock/data.js). */
export const kindOf = doc => (doc?.identity || /^passport/.test(doc?.id) ? 'passport' : doc?.id === 'photo' ? 'photo' : 'page');

export function documentArt(kind, { page = 1, paper, ink, values } = {}) {
  if (kind === 'passport') return passportArt(page, { paper, ink, values });
  return kind === 'photo' ? photoArt(paper, ink) : pageArt(paper, ink, page);
}

/* Фотография на документы: белая рамка, ровный фон, голова и плечи анфас. */
function photoArt(paper, ink) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 180">
    <rect width="140" height="180" rx="6" fill="${paper}"/>
    <rect x="8" y="8" width="124" height="164" rx="3" fill="${ink}" fill-opacity="0.07"/>
    ${portrait({ x: 70, y: 172, half: 62, round: 3, paper, ink })}
  </svg>`;
}

/* Лист: эмблема, заголовок, три абзаца, подпись и печать. */
function pageArt(paper, ink, page) {
  const bar = (x, y, w, h, o) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${ink}" fill-opacity="${o}"/>`;
  const para = (y, ...widths) => widths.map((w, i) => bar(24, y + i * 11, w, 4, 0.16)).join('');
  const ring = (r, o) => `<circle cx="162" cy="238" r="${r}" fill="none" stroke="${ink}" stroke-opacity="${o}" stroke-width="1.4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" font-family="system-ui, sans-serif">
    <rect width="210" height="297" rx="6" fill="${paper}"/>
    <circle cx="105" cy="34" r="11" fill="${ink}" fill-opacity="0.16"/>
    ${bar(63, 56, 84, 6, 0.34)}${bar(79, 69, 52, 4, 0.16)}
    ${para(94, 162, 162, 118)}
    ${para(138, 162, 146)}
    ${para(171, 162, 162, 74)}
    ${bar(24, 236, 62, 4, 0.28)}
    <path d="M24 226c9-13 13-13 12-3s7 3 12-5 6 7 13 3 7-5 11-3" fill="none" stroke="${ink}" stroke-opacity="0.4" stroke-width="1.6" stroke-linecap="round"/>
    ${ring(23, 0.34)}${ring(16, 0.2)}
    <text x="105" y="281" text-anchor="middle" font-size="7" fill="${ink}" fill-opacity="0.4">${page}</text>
  </svg>`;
}
