"""Quick look at raw EXR frames: tonemap.py out.jpg cols frame.exr ..."""
import sys, numpy as np, OpenEXR
from PIL import Image
def read(p):
    c = OpenEXR.File(p).channels(); a = c['RGB'].pixels if 'RGB' in c else np.stack([c[k].pixels for k in 'RGB'], -1); return a.astype('f4')
def film(x, ex=1.0):
    x = np.maximum(x * ex, 0); lum = x.max(-1, keepdims=True); a, b, c, d, e = 2.51, .03, 2.43, .59, .14; k = np.clip(lum * .7, 0, None); m = np.clip(k * (a * k + b) / (k * (c * k + d) + e), 0, 1); per = x * .7; per = np.clip(per * (a * per + b) / (per * (c * per + d) + e), 0, 1); y = np.where(lum > 1e-6, x / np.maximum(lum, 1e-6) * m, 0); y = y * .72 + per * .28; return np.where(y <= .0031308, y * 12.92, 1.055 * np.power(np.maximum(y, 1e-9), 1 / 2.4) - .055)
if __name__ == '__main__':
    out, cols, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; I = [film(read(f)) for f in fs]; h, w = I[0].shape[:2]; rows = -(-len(I) // cols); S = np.zeros((rows * (h + 6), cols * (w + 6), 3))
    for i, m in enumerate(I): y, x = i // cols * (h + 6), i % cols * (w + 6); S[y:y + h, x:x + w] = m
    Image.fromarray(np.clip(S * 255 + .5, 0, 255).astype('uint8')).save(out, quality=92)
