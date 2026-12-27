/* ============================================================
   board.js — /tson/states/: все состояния АРМ на одной странице.

   Каждое состояние доводит до готовности настоящий АРМ в скрытом фрейме
   (/tson/?state=<id>, state-runner.js). Готовый экран копируется в карточку
   неподвижной разметкой: полторы сотни живых приложений рядом не работают.
   Увеличенный экран снова живой: по нему можно нажимать.
   ============================================================ */
import { GROUPS, KINDS, STATES } from '/apps/tson/js/states.js';

const SCREEN = { width: 1440, height: 900 };
const BENCHES = 3;               // сколько АРМ собираются одновременно
const PATIENCE = 20000;

const $ = id => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};
const byId = new Map(STATES.map(x => [x.id, x]));

/* ---------- вид страницы хранится в адресе ---------- */
const query = new URLSearchParams(location.search);
const stored = key => { try { return localStorage.getItem(`ekh.preferences.${key}`); } catch { return null; } };
const look = {
  kind: KINDS.some(([id]) => id === query.get('kind')) ? query.get('kind') : '',
  lang: [query.get('lang'), stored('lang')].find(x => x === 'ru' || x === 'tg') || 'ru',
  theme: document.documentElement.dataset.theme,
  open: byId.has(query.get('open')) ? query.get('open') : '',
};
function saveLook() {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(look)) {
    if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
  }
  history.replaceState(null, '', url);
}
const appUrl = (id, extra = '') => `/tson/?state=${id}&lang=${look.lang}&theme=${look.theme}${extra}`;

/* ---------- сборка снимков ---------- */
const shots = new Map();         // id → {html, scrolls} | {error}
let round = 0;                   // смена языка обесценивает начатое
let queue = [];
const busy = new Set();

/* Экран во фрейме: src задаётся до вставки, поэтому в историю он не пишется. */
function runApp(host, item, className = '') {
  const frame = make('iframe', { className, title: item.title, tabIndex: -1 });
  frame.width = item.width || SCREEN.width;
  frame.inert = true;            // фокус, который ставит АРМ, остаётся внутри
  const ready = new Promise(done => {
    const late = setTimeout(() => done({ status: 'failed', error: 'экран не ответил' }), PATIENCE);
    frame.addEventListener('ekh:state', e => { clearTimeout(late); done(e.detail); }, { once: true });
  });
  frame.src = appUrl(item.id);
  host.append(frame);
  return { frame, ready };
}

function copy(doc) {
  const root = doc.documentElement;
  const live = [...root.querySelectorAll('*')];
  const clone = root.cloneNode(true);
  const twins = [...clone.querySelectorAll('*')];
  const scrolls = [];
  live.forEach((el, i) => {
    const twin = twins[i];
    if (el.scrollTop || el.scrollLeft) {
      twin.dataset.scrolled = scrolls.length;
      scrolls.push([el.scrollTop, el.scrollLeft]);
    }
    if (el.localName === 'input') {
      twin.setAttribute('value', el.value);
      twin.toggleAttribute('checked', el.checked);
    } else if (el.localName === 'textarea') twin.textContent = el.value;
    else if (el.localName === 'option') twin.toggleAttribute('selected', el.selected);
  });
  clone.querySelectorAll('script, noscript, link[rel="preload"], link[rel="modulepreload"]').forEach(el => el.remove());
  // Анимации появления сразу в конце, бесконечные стоят.
  const calm = doc.createElement('style');
  calm.textContent = '*, ::before, ::after { animation-duration: 0s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; transition: none !important; caret-color: transparent !important; }';
  clone.querySelector('head').append(calm);
  return { html: `<!doctype html>${clone.outerHTML}`, scrolls };
}

async function build(item) {
  const mine = round;
  busy.add(item.id);
  const { frame, ready } = runApp($('workshop'), item);
  const { status, error } = await ready;
  if (mine === round) {
    shots.set(item.id, status === 'ready' ? copy(frame.contentDocument) : { error });
    paint(item.id);
    busy.delete(item.id);
  }
  frame.remove();
}
/* Сначала то, что на экране, потом остальное сверху вниз. */
function nextJob() {
  const at = Math.max(0, queue.findIndex(id => near.has(id)));
  return byId.get(queue.splice(at, 1)[0]);
}
async function bench() {
  for (const mine = round; mine === round && queue.length;) await build(nextJob());
}
function rebuild(ids = STATES.map(x => x.id)) {
  round += 1;
  busy.clear();
  const wanted = new Set([...ids, ...STATES.filter(x => !shots.has(x.id)).map(x => x.id)]);
  queue = STATES.filter(x => wanted.has(x.id)).map(x => x.id);
  for (let i = 0; i < BENCHES; i += 1) bench();
}

function still(id) {
  const { html, scrolls } = shots.get(id);
  const item = byId.get(id);
  const frame = make('iframe', { className: 'still is-waiting', title: item.title, tabIndex: -1 });
  frame.width = item.width || SCREEN.width;
  frame.inert = true;
  frame.setAttribute('sandbox', 'allow-same-origin');       // разметка без скриптов
  frame.addEventListener('load', () => {
    const doc = frame.contentDocument;
    doc.documentElement.dataset.theme = look.theme;
    for (const el of doc.querySelectorAll('[data-scrolled]')) {
      [el.scrollTop, el.scrollLeft] = scrolls[el.dataset.scrolled];
    }
    frame.classList.remove('is-waiting');
  });
  frame.srcdoc = html;
  return frame;
}

/* ---------- карточки ---------- */
const cards = new Map();
const near = new Set();          // карточки рядом с видимой областью

function paint(id) {
  const shot = cards.get(id).querySelector('.card__shot');
  const made = shots.get(id);
  const old = shot.querySelector('.still');
  if (!near.has(id) || !made) { shot.replaceChildren(); return; }
  if (made.error) { shot.replaceChildren(make('span', { className: 'card__trouble', textContent: `Не открылось: ${made.error}` })); return; }
  const fresh = still(id);
  fresh.addEventListener('load', () => old?.remove());      // без пустого кадра между снимками
  shot.append(fresh);
}

function draw() {
  $('groups').replaceChildren();
  $('board').replaceChildren();
  for (const group of GROUPS) {
    const grid = make('div', { className: 'group__grid' });
    for (const item of group.states) {
      const card = make('a', { className: 'card' },
        make('span', { className: 'card__shot' }), make('span', { className: 'card__title', textContent: item.title }));
      card.dataset.id = item.id;
      card.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        show(item.id);
      });
      cards.set(item.id, card);
      grid.append(card);
    }
    const section = make('section', { className: 'group', id: group.id },
      make('h2', { className: 'group__title', textContent: group.title }), grid);
    $('board').append(section);
    $('groups').append(make('a', { href: `#${group.id}` }, group.title, make('span')));
  }
}

/* Фильтр и язык не перестраивают страницу — место на ней не теряется. */
function applyLook() {
  document.documentElement.dataset.theme = look.theme;
  for (const key of ['kind', 'lang', 'theme']) $(key).value = look[key];
  for (const [id, card] of cards) {
    card.hidden = !!look.kind && byId.get(id).kind !== look.kind;
    card.style.display = card.hidden ? 'none' : '';
    card.href = appUrl(id);
  }
  GROUPS.forEach((group, i) => {
    const count = group.states.filter(x => !look.kind || x.kind === look.kind).length;
    $(group.id).hidden = !count;
    const link = $('groups').children[i];
    link.hidden = !count;
    link.style.display = count ? '' : 'none';
    link.lastChild.textContent = count;
  });
  saveLook();
}
const shown = () => STATES.filter(x => !look.kind || x.kind === look.kind);

/* ---------- увеличенный экран ---------- */
let viewing = null;              // {shot, live}

function show(id) {
  look.open = id;
  saveLook();
  const list = shown();
  const item = byId.get(id);
  $('view-title').textContent = item.title;
  $('view-place').textContent = `${item.group.title} · ${list.indexOf(item) + 1} из ${list.length}`;
  $('view-open').href = appUrl(id, '&dev=1');

  const shot = make('div', { className: 'view__shot' });
  $('stage').replaceChildren(shot);
  if (shots.get(id)?.html) shot.append(still(id));
  const { frame, ready } = runApp(shot, item, 'still still--live is-waiting');
  viewing = { shot, item };
  if (!$('view').open) $('view').showModal();
  fit();

  ready.then(({ status, error }) => {
    if (viewing?.shot !== shot) return;
    if (status !== 'ready') { shot.append(make('span', { className: 'card__trouble', textContent: `Не открылось: ${error}` })); return; }
    frame.classList.remove('is-waiting');
    frame.inert = false;
    frame.tabIndex = 0;
    shot.querySelector('.still:not(.still--live)')?.remove();
  });
}
function fit() {
  if (!viewing) return;
  const { clientWidth, clientHeight } = $('stage');
  const width = viewing.item.width || SCREEN.width;
  const scale = Math.min(1, clientWidth / width, clientHeight / SCREEN.height);
  Object.assign(viewing.shot.style, {
    width: `${width * scale}px`, height: `${SCREEN.height * scale}px`,
    left: `${(clientWidth - width * scale) / 2}px`, top: `${(clientHeight - SCREEN.height * scale) / 2}px`,
  });
  viewing.shot.style.setProperty('--scale', scale);
}
function step(by) {
  const list = shown();
  const at = list.findIndex(x => x.id === look.open);
  show(list[(at + by + list.length) % list.length].id);
}

/* ---------- запуск ---------- */
$('kind').append(new Option('Все', ''), ...KINDS.map(([id, title]) => new Option(title, id)));
draw();
applyLook();

$('kind').addEventListener('change', e => { look.kind = e.target.value; applyLook(); scrollTo(0, 0); });
$('lang').addEventListener('change', e => { look.lang = e.target.value; applyLook(); shots.clear(); rebuild(); });
$('theme').addEventListener('change', e => {
  look.theme = e.target.value;
  applyLook();
  for (const frame of document.querySelectorAll('.card .still')) frame.contentDocument.documentElement.dataset.theme = look.theme;
  // Перекрасить мало там, где тема — часть экрана: меню показывает, какая выбрана.
  rebuild(STATES.filter(x => shots.get(x.id)?.html?.includes('#i-theme-system')).map(x => x.id));
});

for (const button of document.querySelectorAll('[data-step]')) button.addEventListener('click', () => step(Number(button.dataset.step)));
$('view-close').addEventListener('click', () => $('view').close());
$('view').addEventListener('close', () => {
  const card = cards.get(look.open);
  viewing = null;
  look.open = '';
  saveLook();
  $('stage').replaceChildren();
  card?.focus({ preventScroll: true });
  card?.scrollIntoView({ block: 'nearest' });
});
$('view').addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
});

new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', `${document.querySelector('.bar').offsetHeight}px`))
  .observe(document.querySelector('.bar'));
new ResizeObserver(([entry]) => {
  const first = [...cards.values()].find(card => !card.hidden)?.querySelector('.card__shot');
  if (first) entry.target.style.setProperty('--scale', first.clientWidth / SCREEN.width);
}).observe($('board'));
new ResizeObserver(fit).observe($('stage'));

const watcher = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const { id } = target.dataset;
    if (isIntersecting) near.add(id); else near.delete(id);
    paint(id);
  }
}, { rootMargin: '600px 0px' });
for (const card of cards.values()) watcher.observe(card);

const reader = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    for (const link of $('groups').children) link.removeAttribute('aria-current');
    document.querySelector(`.groups a[href="#${target.id}"]`).setAttribute('aria-current', 'true');
  }
}, { rootMargin: '-25% 0px -70% 0px' });
for (const group of GROUPS) reader.observe($(group.id));

rebuild();
if (look.open) show(look.open);
