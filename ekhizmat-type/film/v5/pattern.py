# the woven pattern: distance fields of Ҳ and its line, mirrored into one repeat -> data/sdf.png (16 bit, R letter, G line)
import json, numpy as np, sys
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt
import cv2
G = json.load(open('data/glyphs.json')); d = G['six']['Ҳ']; g = .036; P = np.array([p[1] for c in d['base'] for p in c]); x0, x1, y0, y1 = P[:, 0].min() - g, d['line'][2] + g, d['line'][1] - g, .707 + g; R = 1200; S = 2
def poly(c, n=24):
    q = []
    for a, b in zip(c, c[1:] + c[:1]): t = np.linspace(0, 1, n, endpoint=False)[:, None]; p0, p1, p2, p3 = map(np.array, (a[1], a[2], b[0], b[1])); q.append((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3)
    return np.concatenate(q)
W, H = round((x1 - x0) * R), round((y1 - y0) * R)
def mask(polys): im = Image.new('L', (W * S, H * S)); dr = ImageDraw.Draw(im); [dr.polygon([((x - x0) * R * S, (y1 - y) * R * S) for x, y in p], fill=255) for p in polys]; return np.array(im) > 127
def field(m): q = np.block([[m[::-1], m[::-1, ::-1]], [m, m[:, ::-1]]]); t = np.tile(q, (3, 3))[H * S:-H * S, W * S:-W * S]; s = edt(~t) - edt(t); s = s[H * S:H * S + 2 * H * S, W * S:W * S + 2 * W * S] / (R * S); return cv2.resize(s.astype('f4'), (2 * W, 2 * H), interpolation=cv2.INTER_AREA)
A = field(mask([poly(c) for c in d['base']])); L = d['line']; B = field(mask([np.array([(L[0], L[1]), (L[2], L[1]), (L[2], L[3]), (L[0], L[3])])])); enc = lambda f: np.clip((f + .25) / .5 * 65535, 0, 65535).astype('u2')
cv2.imwrite('data/sdf.png', np.dstack([np.zeros_like(enc(A)), enc(B), enc(A)])); json.dump({'x0': x0, 'x1': x1, 'y0': y0, 'y1': y1}, open('data/sdf.json', 'w')); print(A.shape, A.min(), A.max(), B.max())
if len(sys.argv) > 1:  # flat preview of three designs with thread slip
    bone, red, ink = np.array([233, 224, 208.]), np.array([176, 16, 30.]), np.array([18, 16, 16.]); rng = np.random.default_rng(2); q = 4; a = np.tile(A[::q, ::q], (3, 5)); b = np.tile(B[::q, ::q], (3, 5)); n = a.shape[1]; th = max(1, round(.010 * R / q)); out = []
    def slip(f, k): o = np.repeat(rng.normal(0, 1, n // th + 1), th)[:n]; lo = np.interp(np.arange(n), np.arange(0, n, 40), rng.normal(0, 1, len(range(0, n, 40)))); s = ((o * .6 + lo * .6) * k * R / q).astype(int); y = (np.arange(a.shape[0])[:, None] + s[None]) % (a.shape[0]); return np.take_along_axis(f, y, 0)
    for kind in range(3):
        k = .016; rs = rng.bit_generator.state; u = slip(a, k); rng.bit_generator.state = rs; v = slip(b, k); m = np.minimum(u, v); C = np.empty(u.shape + (3,)); C[:] = red if kind != 1 else ink
        if kind == 0: C[(u < .030)] = ink; C[u < 0] = bone; C[v < .026] = ink; C[v < 0] = red; C[(m > .105)] = ink; C[m > .135] = bone
        if kind == 1: C[(m > .030) & (m < .062)] = red; C[m > .095] = red; C[m > .135] = bone; C[u < 0] = bone; C[v < 0] = red
        if kind == 2: C[u < .026] = ink; C[u < 0] = bone; C[u < -.045] = red; C[v < .026] = bone; C[v < 0] = ink; C[m > .10] = ink; C[m > .15] = red
        out.append(C)
    Image.fromarray(np.concatenate([out[0], out[1], out[2]], 0).clip(0, 255).astype('u1')).resize((1100, int(1100 * 3 * a.shape[0] / a.shape[1]))).save(sys.argv[1], quality=92)
