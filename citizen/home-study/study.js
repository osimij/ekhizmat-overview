import css from './layouts.css?inline';

const frame = document.querySelector('iframe');
const controls = [...document.querySelectorAll('[data-mode]')];
const params = new URLSearchParams(location.search);
const mode = controls.some(b => b.dataset.mode === params.get('layout')) ? params.get('layout') : 'a';
for (const b of controls) {
  b.setAttribute('aria-pressed', String(mode === b.dataset.mode));
  b.onclick = () => {
    params.set('layout', b.dataset.mode);
    params.set('lang', frame.contentDocument.documentElement.lang || 'ru');
    const top = frame.contentDocument.querySelector('#feedSect')?.getBoundingClientRect().top;
    if (top < 160) params.set('view', 'tasks');
    else params.delete('view');
    location.search = params;
  };
}

// The study uses only the local mock portal. Restore the previous demo flag after boot.
if (!['localhost','127.0.0.1'].includes(location.hostname)) throw Error('Local preview only');
const key = 'ekh.citizen.auth';
const saved = localStorage.getItem(key);
function restore() {
  if (saved === null) localStorage.removeItem(key);
  else localStorage.setItem(key, saved);
}
window.addEventListener('pagehide', restore, {once:true});
localStorage.setItem(key, '1');
frame.onload = () => {
  restore();
  window.removeEventListener('pagehide', restore);
  const d = frame.contentDocument;
  const $ = selector => d.querySelector(selector);
  const root = d.documentElement;
  const syncTheme = () => document.documentElement.dataset.theme = root.dataset.theme;
  new MutationObserver(syncTheme).observe(root,{attributes:true,attributeFilter:['data-theme']});
  syncTheme();
  if (params.get('view') === 'tasks') {
    requestAnimationFrame(() => frame.contentWindow.scrollTo(0, $('#feedSect').offsetTop - $('.hdr').offsetHeight));
  }
  if (mode === 'now') return;

  root.dataset.study = mode;
  const style = d.createElement('style');
  style.textContent = css;
  d.head.append(style);
  const grid = $('.fy-grid');
  const group = (name, ...items) => {
    const box = d.createElement('div');
    box.className = name;
    box.append(...items);
    return box;
  };
  const birth = $('#fyBirth'), pass = $('.fy-pass'), bill = $('#payCard');
  const [apps, docs] = d.querySelectorAll('.fy-card--half');
  if (mode === 'b') {
    grid.append(group('study-column',birth,pass,apps),group('study-column',bill,docs));
  }
  if (mode === 'c') grid.prepend(bill);
  // Review the charge in Payments before triggering the demo payment.
  const review = $('#payNow');
  delete review.dataset.payPending;
  delete review.dataset.i18n;
  review.dataset.go = 'payments';
  $('.pay-link').hidden = true;
  function translate() {
    review.textContent = {ru:'Проверить начисление',tg:'Санҷидани ҳисоб',en:'Review charge'}[root.lang];
    const [tasks, description] = ({
      ru:['Ваши дела','Проверьте данные для свидетельства о рождении, ИНН и пособия.'],
      tg:['Корҳои шумо','Маълумотро барои шаҳодатномаи таваллуд, РМА ва кумакпулӣ санҷед.'],
      en:['Your tasks','Check the details for the birth certificate, tax ID and benefit.']
    })[root.lang];
    const [name, agency] = {
      ru:['Обновление ID-карты','МВД · ответ до 13 августа'],
      tg:['Нав кардани ID-корт','ВКД · ҷавоб то 13 август'],
      en:['ID card renewal','MVD · decision by 13 August']
    }[root.lang];
    $('.fy-app__name').textContent = name;
    $('.fy-app__meta').textContent = agency;
    $('#fyH').textContent = tasks;
    $('#fyBirth .fy-text').textContent = description;
  }
  translate();
  new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
};
params.set('lang', params.get('lang') || 'ru');
frame.src = '/citizen/?' + params;
