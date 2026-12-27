// Vector engravings in a 400 × 252 card. Cache the geometry across the stack,
// the opened document and language changes.
const lines = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join(' ');
const n = value => Number(value.toFixed(2));

function ridges() {
  // Fine contours open out over the crests and compress in the valleys.
  return lines(96, i => {
    const y = n(3.85 * i - 46);
    const a = n(42 * Math.sin(i / 14));
    const b = n(32 * Math.cos(i / 16));
    return `M-5 ${y} C67 ${y+a-52} 92 ${y+b+60} 165 ${y+b} S252 ${y-a-44} 306 ${y-a} S374 ${y+b+27} 413 ${y+b-12}`;
  });
}

function sunburst() {
  // Each ring turns slightly as it grows. Mirrored tangents keep the
  // petals continuous in the valleys and sharp at the tips.
  const step = Math.PI / 7;
  return lines(70, i => {
    const r = 9 + i * 5;
    const point = (a, radius) => `${n(262 + radius*Math.cos(a))} ${n(123 + radius*Math.sin(a))}`;
    const phase = i*.009;
    return 'M' + point(phase,r) + lines(14, j => {
      const a = phase + j*step;
      return `C${point(a+.07,r*.76)} ${point(a+step-.07,r*.76)} ${point(a+step,r)}`;
    });
  });
}

function lanes() {
  // Two counter-sweeping ribbons with a broad, uninterrupted bend.
  return lines(112, i => {
    const t = i / 111;
    const x = n(-195 + 605*t);
    return `M${x} 260 C${n(6+486*t)} ${n(236-96*t)} ${n(157+240*t)} ${n(227-178*t)} ${n(171+355*t)} -9`;
  });
}

function fans() {
  // Trim each arc precisely where the next fan begins, so there aren't
  // any dangling strokes where the rows interlock.
  const arc = lines(7, i => {
    const r = 11 + i * 3.5;
    const along = (r*r + 40*40 - 32*32) / 80;
    const across = Math.sqrt(r*r - along*along);
    const x = n(.8*along + .6*across), y = n(.6*along - .8*across);
    return `m${-x} ${y}a${r} ${r} 0 0 1 ${n(2*x)} 0m${-x} ${-y}`;
  });
  return lines(12, row => lines(8, col =>
    `M${col*64 - (row%2 ? 32 : 0)} ${row*24}${arc}`));
}

function stars() {
  // Eight-point girih stars. Crossing bands meet at the tile boundaries.
  return lines(5, row => lines(8, col => {
    const x = col*64 - 24, y = row*64 - 3;
    return [36, 32, 28, 17, 13].map(r => {
      const d = n(r * (1 - Math.SQRT1_2));
      const side = n(r - 2*d);
      return `M${x} ${y-r}l${d} ${d}h${side}v${side}l${d} ${d} -${d} ${d}v${side}h-${side}l-${d} ${d} -${d} -${d}h-${side}v-${side}l-${d} -${d} ${d} -${d}v-${side}h${side}Z`;
    }).join(' ');
  }));
}

const patterns = { id: ridges, travel: sunburst, drive: lanes, military: stars, tax: fans };
const cache = new Map();

export function engraving(kind) {
  if (!cache.has(kind)) {
    cache.set(kind, `<svg class="pass-lines" viewBox="0 0 400 252" aria-hidden="true">
      <path fill="none" stroke="currentColor" d="${patterns[kind]()}"/>
    </svg>`);
  }
  return cache.get(kind);
}
