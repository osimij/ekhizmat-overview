/* ============================================================
   scanner.js — стекло сканера. Один жест съёмки на всё рабочее место:
   паспорт при регистрации (S2b) и документы к заявлению (S7).

   Документ лежит на стекле, видно его в перспективе. Тонкая линия проходит
   от дальнего края к ближнему, и за ней бумага становится снимком. Потом
   лист поднимается с стекла и встаёт лицом к оператору — это уже превью: тот
   же лист, а не новая картинка на его месте.

   Узел живёт всё время, пока открыт экран; меняется только состояние
   (`data-state`), поэтому и подъём, и возврат на стекло — переходы CSS: их
   можно прервать на полпути, и ничего не прыгнет.

     empty     лежит, бумага приглушена
     scanning  лежит, линия идёт; отвечает сканер дольше одного прохода —
               линия возвращается, а снятое остаётся снятым
     read      лежит, но уже снят: миг перед подъёмом, когда лист переезжает
               на другое стекло (регистрация)
     shot      стоит лицом: снимок или загруженный файл
   ============================================================ */
import { h } from './ui.js';
import { documentArt, SHAPE } from './document-art.js';

export function scanner({ label = '' } = {}) {
  const sheet = cls => h('div', { class: `scanner__sheet ${cls}`, 'aria-hidden': 'true' });
  const idle = sheet('scanner__sheet--idle');
  const lit = sheet('scanner__sheet--lit');
  const shot = h('img', { class: 'scanner__shot', alt: '' });
  const page = h('div', { class: 'scanner__page' },
    h('span', { class: 'scanner__plate', 'aria-hidden': 'true' }),
    idle, lit, shot,
    h('span', { class: 'scanner__pass', 'aria-hidden': 'true' }, h('span', { class: 'scanner__line' })));
  const el = h('div', { class: 'scanner', role: 'group', 'aria-label': label, 'data-state': 'empty' }, page);

  let drawn = '';
  let state = 'empty';

  // Файл приходит любой формы: лист принимает его пропорции, а не наоборот.
  shot.addEventListener('load', () => {
    if (shot.naturalWidth && shot.dataset.file) page.style.setProperty('--ratio', shot.naturalWidth / shot.naturalHeight);
  });

  /* kind — форма документа, n — страница, scan — снимок ({ url, rot, blurry,
     name, type }) или ничего, если стекло ждёт. values — то, что напечатано на
     рисунке, когда документ известен реестру и снимка нет. */
  function show({ kind, n = 1, scan = null, alt = '', values }) {
    const key = JSON.stringify([kind, n, values]);
    if (key !== drawn) {
      drawn = key;
      idle.innerHTML = documentArt(kind, { page: n, paper: 'var(--scan-paper)', ink: 'var(--ink)' });
      lit.innerHTML = documentArt(kind, { page: n, paper: 'var(--doc-paper)', ink: 'var(--doc-ink)', values });
    }
    // PDF картинкой не показать: на его месте стоит рисунок листа, а имя
    // файла называет подпись под стеклом.
    const image = scan?.url && scan.type !== 'application/pdf';
    if (image && shot.getAttribute('src') !== scan.url) {
      if (scan.name) shot.dataset.file = ''; else delete shot.dataset.file;
      shot.src = scan.url;
    }
    if (!image) shot.removeAttribute('src');
    shot.alt = image ? alt : '';
    page.style.setProperty('--ratio', image && scan.name && shot.naturalWidth
      ? shot.naturalWidth / shot.naturalHeight : SHAPE[kind].ratio);
    page.style.setProperty('--round', SHAPE[kind].round);
    page.style.setProperty('--size', SHAPE[kind].size);
    page.style.setProperty('--rot', `${scan?.rot || 0}deg`);
    el.classList.toggle('is-blurry', !!scan?.blurry);
    state = scan ? 'shot' : 'empty';
    if (el.dataset.state !== 'scanning') el.dataset.state = state;
  }

  return {
    el, page, show,
    /* Съёмка началась или закончилась; чем она закончилась, скажет show(). */
    scanning(on) { el.dataset.state = on ? 'scanning' : state; },
    /* Снятый лист лежит на этом стекле и сейчас поднимется. */
    read() { el.dataset.state = 'read'; },
  };
}
