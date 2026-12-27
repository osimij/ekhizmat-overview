/* ============================================================
   toast.js — короткое сообщение об исходе действия.

   Нейтральная карточка, цвет только у знака статуса. Новое сообщение ложится
   поверх прежних; при наведении или фокусе стопка раскрывается, а время
   останавливается. Уйти карточке можно тремя путями: сама, крестиком, смахнув.

   Движение — переходы, а не keyframes: сообщение, пришедшее посреди чужого
   входа, подхватывает его с того же места. Высота и ширина измеряются один раз,
   двигаются только transform и opacity (design-guide §8).
   ============================================================ */

const SVG = 'http://www.w3.org/2000/svg';
const GAP = 8;        // между раскрытыми карточками
const PEEK = 9;       // на столько выглядывает нижняя карточка стопки
const VISIBLE = 3;
const FAR = 48;       // смахнули далеко…
const FLICK = 0.11;   // …или быстро, px/мс
const GLYPHS = {
  success: ['M5.5 12.6 10 17l8.5-9.6'],
  error: ['M12 6.2v7.4', 'M12 17.6v.1'],
  warn: ['M12 6.2v7.4', 'M12 17.6v.1'],
  info: ['M12 6.3v.1', 'M12 10.4v7.3'],
};

let region;
let list = [];         // верхняя карточка первая
let hovered = false;
let focused = false;

const open = () => hovered || focused;

function getRegion() {
  if (region?.isConnected) return region;
  region = document.getElementById('toasts');
  if (!region) {
    region = document.createElement('div');
    region.className = 'ekh-toast-region ekh-toast-region--pile';
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  list = [];
  region.addEventListener('pointerenter', () => { hovered = true; layout(); });
  region.addEventListener('pointerleave', () => { hovered = false; layout(); });
  region.addEventListener('focusin', e => { focused = e.target.matches(':focus-visible'); layout(); });
  region.addEventListener('focusout', e => { if (!region.contains(e.relatedTarget)) { focused = false; layout(); } });
  region.addEventListener('keydown', e => {
    const item = e.key === 'Escape' && list.find(one => one.el.contains(e.target));
    if (item) { e.stopPropagation(); dismiss(item); }
  });
  return region;
}

document.addEventListener('visibilitychange', () => run());

function glyph(kind) {
  const mark = document.createElement('span');
  mark.className = 'ekh-toast__mark';
  mark.setAttribute('aria-hidden', 'true');
  mark.append(strokes(GLYPHS[kind] || GLYPHS.info));
  return mark;
}

function strokes(paths) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  for (const d of paths) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    svg.append(path);
  }
  return svg;
}

/* Место каждой карточки. Свёрнутая стопка: нижние подгоняются по размеру
   верхней и выглядывают из-под неё краем; раскрытая: обычный список. */
function layout() {
  if (!region) return;
  const side = region.dataset.side === 'top' ? 1 : -1;
  const front = list[0];
  let y = 0;
  let edge = front?.w;   // каждая следующая уже той, под которой лежит
  list.forEach((item, i) => {
    const { el, w, h } = item;
    const scale = open() || i === 0 ? 1 : Math.min((edge - 20) / w, 0.95, (front.h + i * PEEK - 2) / h);
    edge = w * scale;
    const shift = open() ? y : front.h + i * PEEK - h;
    y += h + GAP;
    el.style.setProperty('--y', `${side * shift}px`);
    // У края карточки равняются по нему; в стопке — по середине верхней.
    const middle = front.el.offsetLeft + front.w / 2 - el.offsetLeft - w / 2;
    el.style.setProperty('--x', `${open() ? 0 : middle}px`);
    el.style.setProperty('--scale', scale);
    el.style.zIndex = String(list.length - i);
    el.toggleAttribute('data-behind', !open() && i > 0);
    el.toggleAttribute('data-hidden', !open() && i >= VISIBLE);
  });
  region.toggleAttribute('data-open', open());
  region.style.height = front ? `${open() ? y - GAP : front.h}px` : '';
  run();
}

/* Время идёт, только пока человек видит вкладку и не держит на стопке курсор. */
function run() {
  const paused = document.hidden || open();
  for (const item of list) {
    if (paused && item.timer) {
      clearTimeout(item.timer);
      item.timer = null;
      item.left -= performance.now() - item.since;
    } else if (!paused && !item.timer) {
      item.since = performance.now();
      item.timer = setTimeout(() => dismiss(item), Math.max(item.left, 600));
    }
  }
}

function dismiss(item) {
  if (!list.includes(item)) return;
  clearTimeout(item.timer);
  const { el } = item;
  const held = el.contains(document.activeElement);
  const behind = el.hasAttribute('data-behind');
  list = list.filter(one => one !== item);
  el.dataset.state = behind ? 'fade' : 'out';
  el.setAttribute('aria-hidden', 'true');   // уже прочитано
  if (held) {
    const next = list[0]?.el.querySelector('.ekh-toast__close');
    if (next) next.focus();
    else { focused = false; item.from?.focus?.({ preventScroll: true }); }
  }
  if (!list.length) hovered = false;
  layout();
  // Узел уходит, только когда доиграл выход; без движения переходов нет.
  const exits = el.getAnimations();
  Promise.allSettled(exits.map(one => one.finished)).then(() => el.remove());
}

/* Смахнуть можно вверх (или вниз у нижней стопки) и в обе стороны. Против
   хода карточка тянется с трудом и возвращается. */
function swipe(item) {
  const { el } = item;
  let start = null;

  const move = e => {
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!start.axis) {
      if (Math.hypot(dx, dy) < 4) return;
      start.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      el.toggleAttribute('data-swiping', true);
    }
    const away = region.dataset.side === 'top' ? -1 : 1;
    start.d = start.axis === 'x' ? dx : dy;
    start.ok = start.axis === 'x' || Math.sign(dy) === away;
    const shown = start.ok ? start.d : Math.sign(start.d) * Math.sqrt(Math.abs(start.d)) * 1.6;
    el.style.setProperty(`--d${start.axis}`, `${shown}px`);
  };

  const end = () => {
    if (!start) return;
    const { axis, d = 0, ok, at } = start;
    start = null;
    el.removeAttribute('data-swiping');
    if (!axis) return;
    const speed = Math.abs(d) / Math.max(performance.now() - at, 1);
    if (ok && (Math.abs(d) > FAR || (speed > FLICK && Math.abs(d) > 12))) {
      if (axis === 'x') el.style.setProperty('--dx', `${Math.sign(d) * (item.w + 40)}px`);
      dismiss(item);
      if (axis === 'x') el.dataset.state = 'fade';
      return;
    }
    el.style.removeProperty(`--d${axis}`);
  };

  el.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button')) return;
    start = { x: e.clientX, y: e.clientY, at: performance.now(), axis: null };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', e => { if (start) move(e); });
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/* toast('Скопировано', { kind: 'success' })
   kind        success | error | warn | info
   text        вторая строка: что из этого следует или что делать дальше
   duration    мс; по умолчанию дольше у ошибок и у сообщений в две строки
   closeLabel  имя крестика для скринридера, на языке экрана */
export function toast(message, { kind = 'info', text = '', duration = 0, closeLabel = 'Закрыть' } = {}) {
  const host = getRegion();
  const ms = duration || (kind === 'error' || text ? 6000 : 4000);

  // Тот же ответ на то же действие: прежняя карточка просто живёт дальше.
  const same = list[0];
  if (same && same.key === `${kind}|${message}|${text}`) {
    clearTimeout(same.timer);
    same.timer = null;
    same.left = ms;
    run();
    return same.el;
  }

  const el = document.createElement('div');
  el.className = `ekh-toast ekh-toast--${kind}`;
  if (kind === 'error') el.setAttribute('role', 'alert');

  const body = document.createElement('div');
  body.className = 'ekh-toast__body';
  const title = document.createElement('p');
  title.className = 'ekh-toast__title';
  title.textContent = message;
  body.append(title);
  if (text) {
    const more = document.createElement('p');
    more.className = 'ekh-toast__text';
    more.textContent = text;
    body.append(more);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'ekh-toast__close';
  close.setAttribute('aria-label', closeLabel);
  close.append(strokes(['M7 7l10 10', 'M17 7 7 17']));

  el.append(glyph(kind), body, close);
  host.append(el);

  const item = { el, key: `${kind}|${message}|${text}`, w: el.offsetWidth, h: el.offsetHeight, left: ms, timer: null, since: 0, from: null };
  close.addEventListener('focus', e => { if (e.relatedTarget && !host.contains(e.relatedTarget)) item.from = e.relatedTarget; });
  close.addEventListener('click', () => dismiss(item));
  swipe(item);
  list.unshift(item);
  layout();
  return el;
}
