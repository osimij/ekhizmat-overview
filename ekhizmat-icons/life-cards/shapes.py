"""A finished picture, by day and by night, into SVG shapes. Used by pack.py.

The printer gives every pixel exactly one ink, so nothing is guessed: each border between two inks is followed
and fitted once with curves, and both neighbours use the same curve. Day and night share their shapes."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
UNIT = 2.8        # traced pixels in one SVG unit: a card is 1200 x 1600 units
TOL = 2           # how far a curve may stray from the border, in traced pixels: a fifth of a pixel on a phone
SPECK = 120       # a patch smaller than this many traced pixels joins its neighbour
THIN = 4          # … and so does a sliver with no room for a circle of this radius: on a card it is a row of dots, not a line
CORNER = 42       # a turn sharper than this many degrees stays a corner

def read(f):
    """the picture as numbers 0, 1, 2 … and the ink each stands for"""
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.int32); a = a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]
    seen = np.zeros(1 << 24, bool); seen[a] = True; inks = np.flatnonzero(seen); at = np.zeros(1 << 24, np.int32); at[inks] = np.arange(len(inks)); return at[a], inks
def patches(L):
    C, n = np.zeros(L.shape, np.int32), 0
    for i, where in enumerate(nd.find_objects(L + 1)):
        if where: c, k = nd.label(L[where] == i); on = c > 0; C[where][on] = c[on] + n; n += k
    return C - 1, n
def join_specks(L):
    for _ in range(4):
        C, n = patches(L); size = np.bincount(C.ravel(), minlength=n); boxes = nd.find_objects(C + 1)
        thin = lambda k: size[k] < 4 * THIN * max(w.stop - w.start for w in boxes[k]) and nd.distance_transform_edt(np.pad(C[boxes[k]] == k, 1)).max() < THIN
        few = [k for k in range(n) if size[k] < SPECK or thin(k)]
        if not few: break
        small = np.isin(C, few)
        for k in few:                                         # its pixels take the ink of the nearest patch that stays
            y, x = boxes[k]; w = np.s_[max(0, y.start - 12):y.stop + 12, max(0, x.start - 12):x.stop + 12]; mine = C[w] == k
            if small[w].all(): continue
            near = nd.distance_transform_edt(small[w], return_distances=False, return_indices=True); L[w][mine] = L[w][tuple(near)][mine]
    return C, n

# ---------- the borders: runs of pixel edges between two patches, from one meeting point to the next
def borders(C):
    H, W = C.shape; P = np.full((H + 2, W + 2), -1); P[1:-1, 1:-1] = C; nxt = {}
    def put(a, b, l, r): nxt.setdefault(a, []).append((b, l, r)); nxt.setdefault(b, []).append((a, r, l))
    ys, xs = np.nonzero(P[:-1] != P[1:])
    for y, x, l, r in zip(ys.tolist(), xs.tolist(), P[ys, xs].tolist(), P[ys + 1, xs].tolist()): put((x - 1, y), (x, y), l, r)
    ys, xs = np.nonzero(P[:, :-1] != P[:, 1:])
    for y, x, l, r in zip(ys.tolist(), xs.tolist(), P[ys, xs + 1].tolist(), P[ys, xs].tolist()): put((x, y - 1), (x, y), l, r)
    frame = {(0, 0), (W, 0), (0, H), (W, H)}; node = lambda v: len(nxt[v]) != 2 or v in frame; seen, out = set(), []
    def walk(a, b, l, r):
        pts = [a, b]; seen.update(((a, b), (b, a)))
        while not node(b) and b != pts[0]:
            c = nxt[b][0][0] if nxt[b][0][0] != a else nxt[b][1][0]; a, b = b, c; seen.update(((a, b), (b, a))); pts.append(b)
        out.append((np.array(pts, float), l, r))
    for only in (True, False):
        for v in nxt:
            if only and not node(v): continue
            for b, l, r in nxt[v]:
                if (v, b) not in seen: walk(v, b, l, r)
    return out

# ---------- one border: pixel stairs -> a soft line -> its corners -> cubic curves between them
unit = lambda v: v / (np.hypot(*v) or 1)
def bezier(p, u, t1, t2):
    b = [(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3]; a1, a2 = b[1][:, None] * t1, b[2][:, None] * t2; s = np.hypot(*(p[-1] - p[0]))
    m = np.array([[(a1 * a1).sum(), (a1 * a2).sum()], [(a1 * a2).sum(), (a2 * a2).sum()]]); q = p - (b[0] + b[1])[:, None] * p[0] - (b[2] + b[3])[:, None] * p[-1]
    k = np.linalg.solve(m, [(a1 * q).sum(), (a2 * q).sum()]) if abs(np.linalg.det(m)) > 1e-9 else np.array([s / 3] * 2)
    if (k < s * 1e-3).any() or (k > s * 3).any(): k = np.array([s / 3] * 2)
    return np.array([p[0], p[0] + t1 * k[0], p[-1] + t2 * k[1], p[-1]])
def fit(p, t1, t2, out):
    s = np.hypot(*(p[-1] - p[0]))
    if len(p) < 3 or s < 1e-6: out.append(p[[0, -1]]); return
    e = (p[-1] - p[0]) / s; off = np.abs((p[:, 0] - p[0, 0]) * e[1] - (p[:, 1] - p[0, 1]) * e[0]); along = (p - p[0]) @ e
    if off.max() < TOL * .8 and along.min() > -TOL and along.max() < s + TOL: out.append(p[[0, -1]]); return
    u = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; u /= u[-1]
    for _ in range(12):
        c = bezier(p, u, t1, t2); v = u[:, None]; q = (1 - v) ** 3 * c[0] + 3 * v * (1 - v) ** 2 * c[1] + 3 * v * v * (1 - v) * c[2] + v ** 3 * c[3]; d = np.hypot(*(q - p).T); w = int(d.argmax())
        if d[w] < TOL: out.append(c); return
        if d[w] > TOL * 6: break
        d1 = 3 * (1 - v) ** 2 * (c[1] - c[0]) + 6 * v * (1 - v) * (c[2] - c[1]) + 3 * v * v * (c[3] - c[2]); d2 = 6 * (1 - v) * (c[2] - 2 * c[1] + c[0]) + 6 * v * (c[3] - 2 * c[2] + c[1])
        g = (d1 * d1).sum(1) + ((q - p) * d2).sum(1); u = np.maximum.accumulate(np.clip(u - ((q - p) * d1).sum(1) / np.where(np.abs(g) > 1e-9, g, np.inf), 0, 1))
    w = min(max(w, 1), len(p) - 2); k = min(8, w, len(p) - 1 - w); t = unit(p[w - k] - p[w + k]); fit(p[:w + 1], t1, t, out); fit(p[w:], -t, t2, out)
def soften(p, closed):
    m = (p[1:] + p[:-1]) / 2
    if closed: m = np.stack([nd.gaussian_filter1d(m[:, i], 1.6, mode='wrap') for i in (0, 1)], 1); return np.vstack([m, m[:1]])
    q = np.vstack([p[:1], m, p[-1:]]); q = np.stack([nd.gaussian_filter1d(q[:, i], 1.6, mode='nearest') for i in (0, 1)], 1); q[0], q[-1] = p[0], p[-1]; return q
def corners(p, closed, k=9):
    n = len(p) - 1
    if n < 2 * k + 2: return []
    i = np.arange(n) if closed else np.arange(k, n - k + 1); at = (lambda j: p[j % n]) if closed else (lambda j: p[j])
    a, b = at(i) - at(i - k), at(i + k) - at(i); turn = np.abs(np.degrees(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1)))); out = []
    for j in np.argsort(-turn):
        if turn[j] < CORNER: break
        if all(min(abs(i[j] - o), n - abs(i[j] - o) if closed else n) > k for o in out): out.append(int(i[j]))
    return sorted(out)
def curves(pts):
    closed = bool((pts[0] == pts[-1]).all()); p = soften(pts, closed); cut = corners(p, closed); out = []
    if closed and not cut and len(p) > 12:                    # a full round: two halves that meet softly
        h = len(p) // 2; t, e = unit(p[h + 5] - p[h - 5]), unit(p[5] - p[-6]); fit(p[:h + 1], e, -t, out); fit(p[h:], t, -e, out)
    else:
        if closed and cut: s = cut[0]; p = np.vstack([p[s:-1], p[:s + 1]]); cut = [c - s for c in cut[1:]]
        c = [0, *cut, len(p) - 1]
        if closed and len(c) == 2: c.insert(1, len(p) // 2)
        for a, b in zip(c, c[1:]): q = p[a:b + 1]; k = min(6, len(q) - 1); fit(q, unit(q[k] - q[0]), unit(q[-1 - k] - q[-1]), out)
    return [np.rint(s / UNIT).astype(int) for s in out]       # rounded here, on the shared border, so both sides still meet

# ---------- the shapes
def loops(sides):
    start = {}; out = []
    for c in sides: start.setdefault(tuple(c[0][0]), []).append(c)
    while start:
        k = next(iter(start)); run = []; at = k
        while at in start:
            c = start[at].pop()
            if not start[at]: del start[at]
            run += c; at = tuple(c[-1][-1])
            if at == k: break
        out.append(run)
    return out
def area(run): q = np.vstack([np.vstack(run), run[0][:1]]); return float((q[:-1, 0] * q[1:, 1] - q[1:, 0] * q[:-1, 1]).sum()) / 2
def path(run):
    at = run[0][0]; s = f'M{at[0]} {at[1]}'; op = ''
    for c in run:
        to = c[-1] - at
        if len(c) == 4 and np.any(c != c[0]): o, v = 'c', np.concatenate([x - at for x in c[1:]])
        elif not to.any(): continue
        else: o, v = ('h', to[:1]) if to[1] == 0 else ('v', to[1:]) if to[0] == 0 else ('l', to)
        s += (o if o != op else '') + ''.join(('' if (i == 0 and o != op) or x < 0 else ' ') + str(x) for i, x in enumerate(v.tolist())); op = o; at = c[-1]
    return s + 'z'

def trace(day, night):
    """[(day ink, night ink, path)], from the back to the front; the first one is the ground behind everything"""
    (D, days), (N, nights) = read(day), read(night)
    C, n = join_specks(L := D * len(nights) + N); ink = np.zeros(n, int); ink[C.ravel()] = L.ravel(); sides = [[] for _ in range(n)]
    for p, l, r in borders(C):
        c = curves(p)
        if l >= 0: sides[l].append(c)
        if r >= 0: sides[r].append([s[::-1] for s in c[::-1]])
    shapes = []
    for k in range(n):                                        # a patch is drawn without its holes: what lies in them comes later, on top
        runs = [(area(r), r) for r in loops(sides[k])]; big = max(runs, key=lambda r: abs(r[0]))[0]; runs = [r for a, r in runs if a * big > 0]
        shapes.append((abs(big), int(days[ink[k] // len(nights)]), int(nights[ink[k] % len(nights)]), ''.join(map(path, runs))))
    shapes.sort(key=lambda s: -s[0]); name = lambda v: '#%x%x%x' % (v >> 20, v >> 12 & 15, v >> 4 & 15) if v & 0x0f0f0f == v >> 4 & 0x0f0f0f else '#%06x' % v
    return [(name(a), name(b), d) for _, a, b, d in shapes]

def svg(shapes, night, box, under='', over=''):
    """the first shape is not drawn: `under` stands for it. A hairline of the same ink closes the seams between neighbours."""
    body, last = '', None
    for s in shapes[1:]:
        c = s[night]; body = body[:-3] + s[2] + '"/>' if c == last else body + f'<path fill="{c}" stroke="{c}" d="{s[2]}"/>'; last = c
    w, h = box.split()[2:]; return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{box}" stroke-width=".5" stroke-linejoin="round">{under}{body}{over}</svg>\n'
