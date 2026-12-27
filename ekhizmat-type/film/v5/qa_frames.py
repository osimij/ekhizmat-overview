# every finished frame: missing textures (magenta), black or white frames, single-frame flashes, specks, frames that repeat
import sys, glob, os, numpy as np, cv2; from concurrent.futures import ProcessPoolExecutor
D = sys.argv[1]; F = sorted(glob.glob(D + '/*.png')); cut = [l.split() for l in open('cut.txt') if l.strip() and l[0] != '#']; at = {}; n = 0
for s in cut:
    k = round(float(s[1]) * 24)
    for f in range(k): at[n] = (s[0], f, k); n += 1
def one(p): a = cv2.imread(p); s = cv2.resize(a, (480, 270), interpolation=cv2.INTER_AREA).astype('f4'); b, g, r = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int); med = cv2.medianBlur(a[::2, ::2], 5).astype(int); sp = (a[::2, ::2].astype(int) - med).max(-1); return float(((r > 150) & (b > 150) & (g < 60)).mean()), s, float(s.mean()), int((sp > 110).sum())
if __name__ == '__main__':
    with ProcessPoolExecutor(8) as E: R = list(E.map(one, F, chunksize=8))
    I = [int(os.path.basename(f)[:-4]) for f in F]; have = set(I); miss = [i for i in range(n) if i not in have]; print(len(F), 'frames, expected', n, 'missing', miss[:10]); bad = 0
    for j, i in enumerate(I):
        s, f, k = at[i]; m, a, l, sp = R[j]; w = []
        if m > .0005: w.append(f'magenta {m:.4f}')
        if sp > 400: w.append(f'specks {sp}')
        if l < .6: w.append(f'black {l:.2f}')
        if 0 < f < k - 1 and j and j + 1 < len(R):
            d0, d1, d2 = np.abs(a - R[j - 1][1]).mean(), np.abs(R[j + 1][1] - a).mean(), np.abs(R[j + 1][1] - R[j - 1][1]).mean()
            if min(d0, d1) > 3 and min(d0, d1) > 2.2 * d2: w.append(f'flash {d0:.1f}/{d1:.1f}/{d2:.1f}')
            if d0 < .02: w.append('repeat')
        if w: bad += 1; print(f'{i} {s}+{f}', *w)
    print('flagged', bad)
