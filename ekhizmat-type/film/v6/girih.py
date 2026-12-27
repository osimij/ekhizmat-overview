"""Tajik ornament grown out of single letters. The plane (or a circle) is folded along its mirrors, so one letter meets itself and closes into stars, tulips and lattices;
echo lines round it make the strapwork. Mirrors only, never bare rotation.   Used by patterns below and by relief.py"""
import json, math, numpy as np, cv2; G = json.load(open('data/glyphs.json')); RES = 700; PAD = 1.2; _c = {}
def poly(c, n=16):
    q = []
    for a, b in zip(c, c[1:] + c[:1]): t = np.linspace(0, 1, n, endpoint=False)[:, None]; p0, p1, p2, p3 = map(np.array, (a[1], a[2], b[0], b[1])); q.append((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3)
    return np.concatenate(q)
def field(L):  # signed distances, in em, of the letter and of its line about the middle of the whole sign
    if L in _c: return _c[L]
    d = G['six'][L]; r = d['line']; P = [poly(c) for c in d['base']]; A = np.concatenate(P); x0, x1 = min(A[:, 0].min(), r[0]), max(A[:, 0].max(), r[2]); y0, y1 = min(A[:, 1].min(), r[1]), max(A[:, 1].max(), r[3]); c = ((x0 + x1) / 2, (y0 + y1) / 2); n = int(2 * PAD * RES)
    def sd(S): m = np.zeros((n * 2, n * 2), 'u1'); cv2.fillPoly(m, [np.round((np.asarray(p) - c + PAD) * RES * 2 * 8).astype('i4') for p in S], 255, cv2.LINE_8, 3); f = cv2.distanceTransform(255 - m, 2, 0) - cv2.distanceTransform(m, 2, 0); return cv2.resize(f, (n, n), interpolation=cv2.INTER_AREA) / (RES * 2)
    _c[L] = (sd(P), sd([[(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])]])); return _c[L]
def put(L, x, y, at, size, turn, flip=1):  # distances seen from points x, y when the sign stands at `at`, `size` em, turned
    a, b = field(L); c, s = math.cos(turn), math.sin(turn); u, v = (x - at[0]) / size, (y - at[1]) / size; X, Y = (c * u + s * v) * flip, -s * u + c * v; mx, my = ((X + PAD) * RES - .5).astype('f4'), ((Y + PAD) * RES - .5).astype('f4'); g = lambda f: cv2.remap(f, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) + np.hypot(np.maximum(np.abs(X) - PAD, 0), np.maximum(np.abs(Y) - PAD, 0)); return g(a) * size, g(b) * size
def p4m(x, y, a=1.0): x = np.abs((x + a / 2) % a - a / 2); y = np.abs((y + a / 2) % a - a / 2); return np.maximum(x, y), np.minimum(x, y)
def pmm(x, y, a=1.0, b=1.0): return np.abs((x + a / 2) % a - a / 2), np.abs((y + b / 2) % b - b / 2)
def cmm(x, y, a=1.0, b=1.0): x, y = np.abs((x + a / 2) % a - a / 2), np.abs((y + b / 2) % b - b / 2); s = x / a + y / b > .5; return np.where(s, a / 2 - x, x), np.where(s, b / 2 - y, y)
def dn(x, y, n): r = np.hypot(x, y); t = np.arctan2(y, x); w = 2 * math.pi / n; t = np.abs((t + w / 2) % w - w / 2); return r * np.cos(t), r * np.sin(t)
def p6m(x, y, a=1.0):
    k = math.sqrt(3); x = np.asarray(x, 'f8'); y = np.asarray(y, 'f8')
    for _ in range(2): j = np.round(y / (a * k)); y = y - j * a * k; i = np.round(x / a); x = x - i * a; x2, y2 = x - np.sign(x + 1e-12) * a / 2, y - np.sign(y + 1e-12) * a * k / 2; s = np.hypot(x2, y2) < np.hypot(x, y); x, y = np.where(s, x2, x), np.where(s, y2, y)
    return dn(x, y, 6)
SETS = {'p4m': p4m, 'pmm': pmm, 'cmm': cmm, 'p6m': p6m}
PAL = dict(ink=(20, 16, 14), ivo=(240, 232, 214), gold=(205, 150, 60), cob=(18, 38, 120), tur=(10, 122, 128), red=(196, 18, 34), saf=(214, 128, 28), grn=(18, 92, 58), wine=(104, 14, 30), sky=(92, 158, 176))
def paint(a, b, k, body='ivo', g1='cob', g2='tur', g3='cob', edge='gold', far='ivo', e=.004, line='red'):  # flat colours from the two distances; k scales the strapwork
    st = lambda v, t: np.clip((v - t) / e + .5, 0, 1)[..., None]; c = np.ones(a.shape + (3,), 'f4') * PAL[g1]; d = np.minimum(a, b)
    for t, q in ((.050, edge), (.068, g2), (.125, far), (.140, g3)): s = st(d, t * k); c = c * (1 - s) + np.array(PAL[q], 'f4') * s
    s = st(a, 0); c = np.array(PAL[body], 'f4') * (1 - s) + c * s; s = st(b, 0); return np.array(PAL[line], 'f4') * (1 - s) + c * s
def height(a, b, k, hi=1.0):  # the same as relief: a raised letter, a raised cord round it, a bead line further out
    d = np.minimum(a, b); r = lambda v, w: np.clip(v / w + .5, 0, 1); s = lambda v: v * v * (3 - 2 * v); cord = lambda c, w: np.sqrt(np.clip(1 - ((d - c * k) / (w * k)) ** 2, 0, 1)); return hi * np.maximum.reduce([.60 * s(r(-a, .022 * k)), .80 * s(r(-b, .022 * k)), .34 * cord(.059, .011), .26 * cord(.132, .009)])
