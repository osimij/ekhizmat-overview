import previous from './previous.json';
import sheets from './sheets.html?raw';
import { I18N } from '/apps/citizen/js/i18n.js';
import css from './study.css?inline';
import { routeMarkup } from './routes/routes.js';
import routeCSS from './routes/routes.css?inline';

const frame = document.querySelector('iframe');
const params = new URLSearchParams(location.search);
const choices = [...document.querySelectorAll('[data-view]')];
const langs = ['ru','tg','en'];
let lang = langs.includes(params.get('lang')) ? params.get('lang') : 'ru';
let dark = params.get('theme') === 'dark';
let context = false;
let view = choices.find(b => b.dataset.view === params.get('v'))?.dataset.view || choices[0].dataset.view;
const icon = name => `<svg width="18" height="18" aria-hidden="true"><use href="/design-system/assets/icons.svg#i-${name}"/></svg>`;
const control = id => document.getElementById(id);

function load(){
  frame.style.visibility = 'hidden';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  control('theme').innerHTML = icon(dark ? 'sun' : 'moon');
  control('lang').textContent = lang.toUpperCase();
  control('context').disabled = view === 'all';
  if (view === 'all') context = false;
  control('context').setAttribute('aria-pressed',context);
  choices.forEach(b => b.setAttribute('aria-pressed',b.dataset.view === view));
  const query = `?lang=${lang}&theme=${document.documentElement.dataset.theme}&v=${view}`;
  history.replaceState(null,'',query);
  frame.src = '/citizen/' + query;
}
choices.forEach(b => b.onclick = () => { view = b.dataset.view; load(); });
control('lang').onclick = () => { lang = langs[(langs.indexOf(lang)+1)%langs.length]; load(); };
control('theme').onclick = () => { dark = !dark; load(); };
control('context').onclick = () => {
  context = !context;
  load();
};

frame.onload = async () => {
  const doc = frame.contentDocument;
  const root = doc.querySelector('#startSect');
  if (!root) { frame.style.visibility = ''; return; }
  const style = doc.createElement('style');
  style.textContent = css + routeCSS;
  doc.head.append(style);
  doc.body.classList.add('preview-start');
  if (!context) doc.body.classList.add('isolated');
  // Leave the study when a demo login completes, without editing any saved preferences.
  const observer = new frame.contentWindow.MutationObserver(() => {
    if (doc.documentElement.dataset.auth === 'in') doc.body.classList.remove('isolated','preview-start');
  });
  observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-auth']});
  frame.contentWindow.addEventListener('hashchange', () => doc.body.classList.remove('isolated'));
  if (view === 'all') renderGallery(root);
  else if (view !== 'O') render(root, view);
  await doc.fonts.ready;
  if (frame.contentDocument !== doc) return;
  frame.contentWindow.requestAnimationFrame(() => {
    if (view === 'all') frame.contentWindow.scrollTo(0,0);
    else {
      const header = context ? doc.querySelector('.hdr').offsetHeight : 0;
      const top = root.getBoundingClientRect().top + frame.contentWindow.scrollY;
      const space = Math.max(0, (frame.clientHeight - header - root.offsetHeight) / 2);
      frame.contentWindow.scrollTo({top:top - header - space,behavior:'instant'});
    }
    frame.style.visibility = '';
  });
};

// Shrink real desktop layouts, including the previous B, into selectable
// previews. Their own buttons stay inert until the user opens a layout.
function renderGallery(root){
  const doc = root.ownerDocument;
  const gallery = doc.createElement('div');
  gallery.className = 'route-gallery';
  const compare = choices.filter(b => b.dataset.view !== 'all');
  for (const button of [...compare.slice(1),compare[0]]){
    const key = button.dataset.view;
    const card = doc.createElement('div');
    card.className = 'route-choice';
    const pick = doc.createElement('button');
    pick.textContent = button.textContent;
    pick.onclick = () => button.click();
    const preview = doc.createElement('div');
    preview.inert = true;
    preview.append(root.querySelector('#start').cloneNode(true));
    // A thumbnail has no viewport observer. Show its completed path.
    preview.querySelector('.start-steps').classList.remove('is-waiting','is-tracing');
    render(preview,key);
    preview.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    card.append(pick,preview);
    gallery.append(card);
  }
  root.removeAttribute('aria-labelledby');
  root.setAttribute('aria-label','Варианты');
  root.replaceChildren(gallery);
  // The small previews are scaled only on desktop. At phone widths the
  // regular mobile layout is already compact enough to read at full size.
  const resize = new frame.contentWindow.ResizeObserver(([entry])=>{
    const width = entry.contentRect.width;
    gallery.style.setProperty('--route-zoom',frame.clientWidth > 850 ? width / 1250 : 1);
  });
  resize.observe(gallery.firstElementChild);
}

function render(root,view){
  // B3 and the current homepage share the actual live markup.
  if (view === 'B3') return;
  const t = key => previous[lang][key] ?? I18N[lang][key];
  const steps = [1,2,3];
  const step = (i,key) => t(`start.${i}.${key}`);
  const title = `<h2 class="start-title" id="startH">${t('start.t')}</h2>`;
  const login = root.querySelector('#startLogin');
  if (/^B[1-5]$/.test(view)){
    root.innerHTML = routeMarkup({view,title,step,t:key=>I18N[lang][key]});
    root.querySelector('[data-login]').replaceWith(login);
    return;
  }
  const template = root.ownerDocument.createElement('template');
  template.innerHTML = sheets;
  template.content.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  const previews = [...template.content.querySelectorAll('.start-ui')];
  const link = i => i === 3 ? '' : `<a class="start-how" href="#/help/sign-in">${t(i===1?'start.how':'start.2.how')}</a>`;
  const action = i => `<div class="start-acts">${i===1?'<span data-login></span>':''}${link(i)}</div>`;
  const number = i => `<span class="start-n">${i}</span>`;
  const details = i => `<p class="start-p">${step(i,'p')}</p>${i===3?'':action(i)}`;
  const scene = '<div class="scene" aria-hidden="true"></div>';
  const art = i => `<svg class="drawing" aria-hidden="true"><use href="/design-system/assets/illustrations.svg#ill-${['account-messages','document-id-card','account-my-documents'][i-1]}"/></svg>`;
  const label = i => `${number(i)}<b>${step(i,'tab')}</b><small>${step(i,'k')}</small>`;
  const layouts = {
    A: () => `<div class="guide">${title}${steps.map(i=>`
      <div class="fold"><button aria-expanded="${i===1}" aria-controls="detail${i}" data-step-id="${i}">${label(i)}${icon('chev-d')}</button>
      <div id="detail${i}" ${i===1?'':'hidden'}>${details(i)}</div></div>`).join('')}</div>${scene}`,
    B: () => `<div class="intro">${title}<span data-login></span></div>
      <ol>${steps.map(i=>`<li>${art(i)}<div class="line">${number(i)}<small>${step(i,'k')}</small></div>
      <h3>${step(i,'t')}</h3><p class="start-p">${step(i,'p')}</p>${link(i)}</li>`).join('')}</ol>`,
    C: () => `${title}<div class="rail">${steps.map(i=>`<button aria-pressed="${i===1}" data-step-id="${i}">${label(i)}</button>`).join('')}</div>
      <div class="spread"><div class="words">${steps.map(i=>`<div id="detail${i}" ${i===1?'':'hidden'}><h3 class="start-t">${step(i,'t')}</h3>${details(i)}</div>`).join('')}</div>${scene}</div>`,
    D: () => `${scene}<div class="guide">${title}<ol>${steps.map(i=>`<li>${number(i)}<div><h3>${step(i,'tab')}</h3><small>${step(i,'k')}</small><p class="start-p">${step(i,'p')}</p></div></li>`).join('')}</ol>${action(1)}</div>`
  };
  root.innerHTML = `<div class="study ${view}">${layouts[view]()}</div>`;
  root.querySelector('[data-login]').replaceWith(login);
  if (view === 'B') return;
  const stage = root.querySelector('.scene');
  if(view === 'D'){
    stage.append(previews[2].querySelector('.start-ui__wallet'));
    return;
  }
  const sms = previews[0];
  sms.querySelector('.start-ui__phone').remove();
  sms.insertAdjacentHTML('beforeend',`<div class="message">${icon('chat')}<div><b>eKhizmat</b><p>${t('auth.mfa')} · <strong>481 295</strong></p></div></div>`);
  if(view === 'C') stage.innerHTML = '<svg class="ornament"><use href="/design-system/assets/icons.svg#i-girih-tile"/></svg>';
  stage.append(...previews);
  const buttons = [...root.querySelectorAll('[data-step-id]')];
  function show(index){
    buttons.forEach((button,j)=>{
      button.setAttribute(view==='A'?'aria-expanded':'aria-pressed',index===j);
      if(view === 'A') button.setAttribute('aria-disabled',index===j);
      root.querySelector('#detail'+(j+1)).hidden = j!==index;
      previews[j].hidden = j!==index;
    });
  }
  buttons.forEach((button,j)=>button.onclick=()=>{
    if (button.getAttribute('aria-disabled') === 'true') return;
    show(j);
    if (view === 'A' && frame.clientWidth <= 800) button.scrollIntoView({block:'nearest'});
  });
  show(0);
}
load();
