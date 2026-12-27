import css from './labels.css?inline';

const frame = document.querySelector('iframe');
const controls = [...document.querySelectorAll('[data-look]')];
const get = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const languages = ['ru','tg','en'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let lang = languages.includes(params.get('lang')) ? params.get('lang') : 'ru';
let dark = params.get('theme') === 'dark';
let look = controls.find(b => b.dataset.look === params.get('v'))?.dataset.look || 'A';
let context = false;

function show(next){
  look = next;
  const doc = frame.contentDocument;
  const start = doc.getElementById('start');
  if (!start) return;
  doc.body.classList.toggle('isolated', !context);
  start.dataset.look = look;
  get('context').setAttribute('aria-pressed', context);
  for (const button of [...controls, ...doc.querySelectorAll('#compare button')]){
    button.setAttribute('aria-pressed', button.dataset.look === look);
  }
  history.replaceState(null, '', '?lang=' + lang + '&theme=' + document.documentElement.dataset.theme + '&v=' + look);
  if (context) start.scrollIntoView({block:'center', behavior:'instant'});
  else frame.contentWindow.scrollTo({top:0, behavior:'instant'});
  if (reduced.matches) return;
  const steps = start.querySelector('.start-steps');
  steps.classList.remove('is-tracing','is-waiting');
  void steps.offsetWidth;
  steps.classList.add('is-tracing');
}

function load(){
  frame.style.visibility = 'hidden';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  get('theme').innerHTML = '<svg width="18" height="18" aria-hidden="true"><use href="/design-system/assets/icons.svg#i-' + (dark ? 'sun' : 'moon') + '"/></svg>';
  get('lang').textContent = lang.toUpperCase();
  frame.src = '/citizen/?lang=' + lang + '&theme=' + document.documentElement.dataset.theme;
}
controls.forEach(b => b.onclick = () => show(b.dataset.look));
get('lang').onclick = () => { lang = languages[(languages.indexOf(lang)+1)%languages.length]; load(); };
get('theme').onclick = () => { dark = !dark; load(); };
get('context').onclick = () => { context = !context; show(look); };
get('replay').onclick = () => show(look);
get('replay').disabled = reduced.matches;
reduced.onchange = () => { get('replay').disabled = reduced.matches; };

frame.onload = async () => {
  const doc = frame.contentDocument;
  const start = doc.getElementById('start');
  if (!start) { frame.style.visibility = ''; return; }
  const style = doc.createElement('style');
  style.textContent = css;
  doc.head.append(style);
  doc.body.classList.add('preview-start');
  doc.body.classList.toggle('isolated', !context);
  const tags = [...start.querySelectorAll('.start-meta')].map(meta => {
    const tag = doc.createElement('span');
    tag.className = 'step-tag';
    // The capsule samples use a single digit. D restores the leading zero in CSS.
    const numeral = meta.querySelector('.start-n');
    numeral.textContent = numeral.textContent.replace(/^0/, '');
    tag.append(...meta.children);
    meta.append(tag);
    return tag;
  });
  const compare = doc.createElement('div');
  compare.id = 'compare';
  compare.className = 'start';
  for (const control of controls){
    const row = doc.createElement('button');
    row.dataset.look = control.dataset.look;
    row.innerHTML = '<b>' + control.dataset.look + '</b><span class="samples"></span>';
    for (const tag of tags){
      const sample = doc.createElement('span');
      sample.className = 'start-meta';
      sample.append(tag.cloneNode(true));
      row.lastChild.append(sample);
    }
    row.onclick = () => show(control.dataset.look);
    compare.append(row);
  }
  start.after(compare);
  frame.contentWindow.addEventListener('hashchange', () => doc.body.classList.remove('isolated'));
  await doc.fonts.ready;
  if (frame.contentDocument !== doc) return;
  frame.style.visibility = '';
  show(look);
};
load();
