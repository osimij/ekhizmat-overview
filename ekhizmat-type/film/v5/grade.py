# film finish for the raw EXR frames: glow, red halation, filmic curve that keeps the red red, vignette, grain
import sys, os, numpy as np, OpenEXR, cv2
from concurrent.futures import ProcessPoolExecutor
def read(p): c = OpenEXR.File(p).channels(); a = c['RGB'].pixels if 'RGB' in c else np.stack([c[k].pixels for k in 'RGB'], -1); return a.astype('f4')
def curve(k): a, b, c, d, e = 2.51, .03, 2.43, .59, .14; return np.clip(k * (a * k + b) / (k * (c * k + d) + e), 0, 1)
def grade(x, f, ex=1.0, grain=1.0):
    h, w = x.shape[:2]; s = w / 1920; x = np.nan_to_num(np.maximum(x, 0), posinf=60); hi = np.minimum(x, 14); small = cv2.resize(hi, (w // 4, h // 4), interpolation=cv2.INTER_AREA); br = np.maximum(small - 1.05, 0); g = sum(k * cv2.GaussianBlur(br, (0, 0), r * s / 4) for k, r in ((.075, 8), (.042, 32), (.022, 110))); hal = cv2.GaussianBlur(np.maximum(small.max(-1) - 1.1, 0), (0, 0), 16 * s / 4)
    g = cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); hal = cv2.resize(hal, (w, h), interpolation=cv2.INTER_CUBIC); x = x + np.maximum(g, 0); x[..., 0] += .055 * np.maximum(hal, 0); x[..., 1] += .006 * np.maximum(hal, 0)
    yy, xx = np.mgrid[0:h, 0:w].astype('f4'); r2 = ((xx / w - .5) ** 2 * 1.35 + (yy / h - .5) ** 2) * 2; x = x * (1 - .26 * np.clip(r2, 0, 1) ** 1.2)[..., None] * ex
    m = x.max(-1, keepdims=True); hue = x / np.maximum(m, 1e-6) * curve(m * .72); per = curve(x * .72); y = hue * .80 + per * .20; y = y + (y * y * (3 - 2 * y) - y) * .22  # keep hue, add a little contrast
    y = np.where(y <= .0031308, y * 12.92, 1.055 * np.power(np.maximum(y, 1e-9), 1 / 2.4) - .055); L = y.mean(-1, keepdims=True); rng = np.random.default_rng(f * 7919 + 13); n = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype('f4'), (0, 0), max(.45, .62 * s)); n /= n.std(); y = y + n[..., None] * grain * (.0045 + .016 * np.clip(L * (1.15 - L) * 3.2, 0, 1)); y[..., 2] += .004 * (1 - L[..., 0]) * 0; return y
def one(a): p, o, f, ex, gr, W = a; x = read(p); y = grade(x, f, ex, gr); y = np.clip(y, 0, 1); y = (y * 65535 + .5).astype('u2'); cv2.imwrite(o, y[..., ::-1], [cv2.IMWRITE_PNG_COMPRESSION, 1]); return o
SHOTS = [l.split() for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut.txt')) if l.strip() and l[0] != '#']
if __name__ == '__main__':  # grade.py framesdir outdir
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); J = []; n = 0
    for s in SHOTS:
        k = round(float(s[1]) * 24); ex = float(s[2]) if len(s) > 2 else 1.0
        for f in range(k):
            p = f'{src}/{s[0]}/{f:04d}.exr'
            if os.path.exists(p) and not (os.path.exists(f'{out}/{n:05d}.png') and os.path.getmtime(f'{out}/{n:05d}.png') > os.path.getmtime(p) and '--force' not in sys.argv): J.append((p, f'{out}/{n:05d}.png', n, ex, .72, 0))
            n += 1
    with ProcessPoolExecutor(int(os.environ.get('J', 8))) as E: r = list(E.map(one, J, chunksize=4))
    print('graded', len(r), 'of', n)
