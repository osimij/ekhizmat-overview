/* ============================================================
   face-scan.js — сверка лица: голова тонкой линией.

   Голова объёмная: она ведёт лицом по кругу, как просят перед камерой.
   Лицо ничьё — ни волос, ни бровей, ни век: не мужчина, не женщина и не
   гражданин, которого сверяют. По контуру бежит свет — по нему видно, что
   сверка идёт. Совпало — голова выпрямляется и улыбается, контур смыкается в
   круг, улыбка становится галочкой. Не совпало — голова качает «нет», контур
   рвётся и краснеет: разрыв виден и без цвета.

   Снимка гражданина здесь нет и быть не может: голова одна на всех
   (face-model.js). Цвета — из токенов. Цикл живёт, только пока узел на
   странице и есть что двигать. При «уменьшить движение» — готовый кадр
   каждого состояния.
   ============================================================ */
import { loadFace, RIM } from './face-model.js';

const TAU = Math.PI * 2;
const UNIT = 0.385;                     // единица модели в долях ширины рисунка
const MIDDLE = -0.17;                   // высота модели, которая стоит в центре рисунка
const RING = 1.1;                       // радиус круга, в который смыкается контур
const WIDTH = 0.0275;                   // толщина линии: 2.5px при ширине 240
const LAP = 3;                          // секунд на круг света
const DASHES = 11;                      // на столько частей рвётся контур
const JOINT = 12;                       // на стольких точках шеи сходит сдвиг к щеке
const GAP = 0.06;                       // просвет между ухом и линиями, которые уходят за него
const CHECK = [[-0.36, -0.17], [-0.1, -0.43], [0.38, 0.09]];

const near = (from, to, dt, speed) => from + (to - from) * (1 - Math.exp(-dt * speed));
const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const rgba = (c, a = 1) => `rgba(${c.map(Math.round).join()},${a})`;

const arm = Math.hypot(CHECK[1][0] - CHECK[0][0], CHECK[1][1] - CHECK[0][1]);
const leg = Math.hypot(CHECK[2][0] - CHECK[1][0], CHECK[2][1] - CHECK[1][1]);
const onCheck = share => {
  const far = share * (arm + leg);
  return far < arm ? blend(CHECK[0], CHECK[1], far / arm) : blend(CHECK[1], CHECK[2], (far - arm) / leg);
};
const circle = i => {
  const a = TAU * (i + 1 / 12) / RIM;
  return [RING * Math.cos(a), MIDDLE + RING * Math.sin(a)];
};

/* Ближайшая к точке точка замкнутой линии и расстояние до неё; внутри линии
   расстояние отрицательное. */
function nearest([x, y], line) {
  let best = Infinity, at = line[0], inside = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i, i += 1) {
    const [ax, ay] = line[j], [bx, by] = line[i];
    const dx = bx - ax, dy = by - ay;
    const k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
    const on = [ax + dx * k, ay + dy * k];
    const far = Math.hypot(on[0] - x, on[1] - y);
    if (far < best) { best = far; at = on; }
    if ((ay > y) !== (by > y) && x < ax + dx * (y - ay) / dy) inside = !inside;
  }
  return { at, far: inside ? -best : best };
}

/* Шея выходит из самой линии щеки. Её начало стоит чуть в стороне, и на стыке
   был виден уступ: сдвигаем верх на щеку, книзу сдвиг сходит на нет. */
function join(neck, rim) {
  const { at, far } = nearest(neck[0], rim);
  if (far <= 0) return neck;            // начинается за головой, стыка не видно
  const dx = at[0] - neck[0][0], dy = at[1] - neck[0][1];
  return neck.map(([x, y], i) => {
    const k = 1 - smooth(i / JOINT);
    return [x + dx * k, y + dy * k];
  });
}

/* Части линии, где room > 0. Конец стоит ровно на границе, а не на ближайшей
   точке: иначе при повороте головы он бы прыгал. from — путь до начала части. */
function parts(points, room, closed = false) {
  const n = points.length, free = points.map(room), found = [];
  let part = free[0] > 0 ? { from: 0, points: [points[0]] } : null;
  let path = 0;
  for (let i = 0; i < (closed ? n : n - 1); i += 1) {
    const j = (i + 1) % n, a = points[i], b = points[j];
    const size = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (free[i] > 0 !== free[j] > 0) {
      const k = free[i] / (free[i] - free[j]);
      if (part) { part.points.push(blend(a, b, k)); found.push(part); part = null; }
      else part = { from: path + size * k, points: [blend(a, b, k)] };
    }
    if (free[j] > 0) part.points.push(b);
    path += size;
  }
  if (part) found.push(part);
  if (closed && found.length === 1 && free.every(v => v > 0)) return [{ from: 0, points }];
  if (closed && free[0] > 0 && found.length > 1) {
    const tail = found.pop();
    found[0] = { from: tail.from - path, points: [...tail.points, ...found[0].points.slice(1)] };
  }
  return found;
}

/* set(state): idle · scanning · success · error · manual (сверил оператор:
   камера ничего не подтвердила — лицо спокойное и серое). */
export function faceScan() {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const el = document.createElement('div');
  el.className = 'face-scan';
  el.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'face-scan__art';
  const pen = canvas.getContext('2d');
  el.append(canvas);

  let state = 'idle';
  let raf = 0, last = 0;
  let time = 0;                         // секунды с начала состояния
  let clock = 0;                        // общие часы: свет не прыгает при смене состояния
  let yaw = 0, pitch = 0;
  let born = 0;                         // линия проведена
  let lit = 0;                          // горит вся линия, а не только свет на ней
  let smile = 0, done = 0, broken = 0;
  let ink = null, tone = null, faint = null;
  let face = null;

  // Тема сменилась — кадр перекрашивается, даже если движение уже закончилось.
  const theme = new MutationObserver(() => {
    if (!el.isConnected) theme.disconnect();
    else { tone = ink = null; draw(); }
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  set('idle');
  loadFace().then(model => {
    face = model;
    draw();                               // движение могло закончиться раньше загрузки
  });
  return { el, set };

  function set(next) {
    state = next;
    time = 0;
    tone = null;
    el.dataset.state = next;
    cancelAnimationFrame(raf);
    last = 0;
    if (still.matches) {
      born = 1;
      yaw = next === 'scanning' ? 0.26 : 0;
      pitch = 0;
      lit = ['idle', 'scanning'].includes(next) ? 0 : 1;
      smile = done = next === 'success' ? 1 : 0;
      broken = next === 'error' ? 1 : 0;
      ink = null;
    }
    raf = requestAnimationFrame(still.matches ? draw : step);
  }

  function step(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    time += dt;
    clock += dt;
    const scanning = state === 'scanning', failed = state === 'error', matched = state === 'success';

    yaw = near(yaw, scanning ? 0.4 * Math.sin(time * 1.25)
      : failed ? 0.24 * Math.sin(time * 12) * Math.exp(-time * 3.2) : 0, dt, failed ? 18 : matched ? 11 : 4.5);
    pitch = near(pitch, scanning ? 0.14 * Math.sin(time * 1.25 + 1.9) : 0, dt, matched ? 11 : 4.5);
    born = Math.min(1, born + (face ? dt / 0.9 : 0));
    lit = near(lit, scanning || state === 'idle' ? 0 : 1, dt, 6);
    smile = near(smile, matched ? 1 : 0, dt, 9);
    done = matched ? Math.max(done, clamp((time - 0.34) / 0.62)) : near(done, 0, dt, 9);
    broken = near(broken, failed ? 1 : 0, dt, 8);
    draw();

    if (el.isConnected && (scanning || time < 2.4)) raf = requestAnimationFrame(step);
  }

  /* Холст не знает токенов: пробный пиксель переводит любую запись цвета в три числа. */
  function colour() {
    const style = getComputedStyle(el);
    const pick = name => {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = style.getPropertyValue(name);
      pen.fillRect(0, 0, 1, 1);
      return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    tone = pick('--scan');
    faint = pick('--control-line');
    ink ||= tone;
  }

  function draw() {
    const size = Math.round(el.clientWidth * Math.min(3, window.devicePixelRatio || 1));
    if (!el.isConnected || !size) return;
    if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
    if (!tone) colour();
    ink = blend(ink, tone, still.matches ? 1 : 0.14);
    const scale = size * UNIT;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, size, size);
    pen.setTransform(scale, 0, 0, -scale, size / 2, size / 2 + MIDDLE * scale);
    pen.lineCap = pen.lineJoin = 'round';

    const shut = smooth(done);            // контур → круг, улыбка → галочка
    const rest = 1 - smooth(done * 2.4);  // всё остальное уходит первым
    const shown = smooth(born * 2 - 1);   // черты проступают за контуром
    const outer = light(0.24), inner = light(0.5);

    if (!face) {                          // рисунок не загрузился: остаётся круг
      const ring = Array.from({ length: RIM }, (_, i) => circle(i));
      stroke(ring, outer, WIDTH, 1, true);
      if (shut) stroke(Array.from({ length: 32 }, (_, i) => onCheck(i / 31)), inner, WIDTH * 2, shut);
      return;
    }

    const { rim, neck } = face.outline(yaw, pitch);
    const edge = rim.map((p, i) => blend(p, circle(i), shut));
    const line = name => face.line(name, yaw, pitch);
    const ears = { R: line('earR'), L: line('earL') };

    // Шея и уши — за головой: сначала они, потом голова вырезает своё место.
    const side = yaw < 0 ? 'R' : 'L';
    const seen = smooth((Math.abs(yaw) - 0.03) / 0.16) * rest * shown;
    const clear = p => nearest(p, ears[side]).far - mix(-0.2, GAP, seen);
    neck.forEach(p => parts(join(p, rim), clear).forEach(part => stroke(part.points, outer, WIDTH, rest * shown)));
    if (rest) {
      const fade = pen.createRadialGradient(0, MIDDLE, 0.96, 0, MIDDLE, 1.3);
      fade.addColorStop(0, 'transparent');
      fade.addColorStop(1, '#000');
      erase(() => { pen.fillStyle = fade; pen.fillRect(-2, -2, 4, 4); });
    }
    stroke(ears.R, outer, WIDTH, rest * shown);
    stroke(ears.L, outer, WIDTH, rest * shown);
    erase(() => { trace(edge, true); pen.fill(); });

    const length = edge.reduce((sum, p, i) => sum + Math.hypot(p[0] - edge.at(i - 1)[0], p[1] - edge.at(i - 1)[1]), 0);
    if (born < 1) pen.setLineDash([length * smooth(born * 1.4), length * 2]);
    else if (broken > 0.01) {
      const part = length / DASHES;
      pen.setLineDash([part * (1 - 0.4 * broken), part * 0.4 * broken]);
    }
    // Повёрнутое к зрителю ухо лежит поверх контура, и линии перед ним
    // расступаются: чем дальше поворот, тем шире просвет.
    for (const { from, points } of parts(edge, clear, true)) {
      pen.lineDashOffset = from;
      stroke(points, outer, WIDTH, 1, points.length === RIM);
    }
    pen.lineDashOffset = 0;
    pen.setLineDash([]);
    if (seen) stroke(ears[side], outer, WIDTH, seen);

    pen.save();
    trace(edge, true);
    pen.clip();
    const drawn = rest * shown;
    if (drawn) {
      eye('R', inner, drawn);
      eye('L', inner, drawn);
      // Крючок носа смотрит в сторону от поворота, как у профиля.
      stroke(face.line('nose', yaw, pitch, Math.tanh((yaw + 0.07) / 0.12)), inner, WIDTH, drawn);
    }
    const grin = smile - broken * 0.95;
    const mouth = line('mouth').map(([x, y], i, all) => {
      const f = i / (all.length - 1) * 2 - 1;
      return blend([x, y + grin * (0.055 * f * f - 0.02)], onCheck(i / (all.length - 1)), shut);
    });
    stroke(mouth, inner, WIDTH * mix(1, 2.05, shut), Math.max(shown, shut));
    pen.restore();
  }

  /* Глаз — короткая вертикальная черта; от улыбки она выгибается дугой. */
  function eye(name, paint, alpha) {
    const since = clock % 3.7 - 2.3;      // моргает, пока идёт сверка
    const blink = state === 'scanning' && !still.matches ? Math.exp(-since * since / 0.0055) : 0;
    const glad = face.line(`glad${name}`, yaw, pitch);
    const open = face.line(`eye${name}`, yaw, pitch);
    const middle = (open[0][1] + open.at(-1)[1]) / 2;
    stroke(open.map(([x, y], i) => blend([x, mix(y, middle, blink * 0.9)], glad[i], smooth(smile))),
      paint, WIDTH * 2.3, alpha);
  }

  /* Свет обходит голову по кругу и оставляет за собой хвост. */
  function light(dark) {
    const paint = pen.createConicGradient(1.9 - clock * TAU / LAP, 0, -0.12);
    const steps = 48;
    for (let i = 0; i <= steps; i += 1) {
      const f = i / steps;
      const glow = state === 'idle' ? 0 : Math.max(Math.exp(-((f / 0.34) ** 2)), Math.exp(-(((1 - f) / 0.03) ** 2)));
      paint.addColorStop(f, rgba(blend(faint, ink, mix(mix(dark, 1, glow), 1, lit))));
    }
    return paint;
  }

  function stroke(points, paint, width, alpha = 1, closed = false) {
    if (alpha < 0.004) return;
    pen.globalAlpha = alpha;
    pen.strokeStyle = paint;
    pen.lineWidth = width;
    trace(points, closed);
    pen.stroke();
    pen.globalAlpha = 1;
  }

  function erase(shape) {
    pen.save();
    pen.globalCompositeOperation = 'destination-out';
    shape();
    pen.restore();
  }

  /* Гладкая линия через середины отрезков. */
  function trace(points, closed) {
    const n = points.length;
    pen.beginPath();
    pen.moveTo(...(closed ? blend(points[n - 1], points[0], 0.5) : points[0]));
    for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i += 1) {
      pen.quadraticCurveTo(...points[i], ...blend(points[i], points[(i + 1) % n], 0.5));
    }
    if (closed) pen.closePath();
    else pen.lineTo(...points[n - 1]);
  }
}
