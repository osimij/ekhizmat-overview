"""The landing page as the phone shows it, frame by frame: first only the night and the palace, then the interface arrives.   python hero_frames.py LAYERS OUT [frame,frame]"""
import sys, os, json, numpy as np, cv2; from concurrent.futures import ThreadPoolExecutor
L, O = sys.argv[1:3]; K = 6; W, H = 402 * K, 874 * K; TOP = 62; os.makedirs(O, exist_ok=True); HERE = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(L + '/layout.json'))
rd = lambda n, f=cv2.IMREAD_UNCHANGED: cv2.imread(f'{L}/{n}.png', f)
ui, sky, chrome = (rd(n)[..., :3].astype('f4') for n in ('ui', 'sky', 'chrome')); pal = rd('palace').astype('f4'); BG = np.float32([6, 5, 5])
base = np.empty((H, W, 3), 'f4'); base[:] = BG; h = H - TOP * K; base[TOP * K:] = sky[:h]
x0 = int(round((J['art'][0] + .255905 * J['art'][2]) * K)); y0 = int(round((J['art'][1] + .035454 * J['art'][3] + TOP) * K)); ph, pw = pal.shape[:2]; a0 = max(0, -x0); b0 = min(pw, W - x0); c0 = min(ph, H - y0); a = pal[:c0, a0:b0, 3:] / 255; R = base[y0:y0 + c0, x0 + a0:x0 + b0]; R[:] = R * (1 - a) + pal[:c0, a0:b0, :3] * a
x, y, w, hh = next(r for n, r in J['cats'] if n.startswith('Маориф')); q = slice(int((y + 4) * K), int((y + hh - 4) * K)), slice(int((x + 8) * K), int((x + 48) * K)); ui[q] = chrome[q]  # one icon that this browser drew empty
clean = ui.copy()
E = [('hdr', (0, 0, 402, 72))] + [('t1', (0, 88, 402, 41)), ('t2', (0, 129, 402, 38)), ('sub', (0, 167.5, 402, 34))]; s = next(r for n, r in J['kids'] if n == 'search'); E += [('search', (s[0] - 6, s[1] - 4, s[2] + 12, s[3] + 8))]
for col in range(3): E += [(f'c{col}{r}', (20 + 184 * col - 4, J['cats'][r][1][1] - 3, 184, J['cats'][r][1][3] + 6)) for r in range(2)]
def bez(x1, y1, x2, y2):
    f = lambda a, b, t: 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
    def e(x):
        lo, hi, x = 0.0, 1.0, min(1, max(0, x))
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if f(x1, x2, m) < x else (lo, m)
        return f(y1, y2, (lo + hi) / 2)
    return e
ease = bez(.16, .8, .24, 1); S6 = 1 / 6; T0 = dict(t1=1.5, t2=1.5 + S6 / 2, sub=1.5 + S6, search=2.0, c00=2 + 2 * S6, c10=2 + 3 * S6, c01=2 + 4 * S6, c11=2 + 5 * S6, c20=2 + 3 * S6, c21=2 + 5 * S6, hdr=3.0, bar=3.0); T0 = {k: v - .085 for k, v in T0.items()}; DUR = .55; N = 88  # one arrival, one stroke
phone = cv2.imread(HERE + '/../data/screens/e1/0001.png').astype('f4'); up = lambda m: cv2.resize(m, None, fx=K / 3, fy=K / 3, interpolation=cv2.INTER_CUBIC); lum = lambda m: m.min(-1)
st = up(phone[:60 * 3]); sa = np.clip(lum(st) / 250, 0, 1)  # clock, signal, battery
ty, th = 790, 74; tb = up(phone[ty * 3:(ty + th) * 3]); ga = np.clip((lum(tb) - 168) / 78, 0, 1); yy, xx = np.mgrid[0:th * K, 0:W].astype('f4') / K; yy += ty
def pill(cx, cy, w, h): r = h / 2; dx = np.maximum(np.abs(xx - cx) - (w / 2 - r), 0); return r - np.hypot(dx, yy - cy)  # points inside
P = [pill(52.5, 822, 47, 47), pill(201, 822, 229, 47), pill(349.5, 822, 47, 47)]; sd = np.max(P, 0); ga *= sd > 4
def frame(i):
    t = i / 24; F = base.copy()
    for n, (x, y, w, h) in E:
        k = ease((t - T0[n]) / DUR)
        if k <= 0: continue
        x1, x2 = max(0, int(x * K)), min(W, int((x + w) * K)); y1, y2 = int(y * K), int((y + h) * K); m = clean[y1:y2, x1:x2]; o = (1 - k) * 16 * K; d = int(np.floor(o)); f = o - d; m2 = m if f < 1e-3 else m * (1 - f) + np.vstack([m[1:], m[-1:]]) * 0 + np.vstack([m[:1], m[:-1]]) * f; Y = TOP * K + y1 + d; e = min(H, Y + m2.shape[0]); R = F[Y:e, x1:x2]; add = np.maximum(m2[:e - Y] - BG, 0) * k; lit = np.clip(add.max(-1, keepdims=True) / 14, 0, 1); R[:] = np.maximum(R * (1 - lit) + (BG + add) * lit, R * (1 - lit))
    F[:sa.shape[0]] = F[:sa.shape[0]] * (1 - sa[..., None]) + 255 * sa[..., None]
    k = ease((t - T0['bar']) / DUR)
    if k > 0:
        s = slice(ty * K, (ty + th) * K); G = F[max(0, (ty - 40) * K):]; b = cv2.GaussianBlur(cv2.resize(G, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), (0, 0), 9 * K / 4); b = cv2.resize(b, (W, G.shape[0]))[40 * K:40 * K + th * K]; m = np.clip(sd * K / 1.5 + .5, 0, 1)[..., None] * k; rim = np.exp(-(np.maximum(sd, 0) / .55) ** 2)[..., None] * (.35 + .65 * np.abs((yy - 822) / 23.5))[..., None]; g = b * .86 + 30 + 62 * rim; sh = np.clip(1 + sd / 14, 0, 1)[..., None] ** 2 * .28 * k; R = F[s] * (1 - sh * (sd[..., None] < 0)); R = R * (1 - m) + g * m; gg = ga[..., None] * k; F[s] = R * (1 - gg) + 255 * gg
    cv2.imwrite(f'{O}/{i + 1:04d}.png', np.clip(F + .5, 0, 255).astype('u1'), [cv2.IMWRITE_PNG_COMPRESSION, 2]); return i
pick = [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(N)
with ThreadPoolExecutor(6) as X: print(len(list(X.map(frame, pick))), 'frames')
