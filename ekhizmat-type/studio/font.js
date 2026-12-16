// The canvas and the browser font use the same three quadratic outlines.
// Each point stores [onCurve, regularX, regularY, lightX, lightY, boldX, boldY].
const studies = JSON.parse(document.getElementById('studies').textContent);
const round = Math.round;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const clone = structuredClone.bind(window);
const bytes = (n) => new Uint8Array(n);
const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const from64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const pad4 = (n) => (n + 3) & ~3;
function checksum(b) {
  const v = view(b);
  let n = 0;
  for (let i = 0; i + 3 < b.length; i += 4) n += v.getUint32(i);
  return n >>> 0;
}
function bounds(points) {
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1]);
  const l = Math.min(...x),
    r = Math.max(...x),
    b = Math.min(...y),
    t = Math.max(...y);
  return { l, b, r, t, w: r - l, h: t - b };
}
function encodeGlyph(g) {
  const pts = g.c.flat(),
    n = pts.length;
  const box = n ? bounds(pts.map((p) => [p[1], p[2]])) : { l: 0, r: 0, b: 0, t: 0, w: 0 };
  // Use signed 16-bit deltas for coordinates, with no hinting program.
  const size = 12 + 2 * g.c.length + 5 * n;
  const outline = bytes(n ? size + (size % 2) : 0);
  if (n) {
    const v = view(outline);
    [g.c.length, box.l, box.b, box.r, box.t].forEach((x, i) => v.setInt16(i * 2, x));
    let end = -1;
    g.c.forEach((c, i) => {
      end += c.length;
      v.setUint16(10 + 2 * i, end);
    });
    const start = 12 + g.c.length * 2;
    pts.forEach((p, i) => {
      outline[start + i] = p[0] | (i === 0 ? 64 : 0);
      for (let axis = 1; axis <= 2; axis++) {
        const delta = p[axis] - (i ? pts[i - 1][axis] : 0);
        v.setInt16(start + n + 2 * (i + (axis - 1) * n), delta);
      }
    });
  }
  // Two embedded peaks, all points included. The second phantom point
  // carries advance changes. No IUP interpolation across moved anchors.
  const count = n + 4,
    runSize = 2 * count + Math.ceil(count / 64),
    tupleSize = 1 + 2 * runSize;
  const variation = bytes(16 + 2 * tupleSize),
    v = view(variation);
  v.setUint16(0, 2);
  v.setUint16(2, 16);
  for (let k = 1; k <= 2; k++) {
    const header = 4 + (k - 1) * 6;
    v.setUint16(header, tupleSize);
    v.setUint16(header + 2, 0xa000);
    v.setInt16(header + 4, k === 1 ? -16384 : 16384);
    let cursor = 16 + (k - 1) * tupleSize + 1;
    for (let axis = 1; axis <= 2; axis++) {
      for (let j = 0; j < count; j++) {
        if (j % 64 === 0) variation[cursor++] = 0x40 | (Math.min(64, count - j) - 1);
        let d = 0;
        if (j < n) d = pts[j][axis + k * 2] - pts[j][axis];
        else if (j === n + 1 && axis === 1) d = g.a[k] - g.a[0];
        v.setInt16(cursor, d);
        cursor += 2;
      }
    }
  }
  return { outline, variation, box, count: n, contours: g.c.length, width: g.a[0] };
}
function namesFor(study, name) {
  const ps = name.replace(/[^a-z0-9]/gi, '');
  const version = study.names[5] === 'Version 0.100' ? '0.101' : study.names[5].replace(/^Version /, '');
  const names = {
    ...study.names,
    1: name,
    3: version + ';EKHZ;' + ps + '-Regular',
    4: name + ' Regular',
    5: 'Version ' + version,
    6: ps + '-Regular',
    25: ps,
    10: 'Edited in eKhizmat Type Studio. Based on ' + study.name + '.',
  };
  const list = Object.entries(names).map(([id, text]) => [
    +id,
    +id > 255 ? text.replace(study.names[25] + '-', ps + '-') : text,
  ]);
  const base = 6 + 12 * list.length,
    out = bytes(base + list.reduce((n, [, s]) => n + 2 * s.length, 0)),
    v = view(out);
  v.setUint16(2, list.length);
  v.setUint16(4, base);
  let pos = base;
  list.forEach(([id, s], i) => {
    [3, 1, 1033, id, s.length * 2, pos - base].forEach((x, k) => v.setUint16(6 + i * 12 + k * 2, x));
    for (let j = 0; j < s.length; j++) {
      v.setUint16(pos, s.charCodeAt(j));
      pos += 2;
    }
  });
  return out;
}
function packTables(tables) {
  const tags = Object.keys(tables).sort(),
    power = Math.floor(Math.log2(tags.length));
  let offset = 12 + 16 * tags.length,
    headOffset;
  const out = bytes(offset + tags.reduce((n, k) => n + pad4(tables[k].length), 0)),
    v = view(out);
  v.setUint32(0, 0x10000);
  v.setUint16(4, tags.length);
  v.setUint16(6, 16 << power);
  v.setUint16(8, power);
  v.setUint16(10, tags.length * 16 - (16 << power));
  tags.forEach((tag, i) => {
    const entry = 12 + i * 16,
      b = tables[tag];
    for (let k = 0; k < 4; k++) out[entry + k] = tag.charCodeAt(k);
    if (tag === 'head') headOffset = offset;
    out.set(b, offset);
    v.setUint32(entry + 4, checksum(out.subarray(offset, offset + pad4(b.length))));
    v.setUint32(entry + 8, offset);
    v.setUint32(entry + 12, b.length);
    offset += pad4(b.length);
  });
  v.setUint32(headOffset + 8, (0xb1b0afba - checksum(out)) >>> 0);
  return out;
}
const records = new WeakMap();
function compileFont(study, edits, name) {
  const t = Object.fromEntries(Object.entries(study.tables).map(([k, s]) => [k, from64(s)]));
  const glyphs = study.glyphs.map((base, i) => {
    const g = edits[i] || base;
    if (!records.has(g)) records.set(g, encodeGlyph(g));
    return records.get(g);
  });
  const count = glyphs.length,
    dataOffset = 20 + 4 * (count + 1);
  t.glyf = bytes(glyphs.reduce((n, g) => n + g.outline.length, 0));
  t.loca = bytes(4 * (count + 1));
  t.hmtx = bytes(count * 4);
  t.gvar = bytes(dataOffset + glyphs.reduce((n, g) => n + g.variation.length, 0));
  const h = view(t.head),
    maxp = view(t.maxp),
    hh = view(t.hhea),
    gv = view(t.gvar),
    metrics = view(t.hmtx),
    loc = view(t.loca);
  h.setUint32(8, 0);
  h.setInt16(50, 1);
  gv.setUint16(0, 1);
  gv.setUint16(4, 1);
  gv.setUint32(8, dataOffset);
  gv.setUint16(12, count);
  gv.setUint16(14, 1);
  gv.setUint32(16, dataOffset);
  let a = 0,
    b = 0;
  glyphs.forEach(({ outline, variation, width, box }, i) => {
    metrics.setUint16(i * 4, width);
    metrics.setInt16(i * 4 + 2, box.l);
    loc.setUint32(i * 4, a);
    gv.setUint32(20 + i * 4, b);
    t.glyf.set(outline, a);
    t.gvar.set(variation, dataOffset + b);
    a += outline.length;
    b += variation.length;
  });
  loc.setUint32(count * 4, a);
  gv.setUint32(20 + count * 4, b);
  const ink = glyphs.filter((g) => g.count);
  const limit = (key, fn) => fn(...ink.map((g) => g.box[key]));
  [limit('l', Math.min), limit('b', Math.min), limit('r', Math.max), limit('t', Math.max)].forEach(
    (x, i) => h.setInt16(36 + 2 * i, x),
  );
  maxp.setUint16(6, Math.max(...glyphs.map((g) => g.count)));
  maxp.setUint16(8, Math.max(...glyphs.map((g) => g.contours)));
  for (const k of [10, 12, 28, 30]) maxp.setUint16(k, 0);
  hh.setUint16(10, Math.max(...glyphs.map((g) => g.width)));
  hh.setInt16(12, limit('l', Math.min));
  hh.setInt16(14, Math.min(...ink.map((g) => g.width - g.box.r)));
  hh.setInt16(16, limit('r', Math.max));
  hh.setUint16(34, count);
  t.name = namesFor(study, name);
  return packTables(t);
}
