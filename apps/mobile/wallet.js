import { engraving } from './pass-patterns.js';
import { renderQr } from '/design-system/js/qr.js';

const portrait = new URL('./sample-portrait.svg', import.meta.url).href;
const root = document.querySelector('#screen-wallet');
const stack = root.querySelector('.document-stack');
const detail = root.querySelector('.wallet-detail');
const header = root.querySelector('header');
const modal = document.querySelector('#qrModal');
const scroll = root.closest('.mobile-scroll');
const docs = [
  ['tax', 'ИНН', 'РМА', '6404 1893 0021'],
  ['military', 'Военный билет', 'Билети ҳарбӣ', 'ВБ 083124'],
  ['drive', 'Водительские права', 'Шаҳодатномаи ронандагӣ', 'AB 552901', '18.03.2029'],
  ['travel', 'Загранпаспорт', 'Шиносномаи хориҷӣ', 'P 0074612', '23.05.2032'],
  ['id', 'Паспорт', 'Шиноснома', 'A 04290133', '14.10.2026'],
];
let lang, active, timer, origin, offset;
const t = (ru, tg) => lang === 'tg' ? tg : ru;
const title = d => t(d[1], d[2]);
const icon = id => `<svg aria-hidden="true"><use href="/design-system/assets/icons.svg#i-${id}"/></svg>`;
const cornerFinishes = [
  ['emboss', 'Выпуклый', 'Барҷаста'],
  ['deboss', 'Вдавленный', 'Фурӯрафта'],
  ['metal', 'Серебро', 'Нуқра'],
];
const centreFinishes = [
  ['engraved', 'Гравировка', 'Кандакорӣ'],
  ['raised', 'Рельеф', 'Барҷаста'],
  ['recessed', 'Оттиск', 'Фурӯрафта'],
  ['seal', 'Печать', 'Муҳр'],
];
const requested = new URLSearchParams(location.search).get('finish');
const centre = centreFinishes.some(([id]) => id === requested);
const finishes = centre ? centreFinishes : cornerFinishes;
const picker = finishes.some(([id]) => id === requested) ? document.createElement('div') : null;
const flag = '<span class="pass-flag" aria-hidden="true"></span>';
const issuer = centre ? flag : `<span class="pass-issuer" lang="tg" aria-hidden="true">
  ${flag}<span class="pass-country">Ҷумҳурии<br>Тоҷикистон</span>
</span>`;
root.dataset.finish = picker ? requested : 'emboss';
root.dataset.emblem = centre ? 'centre' : 'corner';

function cover(d) {
  return `<button type="button" class="pass-target" data-document="${d[0]}" aria-label="${title(d)}">
    <span class="document-card" data-kind="${d[0]}">
      ${picker ? engraving(d[0]) : ''}
      <span class="pass-heading">${title(d)}</span>
      ${issuer}
      <span class="pass-crown" aria-hidden="true"></span>
      <span class="pass-holder">Фируза Р.</span><span class="pass-logo">${icon('logo')}</span>
    </span>
  </button>`;
}

// Finish controls are only shown on explicit design-preview links.
function showFinishes() {
  if (!picker) return;
  picker.hidden = false;
  picker.className = 'segmented finish-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', t('Оформление', 'Ороиш'));
  picker.innerHTML = finishes.map(([id, ru, tg]) =>
    `<button type="button" data-coating="${id}" aria-pressed="${id === root.dataset.finish}">${t(ru, tg)}</button>`
  ).join('');
  stack.after(picker);
}

function chooseFinish(id) {
  root.dataset.finish = id;
  root.querySelectorAll('[data-coating]').forEach(button => {
    button.setAttribute('aria-pressed', button.dataset.coating === id);
  });
  const url = new URL(location.href);
  url.searchParams.set('finish', id);
  history.replaceState(history.state, '', url);
  root.dispatchEvent(new Event('finishchange'));
}

function reset(language) {
  finishMove?.();
  lang = language;
  clearInterval(timer);
  modal.hidden = true;
  scroll.inert = false;
  document.querySelector('.bottom-nav').inert = false;
  active = null;
  header.hidden = stack.hidden = false;
  root.setAttribute('aria-labelledby','walletTitle');
  header.querySelector('button').ariaLabel = t('Добавить документ','Иловаи ҳуҷҷат');
  detail.hidden = true;
  detail.replaceChildren();
  stack.innerHTML = docs.map(cover).join('');
  showFinishes();
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let finishMove;

function timing(token, curve) {
  const style = getComputedStyle(root);
  // The production CSS minifier can turn 400ms into .4s.
  const time = style.getPropertyValue(token).trim();
  const duration = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  return { duration, easing: style.getPropertyValue(curve).trim() };
}

function move(face, from) {
  const dy = from.top - face.getBoundingClientRect().top;
  return face.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], timing('--t-draw', '--ease-layer'));
}

function isExpired(doc) {
  const today = new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Dushanbe'});
  return !!doc[4] && today > doc[4].split('.').reverse().join('-');
}

// Leave the rest of the stack in place as the selected card lifts out.
function fadeStack(card) {
  const bounds = stack.getBoundingClientRect();
  const parent = root.getBoundingClientRect();
  const rows = getComputedStyle(stack).gridTemplateRows;
  Object.assign(stack.style, {
    position:'absolute', top:`${bounds.top - parent.top - offset}px`, left:`${bounds.left - parent.left}px`,
    width:`${bounds.width}px`, gridTemplateRows:rows,
  });
  stack.inert = true;
  card.style.opacity = '0';
  const fade = stack.animate([{ opacity:1 }, { opacity:0 }],
    { ...timing('--t-exit','--ease-in-out'), fill:'forwards' });
  finishMove = () => {
    fade.onfinish = null;
    fade.cancel();
    stack.hidden = true;
    stack.inert = false;
    stack.removeAttribute('style');
    card.style.removeProperty('opacity');
    finishMove = null;
  };
  fade.onfinish = finishMove;
}

function select(card, animate) {
  finishMove?.();
  active = docs.find(d => d[0] === card.dataset.document);
  origin = card;
  offset = scroll.scrollTop;
  const from = card.getBoundingClientRect();
  const front = card.querySelector('.document-card').cloneNode(true);
  front.removeAttribute('style');
  if (animate) fadeStack(card);
  else stack.hidden = true;
  header.hidden = true;
  root.setAttribute('aria-labelledby','passTitle');
  detail.hidden = false;
  detail.innerHTML = `<div class="pass-bar"><button type="button" class="round-button" data-return aria-label="${t('Назад','Бозгашт')}">${icon('chev-l')}</button>
    <h2 id="passTitle">${title(active)}</h2><span>${t('Демо','Намуна')}</span></div>
    <div class="pass-face" id="passDetails"><div class="pass-rotor"></div></div>
    <button class="primary-button" type="button" data-reveal aria-controls="passDetails"></button>
    <div class="pass-state expired" data-warning hidden>${icon('clock')}${t('Срок истёк','Муҳлат гузашт')} · ${active[4] || ''}</div>
    <button class="secondary-button" type="button" data-present>${icon('qr')}${t('Показать QR-код','Намоиши QR-рамз')}</button>`;
  const face = detail.querySelector('.pass-face');
  if (picker) detail.append(picker);
  face.firstElementChild.append(front);
  scroll.scrollTo({top:0,behavior:'instant'});
  if (animate) {
    move(face, from);
    const fade = timing('--t-layer','--ease-out');
    for (const action of detail.querySelectorAll(':scope > button')) {
      action.animate([{ opacity:0, transform:'translateY(6px)' }, { opacity:1, transform:'none' }],
        { ...fade, delay:fade.duration, fill:'backwards' });
    }
  }
  reveal(true, animate);
  detail.querySelector('[data-return]').focus({preventScroll:true});
}

function details(doc) {
  const [kind,,,number,expiry] = doc;
  const row = (label, value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  return `<div class="document-card pass-reverse" data-kind="${kind}">
    <div class="pass-data">
      <div class="pass-person">
        ${kind === 'tax' ? '' : `<img src="${portrait}" alt="${t('Пример портрета','Намунаи акс')}">`}
        <div class="pass-fields">
          <strong>Фируза Раҳимова</strong>
          <dl>${row(t('Номер','Рақам'),number)}
          ${kind === 'drive' ? row(t('Категория','Дараҷа'),'B') : ''}
          ${kind !== 'tax' ? row(t('Дата рождения','Санаи таваллуд'),'08.04.1996') : ''}
          ${row(t('Срок действия','Муҳлати амал'),expiry || t('Бессрочно','Бемуҳлат'))}</dl>
        </div>
      </div>
      <div class="pass-foot"><div class="pass-state"></div><time></time></div>
    </div>
  </div>`;
}

// Both faces share the same pivot. A second tap reverses the current turn.
function turn(rotor, show, animate) {
  const current = rotor.getAnimations()[0];
  rotor.classList.toggle('is-turned', show);
  if (!animate) current?.cancel();
  else if (current) current.reverse();
  else rotor.animate([{ transform:'rotateY(0deg)' }, { transform:'rotateY(180deg)' }],
    { ...timing('--t-draw', '--ease-in-out'), direction:show ? 'normal' : 'reverse' });
  rotor.firstElementChild.inert = show;
  const reverse = rotor.querySelector('.pass-reverse');
  if (!reverse) return;
  reverse.inert = !show;
  if (!show) {
    const rotation = rotor.getAnimations()[0];
    if (rotation) rotation.onfinish = () => {
      if (!rotor.classList.contains('is-turned')) reverse.remove();
    };
    else reverse.remove();
  }
}

function reveal(show, animate = false) {
  clearInterval(timer);
  const rotor = detail.querySelector('.pass-rotor');
  const button = detail.querySelector('[data-reveal]');
  if (picker) picker.hidden = show;
  button.setAttribute('aria-expanded', show);
  button.innerHTML = show ? icon('refresh') + t('Скрыть данные','Пинҳон кардани маълумот')
    : icon('eye') + t('Показать данные','Намоиши маълумот');
  if (show && !rotor.querySelector('.pass-reverse')) rotor.insertAdjacentHTML('beforeend', details(active));
  turn(rotor, show, animate);
  const tick = () => {
    const expired = isExpired(active);
    detail.querySelector('[data-present]').hidden = expired;
    detail.querySelector('[data-warning]').hidden = show || !expired;
    if (!show) return;
    const clock = rotor.querySelector('time');
    const state = rotor.querySelector('.pass-state');
    clock.textContent = new Date().toLocaleString('ru-RU',{timeZone:'Asia/Dushanbe'}) + ' · Душанбе';
    state.classList.toggle('expired', expired);
    state.innerHTML = expired ? icon('clock') + t('Срок истёк','Муҳлат гузашт') : icon('check') + t('Действует','Амал мекунад');
  };
  tick();
  if (show) timer = setInterval(tick,1000);
}

function present() {
  if (isExpired(active)) return;
  reveal(false);
  modal.querySelector('h2').textContent = title(active);
  modal.querySelector('#qrExplanation').textContent = t('Демо-код. Данные не передаются.','Рамзи намунавӣ. Маълумот фиристода намешавад.');
  modal.querySelector('[data-close-qr]').ariaLabel = t('Закрыть','Пӯшидан');
  modal.hidden = false;
  scroll.inert = true;
  document.querySelector('.bottom-nav').inert = true;
  const start = Date.now();
  renderQr(modal.querySelector('#qrGraphic'),active[0]+start);
  const tick = () => {
    const left = Math.ceil(60-(Date.now()-start)/1000);
    if (left <= 0) return back();
    modal.querySelector('.qr-timer').textContent = '0'+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  };
  tick();
  timer = setInterval(tick,1000);
  modal.querySelector('button').focus({preventScroll:true});
}
function back(animate = false) {
  if (!active) return;
  clearInterval(timer);
  if (!modal.hidden) {
    modal.hidden = true;
    scroll.inert = false;
    document.querySelector('.bottom-nav').inert = false;
    detail.querySelector('[data-present]').focus({preventScroll:true});
    return;
  }
  finishMove?.();
  const face = detail.querySelector('.pass-face');
  const from = face.getBoundingClientRect();
  detail.hidden = true;
  detail.replaceChildren();
  stack.hidden = header.hidden = false;
  showFinishes();
  root.setAttribute('aria-labelledby','walletTitle');
  scroll.scrollTo({top:offset,behavior:'instant'});
  origin.focus({preventScroll:true});
  if (animate) {
    // Fly the full card back to the visible strip, then let its neighbours cover it.
    face.inert = true;
    origin.append(face);
    const rotor = face.firstElementChild;
    if (rotor.classList.contains('is-turned')) turn(rotor, false, true);
    const flight = move(face, from);
    const fade = timing('--t-layer','--ease-out');
    const neighbours = Array.from(stack.children).filter(card => card !== origin).map(card =>
      card.animate([{ opacity:0 }, { opacity:1 }], { ...fade, delay:fade.duration, fill:'backwards' }));
    finishMove = () => {
      flight.onfinish = null;
      neighbours.forEach(animation => animation.cancel());
      face.remove();
      finishMove = null;
    };
    flight.onfinish = finishMove;
  }
  active = null;
}
root.addEventListener('click', event => {
  const animate = event.detail > 0 && !reduced.matches;
  const finish = event.target.closest('[data-coating]');
  if (finish) chooseFinish(finish.dataset.coating);
  const card = event.target.closest('[data-document]');
  if (card) select(card, animate);
  if (event.target.closest('[data-return]')) back(animate);
  if (event.target.closest('[data-reveal], .wallet-detail .pass-face')) {
    reveal(!detail.querySelector('.is-turned'), animate);
  }
  if (event.target.closest('[data-present]')) present();
});
modal.addEventListener('click', event => {
  if (event.target.closest('[data-close-qr]')) back();
});
root.addEventListener('pointermove', event => {
  const card = event.target.closest('.pass-target, .wallet-detail .pass-face')?.querySelector('.document-card');
  if (!card || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = card.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
  card.style.setProperty('--glint', (1 - x) * 100 + '%');
  card.style.setProperty('--light-right', x);
});
root.addEventListener('pointerout', event => {
  const target = event.target.closest('.pass-target, .wallet-detail .pass-face');
  if (target && !(event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) {
    const card = target.querySelector('.document-card');
    card.style.removeProperty('--glint');
    card.style.removeProperty('--light-right');
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  finishMove?.();
  if (!active) return;
  if (!modal.hidden) back();
  reveal(false);
});
export const wallet = { reset, back, get finish() { return picker ? root.dataset.finish : ''; } };
