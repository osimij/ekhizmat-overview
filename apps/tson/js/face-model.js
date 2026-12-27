/* ============================================================
   face-model.js — голова для сверки лица, нарисованная линиями.

   Основа — открытый 3D-скан из набора Blender Human Base Meshes (автор
   Dan Ulrich, лицензия CC0). Портрет ничей: не гражданин и не снимок с камеры,
   не мужчина и не женщина. Рисунок собирает scripts/build-face-lines.py,
   руками его не правят.

   Контур головы и шеи посчитан для сетки поворотов: у объёмного тела он
   каждый раз свой. Черты лица — трёхмерные кривые, их достаточно повернуть.
   ============================================================ */
const FILE = new URL('../assets/face-lines.bin', import.meta.url);
const UNIT = 8192;
const YAW = { from: -0.48, step: 0.08, count: 13 };
const PITCH = { from: -0.2, step: 0.1, count: 5 };
export const RIM = 120;                // точек в контуре головы
const NECK = 22;                       // в каждой линии шеи
const LINE = 32;                       // в каждой черте лица
const FRAME = (RIM + NECK * 2) * 2;
const NAMES = ['earR', 'eyeR', 'gladR', 'earL', 'eyeL', 'gladL', 'nose', 'mouth'];

let loading = null;

/* Файл читается один раз. Не дошёл — остаётся круг, а сверка идёт своим
   ходом: рисунок её только показывает. */
export function loadFace() {
  loading ??= fetch(FILE)
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`face-lines: ${r.status}`))))
    .then(decode)
    .catch(() => { loading = null; return null; });
  return loading;
}

function decode(buffer) {
  const view = new DataView(buffer);
  const data = new Float32Array(buffer.byteLength / 2);
  for (let i = 0; i < data.length; i += 1) data[i] = view.getInt16(i * 2, true) / UNIT;
  const lines = YAW.count * PITCH.count * FRAME;

  /* Контур между четырьмя ближайшими поворотами. */
  function outline(yaw, pitch) {
    const [i, u] = cell(yaw, YAW), [j, v] = cell(pitch, PITCH);
    const at = (a, b) => (a * PITCH.count + b) * FRAME;
    const corners = [[at(i, j), (1 - u) * (1 - v)], [at(i + 1, j), u * (1 - v)],
      [at(i, j + 1), (1 - u) * v], [at(i + 1, j + 1), u * v]];
    const points = [];
    for (let k = 0; k < FRAME; k += 2) {
      let x = 0, y = 0;
      for (const [o, w] of corners) { x += data[o + k] * w; y += data[o + k + 1] * w; }
      points.push([x, y]);
    }
    return {
      rim: points.slice(0, RIM),
      neck: [points.slice(RIM, RIM + NECK), points.slice(RIM + NECK)],
    };
  }

  /* Черта лица, повёрнутая вместе с головой. fold сжимает её к середине лица. */
  function line(name, yaw, pitch, fold = 1) {
    const from = lines + NAMES.indexOf(name) * LINE * 3;
    return Array.from({ length: LINE }, (_, i) =>
      turn(data[from + i * 3] * fold, data[from + i * 3 + 1], data[from + i * 3 + 2], yaw, pitch));
  }

  return { outline, line };
}

function cell(value, { from, step, count }) {
  const at = Math.min(Math.max((value - from) / step, 0), count - 1.001);
  return [Math.floor(at), at % 1];
}

/* Точка головы (z — от оси поворота) на плоскости рисунка. */
function turn(x, y, z, yaw, pitch) {
  const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
  return [x * Math.cos(yaw) + z * Math.sin(yaw), y * Math.cos(pitch) - depth * Math.sin(pitch)];
}
