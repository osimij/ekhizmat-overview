const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
document
  .querySelectorAll('[data-close]')
  .forEach((b) => (b.onclick = () => b.closest('dialog').close()));
const tj = 'ҒҚҲҶӢӮ',
  cy = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ',
  latin = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const groups = [
  ['Tajik', tj + tj.toLowerCase()],
  ['Cyrillic', cy + cy.toLowerCase()],
  ['Latin', latin + latin.toLowerCase()],
  ['Numbers & symbols', '0123456789№.,:;!?-–—…«»()[]/@#%+=$€₽&'],
];
const alphabet = groups.map((g) => g[1]).join('');
const defaults = () => Object.fromEntries(Object.keys(studies).map((name) => [name, {}]));
let edits = defaults(),
  family = 'NavJovid',
  letter = 'a',
  weight = 570,
  selection = new Set(),
  filtered = false;
let undo = [],
  redo = [],
  compare = false,
  nodes = true,
  bend = false,
  custom = false,
  dirty = false;
let drag = null,
  space = false,
  camera = null,
  zoom = 1,
  pan = [0, 0],
  timer,
  renderTimer,
  generation = 0,
  currentFont,
  lastTap;
const study = () => studies[family],
  gid = () => study().map[letter],
  base = () => study().glyphs[gid()];
const working = () => edits[family][gid()] || base();
const shown = () => (compare ? base() : working());
const list = () => [...alphabet].filter((c) => study().map[c] != null);
const interpolate = (a, b, c) =>
  weight < 400 ? a + ((b - a) * (400 - weight)) / 100 : a + ((c - a) * (weight - 400)) / 400;
const xy = (p) => [interpolate(p[1], p[3], p[5]), interpolate(p[2], p[4], p[6])];
const selected = (g = working()) => g.c.flat().filter((p, i) => !selection.size || selection.has(i));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const chosen = (g = working()) => bounds(selected(g).map(xy));
const snap = (x) => round(x / Number($('snap').value)) * Number($('snap').value);
const inField = (e) =>
  e.target.matches('input,textarea,select') || document.querySelector('dialog[open]');
function notify(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 3200);
}
function valid(g) {
  return (
    g &&
    Array.isArray(g.a) &&
    g.a.length === 3 &&
    g.a.every((v) => Number.isInteger(v) && v > 0 && v <= 10000) &&
    Array.isArray(g.c) &&
    g.c.length > 0 &&
    g.c.length <= 60 &&
    g.c.flat().length < 1200 &&
    g.c.every(
      (c) =>
        Array.isArray(c) &&
        c.length >= 3 &&
        c.every(
          (p) =>
            Array.isArray(p) &&
            p.length === 7 &&
            (p[0] === 1 || p[0] === 0) &&
            p.every((v) => Number.isInteger(v) && Math.abs(v) <= 10000),
        ),
    )
  );
}
function put(g) {
  if (!g || same(g, base())) delete edits[family][gid()];
  else edits[family][gid()] = g;
}
function finish(before, after) {
  if (!valid(after)) {
    selection.clear();
    put(before);
    notify('That change is outside the editable range.');
    redraw();
    return;
  }
  put(after);
  if (!same(before, after)) {
    undo.push({ family, letter, before, after });
    if (undo.length > 150) undo.shift();
    redo = [];
    dirty = true;
  }
  redraw();
}
function modify(fn) {
  if (compare || drag) return;
  const old = working(),
    g = clone(old);
  fn(g);
  finish(old, g);
}
function historyStep(back) {
  if (drag) return;
  const action = (back ? undo : redo).pop();
  if (!action) return;
  (back ? redo : undo).push(action);
  const changed = family !== action.family || letter !== action.letter;
  family = action.family;
  letter = action.letter;
  selection.clear();
  compare = false;
  put(back ? action.before : action.after);
  dirty = true;
  if (changed) {
    fit();
    example();
  }
  redraw();
}
function fitExample() {
  if (custom || !$('words').clientWidth) return;
  const words = $('words');
  let size = 54;
  do {
    root.style.setProperty('--testsize', size + 'px');
    if (words.scrollWidth <= words.clientWidth + 1 || size <= 16) break;
    size -= 2;
  } while (true);
  $('size').value = size;
  $('size').nextElementSibling.value = size + ' px';
  $('size').style.setProperty('--fill', (100 * (size - 14)) / 86 + '%');
}
function example() {
  if (custom) return;
  const samples = [
    ...(family === 'Davr' ? ['Control every update', 'Davr', 'Давр', 'Хизматрасонӣ'] : []),
    'Тоҷикистон',
    'ҳуҷҷат',
    'Ҷаҳон',
    'Душанбе',
    'Ҳуҷҷатҳо',
    'Ӯзбекистон',
    'Рӯдакӣ',
    'Ӣӣ',
    'Маърифат',
    'Шаҳрванд',
    'Қонун',
    'Ғунча',
    'Боғ',
    'рақамӣ',
    'нақлиёт',
    'Маълумот',
    'дархост',
    'зиёрат',
    'Хизмат',
    'андоз',
    'оила',
    'Заявление',
    'Документы',
    'Семья',
    'Платёж',
    'Россия',
    'Москва',
    'услуга',
    'Паспорт',
    'ёжику',
    'Здоровье',
    'Профиль',
    'eKhizmat',
    'Dushanbe',
    'Anor',
    'Monday',
    'Application',
    'Digital',
    'Family',
    'Passport',
    'Citizen',
    'Identity',
    'Service',
    'Quick',
    'Work',
    'Youth',
    'Visa',
    'Request',
    'Book',
    'Example',
    'Zarafshon',
    '0123456789',
  ];
  const words = samples.filter((s) => s.includes(letter));
  $('words').value = words.length
    ? words.slice(0, 2).join('  ')
    : letter + '   ' + letter + letter + '   ' + letter.toUpperCase() + letter.toLowerCase();
  $('words').scrollLeft = 0;
  fitExample();
}
function choose(c, close = true) {
  if (drag || !list().includes(c)) return;
  lastTap = null;
  letter = c;
  selection.clear();
  compare = false;
  nodes = true;
  fit();
  example();
  redraw();
  if (close) {
    document.querySelector('main').dataset.panel = 'workspace';
    panels();
    $('canvas').focus({ preventScroll: true });
  }
}
function populate() {
  const letters = $('letters'),
    query = $('find').value.trim().normalize('NFC');
  const pos = letters.scrollTop;
  letters.replaceChildren();
  for (const [title, alphabet] of groups) {
    const row = document.createElement('div');
    row.className = 'alphabet';
    for (const c of alphabet) {
      const id = study().map[c],
        modified = !!edits[family][id];
      if (id == null || (query && !query.includes(c)) || (filtered && !modified)) continue;
      const button = document.createElement('button');
      button.textContent = c;
      button.dataset.char = c;
      button.title = title + ' · ' + c;
      button.setAttribute('aria-pressed', c === letter);
      button.classList.toggle('modified', modified);
      button.onclick = () => choose(c);
      row.append(button);
    }
    if (row.childElementCount) {
      const label = document.createElement('h3');
      label.textContent = title;
      letters.append(label, row);
    }
  }
  if (!letters.firstChild) {
    const msg = document.createElement('h3');
    msg.textContent = filtered ? 'No matching edits yet.' : 'No matching letters.';
    letters.append(msg);
  }
  letters.scrollTop = pos;
  $('changed').setAttribute('aria-pressed', filtered);
  $('count').textContent = Object.keys(edits[family]).length;
}
async function preview() {
  const gen = ++generation;
  try {
    const data = compileFont(study(), compare ? {} : edits[family], study().name + ' Draft');
    const font = new FontFace('Studio' + gen, data, { weight: '300 800' });
    await font.load();
    if (gen !== generation) return;
    document.fonts.add(font);
    root.style.setProperty('--preview', font.family);
    if (currentFont) document.fonts.delete(currentFont);
    const first = !currentFont;
    currentFont = font;
    if (first) fitExample();
  } catch (e) {
    console.error(e);
    notify('Preview did not load. Undo the last edit and try again.');
  }
}
function schedulePreview() {
  if (!renderTimer)
    renderTimer = setTimeout(() => {
      renderTimer = null;
      preview();
    }, 55);
}
function values() {
  const g = shown(),
    b = compare ? bounds(g.c.flat().map(xy)) : chosen(g);
  const outside = bounds(g.c.flat().map(xy)),
    width = round(interpolate(...g.a));
  for (const [id, num] of Object.entries({
    px: b.l,
    py: b.b,
    sw: b.w,
    sh: b.h,
    left: outside.l,
    right: width - outside.r,
  })) {
    if (document.activeElement !== $(id)) $(id).value = round(num);
    $(id).disabled = compare || ((id === 'sw' || id === 'sh') && num < 1);
  }
  const n = selection.size;
  $('what').textContent = !n
    ? 'Whole letter'
    : n === 1
      ? selected()[0]?.[0]
        ? 'Anchor point'
        : 'Curve handle'
      : n + ' points';
  $('clear').hidden = !n;
  $('pointActions').hidden = !n;
  $('alignment').hidden = n !== 2;
  $('centerPart').hidden = true;
  if (n > 2 && n < g.c.flat().length) {
    let offset = 0;
    for (const c of g.c) {
      if (n === c.length && c.every((p, i) => selection.has(i + offset))) $('centerPart').hidden = false;
      offset += c.length;
    }
  }
  $('sw').parentElement.hidden = $('sh').parentElement.hidden = n === 1;
  $('convert').hidden = n !== 1;
  if (n === 1) $('convert').textContent = selected()[0]?.[0] ? 'Make curve' : 'Make corner';
  $('advance').textContent = width;
  $('weight').value = weight;
  $('wValue').value = weight;
  root.style.setProperty('--w', weight);
  $('family').value = family;
  $('selectedLetter').textContent = letter;
  $('scriptName').textContent = groups.find((g) => g[1].includes(letter))[0].split(' &')[0];
  $('unicode').textContent = 'U+' + letter.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  $('reset').disabled = compare || !edits[family][gid()];
  $('compare').setAttribute('aria-pressed', compare);
  $('badge').hidden = !compare;
  $('nodes').setAttribute('aria-pressed', nodes && !bend);
  $('bend').setAttribute('aria-pressed', nodes && bend);
  $('proofMode').setAttribute('aria-pressed', !nodes);
  $('bend').disabled = $('proofMode').disabled = compare;
  $('stage').classList.toggle('bending', bend && nodes && !compare);
  $('join').hidden = true;
  if (n === 1 && selected(g).length) {
    const { c, i } = contourAt(g, [...selection][0]);
    $('join').hidden = !(c[i][0] && (!neighbor(c, i - 1)[0] || !neighbor(c, i + 1)[0]));
  }
  $('styleName').textContent = ['Light', 'Regular', 'Medium', 'Semibold', 'Bold', 'Extra bold'][
    round((weight - 300) / 100)
  ];
  $('nodes').disabled = compare;
  $('status').textContent = dirty ? 'Unsaved edits' : '';
  $('hint').textContent =
    drag?.kind === 'move' && drag.moved
      ? drag.free
        ? 'Release Option to restore snapping'
        : drag.lock
          ? drag.lock.label + ' · Release Shift for free direction'
          : 'Shift locks direction · Option releases magnets'
      : compare
        ? 'Showing the original · Click Original to return'
        : !nodes
          ? 'Click anywhere on the canvas to edit'
          : bend
            ? 'Pull an edge to bend it · Shift locks direction'
            : n
              ? 'Arrows to nudge · Shift for 10 · Esc to deselect'
              : matchMedia('(pointer: coarse)').matches
                ? 'Hold to select · Drag to pan · Tap to preview'
                : 'Drag to select · Two fingers to pan · Click to preview';
  for (const slider of [$('weight'), $('size')])
    slider.style.setProperty(
      '--fill',
      (100 * (slider.value - slider.min)) / (slider.max - slider.min) + '%',
    );
}
function redraw() {
  values();
  populate();
  draw();
  schedulePreview();
}
function fit() {
  camera = null;
  zoom = 1;
  pan = [0, 0];
}
const screen = (p) => [camera.ox + p[0] * camera.s, camera.oy - p[1] * camera.s];

function pointer(e) {
  const r = $('canvas').getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}
const mid = (p, q, t = 0.5) => p.map((v, i) => (i ? v + (q[i] - v) * t : 1));
function explicit(c) {
  const result = [];
  c.forEach((p, i) => {
    result.push(p);
    const next = c[(i + 1) % c.length];
    if (!p[0] && !next[0]) result.push(mid(p, next));
  });
  if (!result[0][0]) result.unshift(result.pop());
  return result;
}
const line = (a, b, cls) =>
  '<line class="' + cls + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
function draw() {
  const svg = $('canvas'),
    { width: W, height: H } = svg.getBoundingClientRect();
  if (!W || !H) return;
  const studyData = study(),
    g = shown(),
    pts = g.c.flat(),
    edit = nodes && !compare;
  svg.classList.toggle('selecting', edit);
  if (!camera || camera.W !== W || camera.H !== H) {
    const b = bounds(working().c.flat().map(xy));
    const scale = Math.min(
      (W - Math.min(W * 0.32, 165)) / Math.max(b.w, studyData.em * 0.34),
      (H - Math.min(H * 0.32, 128)) / Math.max(b.h, studyData.em * 0.5),
    );
    if (camera && (zoom !== 1 || pan.some(Boolean))) {
      // Keep the same place on the outline at the center during a layout change.
      pan = pan.map((value) => (value * scale) / camera.scale);
      camera = { ...camera, W, H, scale };
    } else {
      camera = { W, H, scale, cx: (b.l + b.r) / 2, cy: (b.t + b.b) / 2 };
    }
  }
  const s = (camera.s = camera.scale * zoom);
  camera.ox = W / 2 - camera.cx * s + pan[0];
  camera.oy = H / 2 + camera.cy * s + pan[1];
  $('fit').textContent = round(zoom * 100) + '%';
  const step = Number($('snap').value);
  const grid = step === 1 ? 20 : Math.max(1, Math.ceil(12 / (step * s))) * step * s;
  let guides = '',
    d = '',
    hits = '',
    arms = '',
    handles = '',
    filled = '';
  if ($('guides').checked && edit) {
    guides =
      '<defs><pattern id="dots" patternUnits="userSpaceOnUse" x="' +
      (camera.ox - 1) +
      '" y="' +
      (camera.oy - 1) +
      '" width="' +
      grid +
      '" height="' +
      grid +
      '"><circle class="gridDot" cx="1" cy="1" r=".8"/></pattern></defs><rect width="100%" height="100%" fill="url(#dots)" opacity=".64"/>';
    const labels = metrics();
    for (const [y, label] of labels) {
      const v = screen([0, y])[1];
      if (v < 0 || v > H) continue;
      guides += line([0, v], [W, v], y === 0 ? 'guide solid' : 'guide');
      if (v > 18 && v < H - 55 && W > 470)
        guides += '<text class="guideLabel" x="14" y="' + (v - 7) + '">' + label + '</text>';
    }
    for (const x of [0, interpolate(...g.a)]) {
      const u = screen([x, 0])[0];
      guides += line([u, 0], [u, H], 'guide side');
    }
  }
  g.c.forEach((raw, ci) => {
    const c = explicit(raw),
      n = c.length;
    const loc = (i) => screen(xy(c[i % n]));
    let path = 'M' + loc(0);
    for (let i = 0; i < n; ) {
      const start = i,
        a = loc(i);
      let command;
      if (c[(i + 1) % n][0]) {
        command = 'L' + loc(i + 1);
        i++;
      } else {
        const q = loc(i + 1),
          end = loc(i + 2);
        command = 'Q' + q + ' ' + end;
        i += 2;
        arms += line(a, q, 'arm') + line(q, end, 'arm');
      }
      path += command;
      hits +=
        '<path class="hit" data-ci="' + ci + '" data-seg="' + start + '" d="M' + a + command + '"/>';
    }
    d += path + 'Z';
    filled += '<path data-body="' + ci + '" d="' + path + 'Z" fill="transparent"/>';
  });
  if (edit)
    pts.forEach((p, i) => {
      const [x, y] = screen(xy(p)),
        sel = selection.has(i);
      const common =
        ' class="handle ' + (p[0] ? '' : 'control ') + (sel ? 'chosen' : '') + '" pointer-events="none"';
      handles +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')">' +
        (sel ? '<circle class="ring" r="10"/>' : '') +
        '<circle class="grip" data-point="' +
        i +
        '" r="8"/>' +
        (p[0]
          ? '<rect x="-4" y="-4" width="8" height="8" rx="1"' + common + '/>'
          : '<circle r="3.8"' + common + '/>') +
        '</g>';
    });
  let direction = '';
  if (drag?.lock) {
    const { origin, vector } = drag.lock;
    const from = screen(origin);
    const along = (n) => [from[0] + n * vector[0], from[1] - n * vector[1]];
    direction = line(along(-W - H), along(W + H), 'snap-line');
  }
  const magnetGuides = feedback();
  const ghost =
    drag?.travel && drag.originalPath ? '<path class="ghost" d="' + drag.originalPath + '"/>' : '';
  svg.innerHTML =
    guides +
    ghost +
    '<path id="letterInk" class="shape" style="pointer-events:none" d="' +
    d +
    '"/>' +
    (edit
      ? // Clip contour targets to real ink. The hole inside an o is blank canvas too.
        '<clipPath id="inkClip"><use href="#letterInk"/></clipPath><g clip-path="url(#inkClip)">' +
        filled +
        '</g><path class="edge" d="' +
        d +
        '"/>' +
        hits +
        arms +
        direction +
        magnetGuides +
        handles
      : '');
}
function zoomAt(next, focus) {
  if (!camera || drag) return;
  const { W, H } = camera,
    ratio = clamp(next, 0.4, 10) / zoom;
  const [x, y] = focus || [W / 2, H / 2];
  pan = [pan[0] * ratio + (x - W / 2) * (1 - ratio), pan[1] * ratio + (y - H / 2) * (1 - ratio)];
  zoom = clamp(next, 0.4, 10);
  draw();
}
function shiftPoints(g, dx, dy, all = false) {
  for (const p of all ? g.c.flat() : selected(g)) {
    for (let k = 1; k < 7; k += 2) {
      p[k] += dx;
      p[k + 1] += dy;
    }
  }
}
function adjust(id, value) {
  if (!Number.isInteger(value)) return values();
  modify((g) => {
    const b = chosen(g),
      axis = id === 'px' || id === 'sw' ? 1 : 2;
    const min = axis === 1 ? b.l : b.b,
      len = axis === 1 ? b.w : b.h;
    if (id === 'px' || id === 'py') {
      shiftPoints(g, axis === 1 ? value - round(min) : 0, axis === 2 ? value - round(min) : 0);
      if (selection.size === 1 && enabled('smooth')) keepSmooth(working(), g, [...selection][0]);
    } else if (id === 'sw' || id === 'sh') {
      if (value < 1 || !len) return;
      const pts = selected(g);
      for (let j = axis; j <= 6; j += 2) {
        const edge = Math.min(...pts.map((p) => p[j]));
        for (const p of pts) p[j] = round(edge + ((p[j] - edge) * value) / len);
      }
    } else {
      const box = bounds(g.c.flat().map(xy)),
        advance = round(interpolate(...g.a));
      const dx = value - round(id === 'left' ? box.l : advance - box.r);
      if (id === 'left') shiftPoints(g, dx, 0, true);
      g.a = g.a.map((w) => w + dx);
    }
  });
}
for (const id of ['px', 'py', 'sw', 'sh', 'left', 'right']) {
  $(id).onchange = () => adjust(id, $(id).valueAsNumber);
  $(id).onkeydown = (e) => {
    if (e.key === 'Enter') $(id).blur();
  };
  $(id).onblur = () => requestAnimationFrame(values);
}
function split(ci, i, at) {
  modify((g) => {
    const c = explicit(g.c[ci]),
      a = c[i],
      q = c[(i + 1) % c.length],
      b = c[(i + 2) % c.length];
    let t = 0.5,
      dist = Infinity;
    for (let v = 0.03; v < 0.98; v += 0.01) {
      const candidate = q[0] ? mid(a, q, v) : mid(mid(a, q, v), mid(q, b, v), v);
      const [x, y] = screen(xy(candidate)),
        d = Math.hypot(x - at[0], y - at[1]);
      if (d < dist) {
        dist = d;
        t = v;
      }
    }
    const u = mid(a, q, t),
      v = mid(q, b, t),
      atIndex = i + (q[0] ? 1 : 2);
    if (q[0]) c.splice(i + 1, 0, u);
    else c.splice(i + 1, 1, [0, ...u.slice(1)], mid(u, v, t), [0, ...v.slice(1)]);
    g.c[ci] = c.map((p) => p.map(round));
    selection = new Set([g.c.slice(0, ci).flat().length + atIndex]);
  });
}
function removePoints() {
  if (!selection.size) return;
  modify((g) => {
    let i = 0;
    const next = g.c.map((c) => c.filter(() => !selection.has(i++))).filter((c) => c.length > 0);
    if (!next.length || next.some((c) => c.length < 3)) {
      notify('Keep at least three points in a contour.');
      return;
    }
    g.c = next;
    selection.clear();
  });
}

const canvas = $('canvas');
canvas.onpointerdown = (e) => {
  if (drag || e.button === 2) return;
  e.preventDefault();
  canvas.focus({ preventScroll: true });
  const start = pointer(e);
  let d = e.target.dataset;
  if (nodes && !compare && !bend) {
    // Pick the nearest handle even where hit areas overlap on a tight curve.
    let radius = e.pointerType === 'touch' ? 15 : 9;
    working()
      .c.flat()
      .forEach((p, i) => {
        const [x, y] = screen(xy(p)),
          dist = Math.hypot(x - start[0], y - start[1]);
        if (dist < radius) {
          d = { point: i };
          radius = dist;
        }
      });
  }
  const previous = lastTap;
  lastTap = null;
  const forcePan = space || e.button === 1 || !nodes || compare;
  const background = d.point == null && d.body == null && d.ci == null;
  // Trackpads report a physical click as a mouse press, and two-finger movement as wheel events.
  const touchPan = background && e.pointerType === 'touch' && !e.shiftKey;
  const previewOnClick =
    e.button === 0 && !space && !compare && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey;
  if (forcePan || touchPan) {
    drag = { kind: 'pan', pan: [...pan], previewOnClick };
    if (!forcePan) {
      // A stationary hold replaces Shift for people without a keyboard.
      const gesture = drag;
      gesture.hold = setTimeout(() => {
        if (drag !== gesture || gesture.moved) return;
        gesture.kind = 'box';
        gesture.previewOnClick = false;
        gesture.previous = new Set(selection);
        gesture.add = gesture.previous;
        canvas.classList.remove('moving');
        $('hint').textContent = 'Drag to select points';
        const box = $('marquee');
        box.hidden = false;
        Object.assign(box.style, {
          left: start[0] - 6 + 'px',
          top: start[1] - 6 + 'px',
          width: '12px',
          height: '12px',
        });
      }, 400);
    }
  } else if (d.point != null) {
    const i = Number(d.point);
    // Defer Shift-click toggling until we know whether this is a drag.
    const alreadySelected = selection.has(i);
    if (!alreadySelected && !e.shiftKey) selection.clear();
    selection.add(i);
    drag = {
      kind: 'move',
      anchor: i,
      toggle: e.shiftKey && alreadySelected,
      isolate: e.shiftKey && !alreadySelected,
    };
  } else if (bend && d.ci != null) {
    drag = startBend(Number(d.ci), Number(d.seg), start);
  } else if (d.body != null || d.ci != null) {
    const ci = Number(d.body ?? d.ci),
      seg = Number(d.seg);
    if (d.seg != null) {
      if (
        previous &&
        previous.ci === ci &&
        previous.seg === seg &&
        performance.now() - previous.time < 420 &&
        Math.hypot(start[0] - previous.start[0], start[1] - previous.start[1]) < 6
      ) {
        split(ci, seg, start);
        return;
      }
      lastTap = { ci, seg, start, time: performance.now() };
    }
    const g = working(),
      offset = g.c.slice(0, ci).flat().length;
    if (!e.shiftKey) selection.clear();
    g.c[ci].forEach((_, i) => selection.add(offset + i));
    drag = { kind: 'move', anchor: offset, isolate: e.shiftKey, contour: g.c[ci].length };
  } else {
    const previous = new Set(selection);
    drag = { kind: 'box', previous, add: e.shiftKey ? previous : [], previewOnClick };
  }
  Object.assign(drag, {
    id: e.pointerId,
    start,
    before: working(),
    originalPath: canvas.querySelector('.shape').getAttribute('d'),
  });
  canvas.setPointerCapture(e.pointerId);
  if (drag.kind === 'pan') return;
  values();
  draw();
};
function updateModifiers(e) {
  if (!['Shift', 'Alt'].includes(e.key) || e.repeat || drag?.kind !== 'move' || !drag.moved) return;
  moveSelection(e.shiftKey, e.altKey);
  values();
  draw();
}
window.addEventListener('keydown', updateModifiers);
window.addEventListener('keyup', updateModifiers);
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const pos = pointer(e),
    [x, y] = drag.start,
    dx = pos[0] - x,
    dy = pos[1] - y;
  const threshold = e.pointerType === 'touch' && drag.kind === 'pan' ? 5 : 2;
  if (!drag.moved && Math.hypot(dx, dy) < threshold) return;
  if (!drag.moved && drag.isolate) {
    selection = new Set(Array.from({ length: drag.contour ?? 1 }, (_, i) => drag.anchor + i));
  }
  drag.moved = true;
  lastTap = null;
  if (drag.kind === 'pan') {
    canvas.classList.add('moving');
    pan = [drag.pan[0] + dx, drag.pan[1] + dy];
    draw();
    return;
  } else if (drag.kind === 'move') {
    drag.delta = [dx / camera.s, -dy / camera.s];
    moveSelection(e.shiftKey, e.altKey);
  } else {
    const el = $('marquee');
    el.hidden = false;
    const l = Math.min(x, pos[0]),
      t = Math.min(y, pos[1]);
    Object.assign(el.style, {
      left: l + 'px',
      top: t + 'px',
      width: Math.abs(dx) + 'px',
      height: Math.abs(dy) + 'px',
    });
    selection = new Set(drag.add);
    working()
      .c.flat()
      .forEach((p, i) => {
        const [a, b] = screen(xy(p));
        if (a >= l && a <= l + Math.abs(dx) && b >= t && b <= t + Math.abs(dy)) selection.add(i);
      });
  }
  values();
  draw();
};
function release(cancel = false) {
  if (!drag) return;
  const ended = drag;
  clearTimeout(ended.hold);
  drag = null;
  $('marquee').hidden = true;
  canvas.classList.remove('moving');
  if (canvas.hasPointerCapture(ended.id)) canvas.releasePointerCapture(ended.id);
  if (!cancel && !ended.moved && ended.previewOnClick) {
    togglePreview();
    return;
  }
  if (ended.kind === 'pan') {
    if (cancel) {
      pan = ended.pan;
      draw();
    }
    return;
  }
  if (ended.kind === 'box') {
    if (cancel) selection = ended.previous;
    values();
    draw();
    return;
  }
  if (ended.toggle && !ended.moved && !cancel) {
    selection.delete(ended.anchor);
    values();
    draw();
  }
  if (ended.kind === 'move' && ended.moved) {
    if (cancel || (ended.bend && ended.travel?.every((v) => v === 0))) {
      if (ended.previous) selection = ended.previous;
      put(ended.before);
      redraw();
    } else finish(ended.before, working());
  }
}
canvas.onpointerup = (e) => {
  if (e.pointerId === drag?.id) release();
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.pointerId === drag?.id) release(true);
};
// Keep native scroll momentum and fractional movement in both axes. Pinches
// arrive as Ctrl+wheel in Chromium and as gesture events in Safari.
let gestureZoom = null;
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (!camera || drag || gestureZoom !== null) return;
    const lines = e.deltaMode === WheelEvent.DOM_DELTA_LINE;
    const pages = e.deltaMode === WheelEvent.DOM_DELTA_PAGE;
    const dx = e.deltaX * (pages ? camera.W : lines ? 16 : 1);
    const dy = e.deltaY * (pages ? camera.H : lines ? 16 : 1);
    if (e.ctrlKey || e.metaKey) {
      zoomAt(zoom * Math.exp(-clamp(dy, -120, 120) * 0.01), pointer(e));
      return;
    }
    pan = [pan[0] - dx, pan[1] - dy];
    draw();
  },
  { passive: false },
);
canvas.addEventListener('gesturestart', (e) => {
  e.preventDefault();
  if (!drag) gestureZoom = zoom;
});
canvas.addEventListener('gesturechange', (e) => {
  e.preventDefault();
  if (gestureZoom !== null && e.scale > 0) zoomAt(gestureZoom * e.scale, pointer(e));
});
canvas.addEventListener('gestureend', (e) => {
  e.preventDefault();
  gestureZoom = null;
});
$('in').onclick = () => zoomAt(zoom * 1.25);
$('out').onclick = () => zoomAt(zoom / 1.25);
$('fit').onclick = () => {
  fit();
  draw();
};
$('guides').onchange = $('snap').onchange = draw;
$('weight').oninput = () => {
  weight = +$('weight').value;
  values();
  draw();
};
$('size').oninput = () => {
  custom = true;
  root.style.setProperty('--testsize', $('size').value + 'px');
  $('size').nextElementSibling.value = $('size').value + ' px';
  $('size').style.setProperty('--fill', (100 * ($('size').value - 14)) / 86 + '%');
};
$('words').oninput = () => {
  custom = true;
};
$('sample').onclick = () => {
  custom = false;
  example();
};
$('clear').onclick = () => {
  selection.clear();
  values();
  draw();
};
$('remove').onclick = removePoints;
$('convert').onclick = () =>
  modify((g) => {
    if (selection.size === 1) selected(g)[0][0] ^= 1;
  });
$('undo').onclick = () => historyStep(true);
$('redo').onclick = () => historyStep(false);
$('reset').onclick = () => {
  selection.clear();
  fit();
  finish(working(), base());
};
function setCanvasTool(showNodes, useBend = bend) {
  if (compare || drag) return;
  nodes = showNodes;
  bend = useBend;
  selection.clear();
  lastTap = null;
  values();
  draw();
}
function togglePreview() {
  setCanvasTool(!nodes);
}
$('nodes').onclick = () => setCanvasTool(true, false);
$('bend').onclick = () => setCanvasTool(true, true);
$('proofMode').onclick = () => setCanvasTool(false);
$('join').onclick = smoothSelected;
$('level').onclick = () => alignPair(1);
$('upright').onclick = () => alignPair(0);
$('centerPart').onclick = centerPart;
$('compare').onclick = () => {
  compare = !compare;
  selection.clear();
  redraw();
};
$('family').onchange = () => {
  family = $('family').value;
  filtered = false;
  $('find').value = '';
  choose(list().includes(letter) ? letter : 'ҷ', false);
};
$('find').oninput = populate;
$('find').onkeydown = (e) => {
  if (e.key === 'Enter') $('letters').querySelector('button')?.click();
};
$('changed').onclick = () => {
  filtered = !filtered;
  populate();
};
function neighboring(direction) {
  const chars = list();
  choose(chars[(chars.indexOf(letter) + direction + chars.length) % chars.length], false);
  $('letters').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
}
$('prev').onclick = () => neighboring(-1);
$('next').onclick = () => neighboring(1);
const compactHeader = matchMedia('(max-width:700px)');
function placeThemeButton() {
  if (compactHeader.matches) $('mobile').append($('theme'));
  else $('help').after($('theme'));
}
compactHeader.addEventListener('change', placeThemeButton);
placeThemeButton();
$('theme').onclick = () => {
  const night = root.dataset.theme !== 'dark';
  root.dataset.theme = night ? 'dark' : 'light';
  $('theme').innerHTML = icon(night ? 'sun' : 'moon');
};
$('help').onclick = () => $('guide').showModal();
// Layout belongs to this tab, independently of the font project and its undo stack.
const workspaceShell = document.querySelector('main');
const desktop = matchMedia('(min-width: 916px)');
const layout = { library: false, inspector: true, proof: true, ...history.state?.studioLayout };
let focusing = false;
let previousPanel;
let layoutTimer;
function syncLayout(animate = false) {
  const focus = focusing;
  $('proof').hidden = focus;
  if (animate && desktop.matches) {
    workspaceShell.classList.add('changing-layout');
    clearTimeout(layoutTimer);
    layoutTimer = setTimeout(() => workspaceShell.classList.remove('changing-layout'), 240);
  }
  for (const [id, button, label] of [
    ['library', 'toggleLibrary', 'letters'],
    ['inspector', 'toggleInspector', 'adjustments'],
    ['proof', 'toggleProof', 'live preview'],
  ]) {
    const visible = !focus && layout[id];
    if (id === 'proof') $('proof').classList.toggle('folded', !visible);
    else {
      const hidden = desktop.matches && !visible;
      workspaceShell.classList.toggle('hide-' + id, hidden);
      $(id).inert = hidden;
    }
    $(button).setAttribute('aria-expanded', visible);
    $(button).title = (visible ? 'Hide ' : 'Show ') + label;
  }
  $('focusMode').setAttribute('aria-pressed', focus);
  $('focusMode').textContent = focus ? 'Restore' : 'Focus';
  $('focusMode').title = (focus ? 'Restore layout' : 'Focus on canvas') + ' (\\)';
}
function togglePanel(id) {
  if (drag) return;
  if (focusing) {
    // Opening one panel from focus leaves the other two out of the way.
    focusing = false;
    layout.library = layout.inspector = layout.proof = false;
  }
  layout[id] = !layout[id];
  syncLayout(true);
  try {
    history.replaceState({ ...history.state, studioLayout: layout }, '');
  } catch {
    /* Some file viewers have no writable history. */
  }
}
$('toggleLibrary').onclick = () => togglePanel('library');
$('toggleInspector').onclick = () => togglePanel('inspector');
$('toggleProof').onclick = () => togglePanel('proof');
$('focusMode').onclick = () => {
  if (drag) return;
  if (!focusing) previousPanel = workspaceShell.dataset.panel;
  focusing = !focusing;
  workspaceShell.dataset.panel = focusing ? 'workspace' : previousPanel;
  panels();
  syncLayout(true);
};
function placeFocusButton() {
  if (desktop.matches) $('toggleInspector').before($('focusMode'));
  else $('mobile').querySelector('[data-panel=inspector]').after($('focusMode'));
  workspaceShell.classList.remove('changing-layout');
  panels();
  syncLayout();
}
function panels() {
  for (const b of document.querySelectorAll('#mobile [data-panel]'))
    b.setAttribute('aria-pressed', !focusing && b.dataset.panel === workspaceShell.dataset.panel);
}
desktop.addEventListener('change', placeFocusButton);
placeFocusButton();
for (const b of document.querySelectorAll('#mobile [data-panel]'))
  b.onclick = () => {
    focusing = false;
    workspaceShell.dataset.panel = b.dataset.panel;
    panels();
    syncLayout();
  };
function download(data, type, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function project() {
  return {
    format: 'eKhizmat Type Studio 1',
    navJovidMap: 'release',
    edits,
    family,
    letter,
    weight,
    custom,
    words: $('words').value,
  };
}
$('save').onclick = () => {
  download(JSON.stringify(project()), 'application/json', 'Type Studio.project.json');
  dirty = false;
  values();
  notify('Project downloaded. Use Open to keep editing it.');
};
$('open').onclick = () => $('file').click();
let pending;
function loadProject(p) {
  // Both earlier study names use the same glyph IDs. Keep custom drawings on import.
  for (const previous of ['Pereval', 'Anor38']) {
    if (p.family === previous) p.family = 'NavJovid';
    if (p.edits && Object.hasOwn(p.edits, previous) && !Object.hasOwn(p.edits, 'NavJovid')) {
      p.edits.NavJovid = p.edits[previous];
    }
  }
  if (
    p.format !== 'eKhizmat Type Studio 1' ||
    !Object.hasOwn(studies, p.family) ||
    !alphabet.includes(p.letter) ||
    [...p.letter].length !== 1 ||
    studies[p.family].map[p.letter] == null ||
    typeof p.words !== 'string' ||
    !Number.isInteger(p.weight) ||
    p.weight < 300 ||
    p.weight > 800
  )
    throw Error();
  const clean = defaults();
  for (const [name, s] of Object.entries(studies)) {
    // Projects made before these families were added have no edits for them.
    if (['Davr', 'NavJovid'].includes(name) && !Object.hasOwn(p.edits, name) && p.family !== name) continue;
    if (!p.edits[name] || typeof p.edits[name] !== 'object') throw Error();
    const allowed = new Set(
      [...alphabet]
        .map((c) => s.map[c])
        .filter(Number.isInteger)
        .map(String),
    );
    for (const [id, g] of Object.entries(p.edits[name])) {
      // Earlier NavJovid projects used Anor's numbering. Match by character.
      let key = id;
      if (name === 'NavJovid' && !p.navJovidMap) {
        const ch = [...alphabet].find((c) => String(studies.Anor.map[c]) === id);
        key = String(s.map[ch]);
      }
      if (!allowed.has(key) || !valid(g)) throw Error();
      clean[name][key] = { a: g.a, c: g.c };
    }
  }
  return () => {
    undo = [];
    redo = [];
    edits = clean;
    family = p.family;
    weight = p.weight;
    dirty = false;
    filtered = false;
    $('find').value = '';
    custom = !!p.custom;
    $('words').value = p.words;
    choose(p.letter);
    notify('Project opened');
  };
}
$('file').onchange = async () => {
  try {
    const file = $('file').files[0];
    if (!file) return;
    if (file.size > 12000000) throw Error();
    pending = loadProject(JSON.parse(await file.text()));
    if (dirty) $('confirm').showModal();
    else pending();
  } catch {
    notify('Choose a valid Type Studio project file.');
  } finally {
    $('file').value = '';
  }
};
$('replace').onclick = () => {
  $('confirm').close();
  pending();
};
$('license').onclick = () => download(study().license, 'text/plain', 'OFL.txt');
$('export').onclick = () => {
  const n = Object.keys(edits[family]).length;
  $('exportdetails').textContent =
    study().name +
    ' · ' +
    n +
    ' edited ' +
    (n === 1 ? 'letter' : 'letters') +
    ' · Variable TTF, 300–800';
  $('exportname').value = study().name + ' Studio';
  $('exportname').setCustomValidity('');
  $('exporter').showModal();
  $('exportname').select();
};
$('exportname').oninput = () => $('exportname').setCustomValidity('');
$('exportform').onsubmit = async (e) => {
  e.preventDefault();
  const field = $('exportname'),
    name = field.value.trim().replace(/ +/g, ' '),
    ps = name.replaceAll(' ', '');
  if (
    !/^[A-Za-z][A-Za-z0-9 ]{1,41}$/.test(name) ||
    /^(Davr|DavrPoster|Monday38|Anor|NavJovid|Pereval|Onest|Manrope)$/i.test(ps)
  ) {
    field.setCustomValidity('Choose a distinct name starting with a Latin letter.');
    field.reportValidity();
    return;
  }
  try {
    const data = compileFont(study(), edits[family], name);
    await new FontFace('CheckExport', data, { weight: '300 800' }).load();
    download(data, 'font/ttf', ps + '.ttf');
    $('exporter').close();
    notify(name + ' downloaded');
  } catch (error) {
    console.error(error);
    field.setCustomValidity('The browser could not read this font. Check your last edit.');
    field.reportValidity();
  }
};
window.addEventListener('beforeunload', (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
});
window.addEventListener('keydown', (e) => {
  const key = e.key,
    cmd = e.metaKey || e.ctrlKey;
  if (!drag && cmd && key.toLowerCase() === 's' && !document.querySelector('dialog[open]')) {
    e.preventDefault();
    $('save').click();
    return;
  }
  if (inField(e)) return;
  if (key === '\\' && !cmd && !e.altKey) {
    e.preventDefault();
    if (!e.repeat) $('focusMode').click();
    return;
  }
  if (key === 'Escape') {
    if (drag?.kind === 'pan' || drag?.kind === 'box') {
      release(true);
      return;
    }
    if (focusing && !drag && !selection.size && !compare) {
      $('focusMode').click();
      return;
    }
    release(true);
    selection.clear();
    compare = false;
    redraw();
    return;
  }
  if (drag) return;
  if (cmd) {
    if (key.toLowerCase() === 'z') {
      e.preventDefault();
      historyStep(!e.shiftKey);
    }
    if (key.toLowerCase() === 'a' && nodes && !compare) {
      e.preventDefault();
      selection = new Set(
        working()
          .c.flat()
          .map((p, i) => i),
      );
      values();
      draw();
    }
    return;
  }
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[key];
  if (arrow) {
    e.preventDefault();
    const step = e.shiftKey ? 10 : 1;
    if (!nodes) return;
    modify((g) => {
      shiftPoints(g, step * arrow[0], step * arrow[1]);
      if (selection.size === 1 && enabled('smooth') && !e.altKey)
        keepSmooth(working(), g, [...selection][0]);
    });
  } else if (key === 'Backspace' || key === 'Delete') {
    e.preventDefault();
    removePoints();
  } else if (key === ' ') {
    if (e.target.closest('button')) return;
    e.preventDefault();
    space = true;
    canvas.classList.add('grab');
  } else if (key === '?') $('help').click();
  else if (key === '0') $('fit').click();
  else if (key === 'p' || key === 'P') togglePreview();
  else if (key === 'o' || key === 'O') $('compare').click();
  else if (key === '+' || key === '=') $('in').click();
  else if (key === '-') $('out').click();
  else if (list().includes(key)) {
    choose(key);
    $('letters').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  }
});
function ungrab() {
  space = false;
  canvas.classList.remove('grab');
}
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') ungrab();
});
window.addEventListener('blur', () => {
  gestureZoom = null;
  ungrab();
  release(drag?.kind === 'pan' || drag?.kind === 'box');
});
new ResizeObserver(() => {
  draw();
  fitExample();
}).observe($('stage'));
example();
redraw();
