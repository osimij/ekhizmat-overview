// All tolerances are measured on screen. A latched guide gets a slightly
// wider release distance, so a tiny hand movement cannot change the target.
const acquireRadius = 6,
  releaseRadius = 10;
const enabled = (id) => $(id).checked;
const axisValue = (p, axis) => [p[axis + 1], p[axis + 3], p[axis + 5]];
const repeated = (x) => [x, x, x];
function metrics() {
  const s = study();
  return [
    [s.cap, 'Cap height'],
    [s.xh, 'x-height'],
    [0, 'Baseline'],
    [-round(0.23 * s.em), 'Descender'],
  ];
}

function contourAt(g, index) {
  for (const c of g.c) {
    if (index < c.length) return { c, i: index };
    index -= c.length;
  }
}
function neighbor(c, i) {
  return c[(i + c.length) % c.length];
}
function linked(a, p, b) {
  // Only preserve a tangent when the incoming and outgoing rays already
  // form a smooth join. Real corners must stay corners.
  const [x, y] = xy(p),
    [l, t] = xy(a),
    [r, u] = xy(b);
  const ax = l - x,
    ay = t - y,
    bx = r - x,
    by = u - y;
  const product = Math.hypot(ax, ay) * Math.hypot(bx, by);
  return product > 1 && (ax * bx + ay * by) / product < -0.9986;
}
function alignOpposite(anchor, driver, other) {
  for (let k = 1; k < 7; k += 2) {
    const x = anchor[k],
      y = anchor[k + 1],
      dx = x - driver[k],
      dy = y - driver[k + 1];
    const length = Math.hypot(dx, dy);
    if (length < 1) continue;
    const ratio = Math.hypot(other[k] - x, other[k + 1] - y) / length;
    other[k] = round(x + dx * ratio);
    other[k + 1] = round(y + dy * ratio);
  }
}
function keepSmooth(start, g, index) {
  const { c: old, i } = contourAt(start, index),
    { c } = contourAt(g, index);
  const p = old[i];
  if (p[0]) {
    const prev = neighbor(old, i - 1),
      next = neighbor(old, i + 1);
    if (!linked(prev, p, next)) return;
    for (const step of [-1, 1]) {
      const h = neighbor(c, i + step);
      if (!h[0]) for (let k = 1; k < 7; k++) h[k] += c[i][k] - p[k];
    }
  } else {
    for (const step of [-1, 1]) {
      const a = neighbor(old, i + step),
        opp = neighbor(old, i + 2 * step);
      if (a[0] && !opp[0] && linked(p, a, opp)) {
        alignOpposite(neighbor(c, i + step), c[i], neighbor(c, i + 2 * step));
      }
    }
  }
}
function smoothSelected() {
  if (selection.size !== 1) return;
  modify((g) => {
    const { c, i } = contourAt(g, [...selection][0]);
    const a = neighbor(c, i - 1),
      p = c[i],
      b = neighbor(c, i + 1);
    if (!p[0] || (a[0] && b[0])) return;
    if (a[0]) alignOpposite(p, a, b);
    else if (b[0]) alignOpposite(p, b, a);
    else {
      for (let k = 1; k < 7; k += 2) {
        const dx = b[k] - a[k],
          dy = b[k + 1] - a[k],
          len = Math.hypot(dx, dy);
        if (len < 1) continue;
        for (const [q, sign] of [
          [a, -1],
          [b, 1],
        ]) {
          const scale = (sign * Math.hypot(q[k] - p[k], q[k + 1] - p[k + 1])) / len;
          q[k] = round(p[k] + scale * dx);
          q[k + 1] = round(p[k + 1] + scale * dy);
        }
      }
    }
  });
}

// Align independently in each master to keep the edit precise at every weight.
function alignPair(axis) {
  if (selection.size !== 2) return;
  modify((g) => {
    const [a, b] = selected(g);
    for (let k = 1 + axis; k < 7; k += 2) a[k] = b[k] = round((a[k] + b[k]) / 2);
  });
}
function centerPart() {
  modify((g) => {
    const rest = g.c.flat().filter((p, i) => !selection.has(i) && p[0]);
    if (!rest.length) return;
    const points = selected(g);
    const target = anchorsFor(rest, 0).at(-1).values;
    const current = anchorsFor(points, 0).at(-1).values;
    points.forEach((p) => target.forEach((x, k) => (p[1 + 2 * k] += round(x - current[k]))));
  });
}
// Represent the moving shape by its outer edges and centre. A group moves
// as one rigid shape, never rounding its individual points independently.
function anchorsFor(pts, axis) {
  const coords = pts.map((p) => axisValue(p, axis));
  if (pts.length === 1) return [{ values: coords[0], kind: 'single' }];
  const limits = (fn) => [0, 1, 2].map((k) => fn(...coords.map((c) => c[k])));
  const lo = limits(Math.min),
    hi = limits(Math.max);
  return [
    { values: lo, kind: 'edge' },
    { values: hi, kind: 'edge' },
    { values: lo.map((x, i) => (x + hi[i]) / 2), kind: 'center' },
  ];
}
function prepareGuides(g) {
  const all = g.c.flat(),
    active = selected(g),
    rest = all.filter((p, i) => !selection.has(i) && p[0]);
  const moving = drag.bend ? [drag.bend.grab] : active;
  const activeIndex = drag.anchor;
  const { c, i } = contourAt(g, activeIndex);
  const near = active.length === 1 ? [neighbor(c, i - 1), neighbor(c, i + 1)] : [];
  const control = !c[i][0] && !drag.bend;
  const range = [[], []];
  function add(axis, values, label, priority, point = null, center = false) {
    range[axis].push({ values, pos: interpolate(...values), label, priority, point, center });
  }
  if (enabled('guides')) {
    for (const [height, label] of metrics()) add(1, repeated(height), label, 1);
    add(0, repeated(0), 'Left boundary', 1);
    add(0, g.a, 'Right boundary', 1);
  }
  for (let axis = 0; axis < 2; axis++) {
    const label = axis ? 'Same height' : 'Aligned vertically';
    // Nearby handles are useful for getting tangents exactly flat or upright.
    for (const a of near) {
      if (!drag.bend && !active.includes(a) && (!a[0] || control))
        add(axis, axisValue(a, axis), axis ? 'Flat tangent' : 'Upright tangent', 0, xy(a));
    }
    if (rest.length) {
      const bounds = anchorsFor(rest, axis);
      if (bounds.length > 1) add(axis, bounds[2].values, axis ? 'Middle' : 'Centered', 2, null, true);
    }
    if (axis === 0)
      add(
        0,
        g.a.map((v) => v / 2),
        'Width center',
        3,
        null,
        true,
      );
    for (const p of rest) {
      if (!near.includes(p) || !control) add(axis, axisValue(p, axis), label, 4, xy(p));
    }
    // Retain the original axis during a mostly straight freehand drag.
    const origin = anchorsFor(moving, axis).at(-1);
    add(axis, origin.values, axis ? 'Horizontal' : 'Vertical', 5, null, moving.length > 1);
  }
  return range.map((targets, axis) => {
    const anchors = anchorsFor(moving, axis);
    const options = [];
    for (const a of anchors) {
      for (const t of targets) {
        if (a.kind !== 'single' && (a.kind === 'center') !== t.center) continue;
        const delta = t.pos - interpolate(...a.values);
        options.push({ ...t, delta, shifts: t.values.map((v, i) => round(v - a.values[i])) });
      }
    }
    return options;
  });
}
function pickGuide(axis, delta, previous) {
  const choices = drag.targets[axis];
  if (previous && Math.abs(previous.delta - delta) * camera.s <= releaseRadius) return previous;
  let best,
    score = Infinity;
  for (const opt of choices) {
    const dist = Math.abs(opt.delta - delta) * camera.s;
    if (dist > acquireRadius) continue;
    const rank = dist + opt.priority * 0.48;
    if (rank < score) {
      score = rank;
      best = opt;
    }
  }
  return best;
}
function movement(constrained, free) {
  const g = drag.prepared || drag.before;
  const anchor = drag.bend?.grab || g.c.flat()[drag.anchor];
  const [ax, ay] = xy(anchor);
  let [x, y] = drag.delta;
  const magnet = enabled('magnet') && !free;
  const [oldX, oldY] = drag.matches || [];
  drag.matches = [null, null];
  drag.lock = null;
  let fixed = -1;
  if (constrained) {
    const threshold = Math.tan(Math.PI / 8);
    let vector, label;
    if (Math.abs(y) <= Math.abs(x) * threshold) {
      y = 0;
      fixed = 1;
      vector = [1, 0];
      label = 'Horizontal';
    } else if (Math.abs(x) <= Math.abs(y) * threshold) {
      x = 0;
      fixed = 0;
      vector = [0, 1];
      label = 'Vertical';
    } else {
      const dist = (Math.abs(x) + Math.abs(y)) / 2;
      vector = [Math.sign(x), Math.sign(y)];
      x = vector[0] * dist;
      y = vector[1] * dist;
      fixed = 2;
      label = '45° diagonal';
    }
    drag.lock = { origin: [ax, ay], vector, label };
  }
  if (magnet) {
    drag.targets ??= prepareGuides(g);
    if (fixed !== 0) drag.matches[0] = pickGuide(0, x, oldX);
    if (fixed !== 1) drag.matches[1] = pickGuide(1, y, oldY);
  }
  if (fixed === 2) {
    const [mx, my] = drag.matches;
    const useX = mx && (!my || Math.abs(mx.delta - x) <= Math.abs(my.delta - y));
    drag.matches[useX ? 1 : 0] = null;
    const chosen = useX ? mx : my;
    const d = chosen ? Math.abs(round(chosen.delta)) : free ? round(Math.abs(x)) : snap(Math.abs(x));
    return [repeated(d * Math.sign(x)), repeated(d * Math.sign(y))];
  }
  return [x, y].map((v, axis) => {
    if (axis === fixed) return repeated(0);
    const guide = drag.matches[axis],
      origin = axis ? ay : ax;
    if (guide) {
      // Keep matching coordinates coincident through the weight range when
      // the same feature is nearby in all masters. Avoid distorting a bold
      // outline to match an unrelated point that only crosses at this weight.
      if (guide.delta === 0) return repeated(0);
      if (!constrained && guide.shifts.every((d) => Math.abs(d - guide.delta) < study().em * 0.025)) {
        return guide.shifts;
      }
      return repeated(round(guide.pos) - round(guide.pos - guide.delta));
    }
    return repeated(free || $('snap').value === '1' ? round(v) : snap(origin + v) - round(origin));
  });
}

// A smooth pull follows the outline in both directions until a corner.
// Weight each real join between its handles so the tangents stay collinear.
// Normalize for the location of the grab, including implicit midpoints.
function bendWeights(c, i, t, smooth, k) {
  const n = c.length,
    weights = Array(n).fill(0);
  weights[i] = 1;
  const distance = (a, b) => Math.hypot(a[k] - b[k], a[k + 1] - b[k + 1]);
  if (smooth) {
    const radius = study().em * 0.11;
    const joins = new Set();
    for (const dir of [-1, 1]) {
      let length = 0;
      for (let step = 1; step < n; step++) {
        const j = (i + dir * step + n) % n,
          p = c[j],
          a = neighbor(c, j - 1),
          b = neighbor(c, j + 1);
        length += distance(p, neighbor(c, j - dir));
        if (length > 3 * radius) break;
        if (p[0]) {
          if (a[0] || b[0] || !linked(a, p, b)) break;
          joins.add(j);
        }
        weights[j] = Math.max(weights[j], Math.exp(-0.5 * (length / radius) ** 2));
      }
    }
    for (const j of joins) {
      const left = distance(neighbor(c, j - 1), c[j]),
        right = distance(neighbor(c, j + 1), c[j]);
      if (left + right)
        weights[j] =
          (right * neighbor(weights, j - 1) + left * neighbor(weights, j + 1)) / (left + right);
    }
  }
  const end = (j) => (neighbor(c, j)[0] ? neighbor(weights, j) : 0.5 + 0.5 * neighbor(weights, j));
  const gain = (1 - t) ** 2 * end(i - 1) + 2 * t * (1 - t) + t * t * end(i + 1);
  return weights.map((w) => w / gain);
}
function startBend(ci, index, at) {
  const prepared = clone(working()),
    raw = prepared.c[ci],
    contour = explicit(raw);
  const a = contour[index],
    q = neighbor(contour, index + 1);
  const b = q[0] ? q : neighbor(contour, index + 2);
  const handle = q[0] ? [0, ...mid(a, b).slice(1)] : q;
  const curve = (t) => mid(mid(a, handle, t), mid(handle, b, t), t);
  let t = 0.5,
    best = Infinity;
  for (let j = 12; j <= 88; j++) {
    const [x, y] = screen(xy(curve(j / 100)));
    const d = Math.hypot(x - at[0], y - at[1]);
    if (d < best) {
      best = d;
      t = j / 100;
    }
  }
  // A straight edge needs one new control. Existing curves keep their points.
  if (q[0]) raw.splice(raw.indexOf(a) + 1, 0, handle.map(round));
  const i = q[0] ? raw.indexOf(a) + 1 : raw.indexOf(q);
  const anchor = prepared.c.slice(0, ci).flat().length + i;
  const weights = (smooth) => [1, 3, 5].map((k) => bendWeights(raw, i, t, smooth, k));
  const local = weights(false);
  return {
    kind: 'move',
    anchor,
    prepared,
    bend: { ci, grab: curve(t), local, smooth: q[0] ? local : weights(true) },
    previous: new Set(selection),
  };
}
function moveSelection(constrained, free) {
  const original = drag.prepared || drag.before;
  const g = clone(original);
  if (drag.bend) selection = new Set([drag.anchor]);
  const shifts = movement(constrained, free);
  drag.smooth = selection.size === 1 && enabled('smooth') && !free;
  if (drag.bend) {
    const weights = drag.smooth ? drag.bend.smooth : drag.bend.local;
    g.c[drag.bend.ci].forEach((p, i) => {
      for (let k = 0; k < 3; k++) {
        p[1 + k * 2] += round(shifts[0][k] * weights[k][i]);
        p[2 + k * 2] += round(shifts[1][k] * weights[k][i]);
      }
    });
  } else {
    for (const p of selected(g)) {
      for (let k = 0; k < 3; k++) {
        p[1 + k * 2] += shifts[0][k];
        p[2 + k * 2] += shifts[1][k];
      }
    }
    if (drag.smooth) keepSmooth(original, g, drag.anchor);
  }
  drag.travel = shifts.map((seq) => round(interpolate(...seq)));
  drag.free = free;
  if (valid(g)) {
    put(g);
    schedulePreview();
  } else {
    drag.matches = [];
    drag.travel = null;
  }
}
function feedback() {
  const hud = $('feedback');
  hud.hidden = true;
  $('hint').hidden = false;
  if (!drag?.travel) return '';
  const [x, y] = drag.travel;
  const [ox, oy] = xy(drag.bend?.grab || drag.before.c.flat()[drag.anchor]);
  const [u, v] = screen([ox + x, oy + y]);
  const { W, H } = camera;
  let result = '';
  const labels = [];
  for (const [axis, match] of drag.matches.entries()) {
    if (!match) continue;
    const pos = screen([match.pos, match.pos])[axis];
    const from = axis ? [0, pos] : [pos, 0],
      to = axis ? [W, pos] : [pos, H];
    result += line(from, to, 'magnetic-line');
    if (match.point) {
      const [a, b] = screen(match.point);
      result += '<circle class="match-ring" cx="' + a + '" cy="' + b + '" r="7"/>';
    }
    labels.push(match.label);
  }
  if (drag.lock) labels.push(drag.lock.label);
  if (drag.bend) result += '<circle class="bend-grab" cx="' + u + '" cy="' + v + '" r="5"/>';
  hud.hidden = false;
  hud.classList.toggle('latched', !!labels.length);
  $('targetName').textContent =
    labels.join(' · ') || (drag.free ? 'Free move' : drag.bend ? 'Bending' : 'Moving');
  $('distances').textContent = 'ΔX ' + x + '   ΔY ' + y;
  $('hint').hidden = v > H - 85;
  const left =
    (u < W / 2 && u > hud.offsetWidth + 32) || u + hud.offsetWidth + 32 > W
      ? u - hud.offsetWidth - 28
      : u + 28;
  hud.style.left = clamp(left, 8, Math.max(8, W - hud.offsetWidth - 8)) + 'px';
  hud.style.top =
    clamp(v < 78 ? v + 25 : v - hud.offsetHeight - 18, 8, Math.max(8, H - hud.offsetHeight - 8)) + 'px';
  return result;
}
