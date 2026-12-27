/* The approved poster row with a whole printed scene in each card, drawn over the real page.
   The page itself is not edited: this replaces #moments inside the frame only. */
import { LIFE } from '/apps/citizen/js/life-data.js';
import css from './study.css?inline';
import sky from './art/sky.json';

const frame = document.querySelector('iframe'), params = new URLSearchParams(location.search);
const choices = [...document.querySelectorAll('[data-view]')], langs = ['ru', 'tg', 'en'], control = id => document.getElementById(id);
let lang = langs.includes(params.get('lang')) ? params.get('lang') : 'ru', dark = params.get('theme') === 'dark';
let view = choices.find(b => b.dataset.view === params.get('v'))?.dataset.view || 'new';
const events = LIFE.filter(l => l.home).sort((a, b) => a.home - b.home);
const icon = name => `<svg width="18" height="18" aria-hidden="true"><use href="/design-system/assets/icons.svg#i-${name}"/></svg>`;
const bind = s => s.replace(/(^|\s)([^\s]{1,2})\s/gu, '$1$2\u00a0');
const say = o => bind(o[lang]);
const files = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = id => ['', '-dark'].map(t => `<img class="le-art${t}" src="${files[`./art/${id}${t}.webp`]}" width="840" height="1120" alt="" decoding="async">`).join('');

const card = l => `<a href="#/life/${l.id}" data-route style="--day:${sky[l.id]};--dusk:${sky[l.id + '-dark']}"><span class="le-pic">${art(l.id)}</span><span class="le-copy"><span class="le-t">${say(l.t)}</span><span class="le-p">${say(l.p)}</span></span></a>`;
const row = () => `<div class="le-row">${events.map(card).join('')}</div>`;
const arrows = () => `<div class="le-arrows">${['Назад', 'Вперёд'].map((t, i) => `<button type="button" data-go="${i * 2 - 1}" aria-label="${t}">${icon('chev-r')}</button>`).join('')}</div>`;

function load(){
  frame.style.visibility = 'hidden';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  control('theme').innerHTML = icon(dark ? 'sun' : 'moon'); control('lang').textContent = lang.toUpperCase();
  choices.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  const query = `?lang=${lang}&theme=${document.documentElement.dataset.theme}&v=${view}`;
  history.replaceState(null, '', query); frame.src = '/citizen/' + query;
}
choices.forEach(b => b.onclick = () => { view = b.dataset.view; load(); });
control('lang').onclick = () => { lang = langs[(langs.indexOf(lang) + 1) % langs.length]; load(); };
control('theme').onclick = () => { dark = !dark; load(); };

frame.onload = async () => {
  const doc = frame.contentDocument, sect = doc.querySelector('#momSect');
  if (sect && view !== 'O'){
    doc.head.append(Object.assign(doc.createElement('style'), { textContent: css }));
    sect.querySelector('.moments-nav').remove(); sect.querySelector('#moments').hidden = true;
    const box = doc.createElement('div'); box.className = 'le'; sect.append(box);
    box.innerHTML = row();
    {
      const strip = box.firstElementChild; sect.querySelector('.sect-h').insertAdjacentHTML('beforeend', arrows());
      const [back, on] = sect.querySelectorAll('[data-go]'), sync = () => { back.disabled = strip.scrollLeft < 2; on.disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 2; };
      for (const b of [back, on]) b.onclick = () => strip.scrollBy({ left: b.dataset.go * (strip.children[1].offsetLeft - strip.children[0].offsetLeft), behavior: 'smooth' });
      strip.onscroll = sync; sync(); frame.contentWindow.addEventListener('resize', sync);
    }
  }
  await doc.fonts.ready; frame.style.visibility = '';
  if (sect) frame.contentWindow.scrollTo(0, sect.getBoundingClientRect().top + frame.contentWindow.scrollY - 120);
};
load();
