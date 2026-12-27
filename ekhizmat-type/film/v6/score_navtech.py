"""NavKhat, dutor and frame drum (54 s). One dutor player, recorded in Nurota (data/dutor/SOURCE.txt), heard for twenty
seconds at a time without a single cut, lowered one semitone so that a bar is a second. Picture and player share one grid: every cut and every landing has
its own stroke, pinned to the frame (EV), and the player leans into it. Beside him a frame drum played by hand (data/bendir/SOURCE.txt) in the 6/8 of the dance, ufar: every stroke is placed on the dutor player's own timing, no two alike. Under them only the sound of the things we see. Nothing is synthesised.   python score.py [--solo]"""
import os, subprocess, sys; HERE6 = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.abspath(HERE6 + '/../v2'); src = open(V2 + '/score.py').read()
cut = lambda a, b: src[src.index(a):src.index(b)]; eng = cut('"""', '# I · Six hands').replace("HERE = os.path.dirname(os.path.abspath(__file__)); Q = json.load(open(HERE + '/cues.json'))", f"HERE = {V2!r}; Q = {{'dur': 54.0}}"); assert "'dur': 54.0" in eng
exec(eng); exec(cut('def key(', 'foley(1530, 0.05')); SOLO = '--solo' in sys.argv; OFF = 0.0; os.makedirs(HERE6 + '/build', exist_ok=True)
# ---- the recording: rumble out, wind and camp noise turned down by 12 dB, never gated
def source(name, quiet):  # quiet: a stretch of the recording with nothing but the place in it, or None: the quietest tenth of what is used
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', HERE6 + f'/data/dutor/{name}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, 'f4').astype(float); y = sg.sosfiltfilt(sg.butter(4, 125, 'hp', fs=SR, output='sos'), y)
    F, T, Z = sg.stft(y, SR, nperseg=2048, noverlap=1536); P = np.abs(Z) ** 2; w = P[:, (T > quiet[0]) & (T < quiet[1])]; NP = (w.mean(1) if len(quiet) == 2 else 1.5 * np.percentile(w, 12, axis=1))[:, None]; S = ndi.uniform_filter(P, (3, 3)); G = np.clip(1 - 1.6 * NP / np.maximum(S, 1e-16), 0, 1) ** .5; G = .25 + .75 * ndi.uniform_filter(G, (5, 3)); y = sg.istft(Z * G, SR, nperseg=2048, noverlap=1536)[1]
    _, T2, Z2 = sg.stft(y, SR, nperseg=512, noverlap=512 - hop); M = np.log1p(400 * np.abs(Z2)); return y, T2, np.maximum(0, np.diff(M[3:110], axis=1)).sum(0)
R1 = 2 ** (-1 / 12); hop = 64; SRC = {'a': source('850283', (23.2, 25.5)), 'b': source('850284', (.9, 3.8, 0)), 'b2': source('850284', (25.7, 29.6, 0)), 'c': source('850286', (66.9, 69.8, 0))}
def onset(t, w=.016, k='a'): _, T2, FL = SRC[k]; i = [int(round((t + q * w) * SR / hop)) for q in (-1, 1)]; return T2[i[0] + int(np.argmax(FL[i[0]:i[1]]))]
rmsof = lambda k, a, b: np.sqrt((SRC[k][0][int(a * SR):int(b * SR)] ** 2).mean()); REFS = {'a': rmsof('a', 65, 77), 'b': rmsof('b', .97, 3.74), 'b2': rmsof('b2', 25.76, 28.54), 'c': rmsof('c', 66.91, 69.68)}; XF = int(.006 * SR); LOGD = []
def lay(t, a, d, v=0.0, fade=.05, snap=True, bus='plk', k='a', w=.016):  # the stroke at source time a lands on film time t and is heard for d seconds, one semitone down
    a = onset(a, w, k) if snap else a; y = SRC[k][0]; s = ndi.map_coordinates(y, [np.arange((a - .010) * SR, min((a + (d + fade) * R1 + .01) * SR, len(y) - 3), R1)], order=3); n = min(len(s), int((d + fade + .010) * SR)); s = s[:n].copy(); s[:XF] *= np.sin(np.linspace(0, np.pi / 2, XF)) ** 2; q = min(n, int(fade * SR)); s[-q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2; place(bus, t - .010 / R1, np.repeat((s / REFS[k] * db(v - 20))[:, None], 2, 1), 0.0); LOGD.append((t, round(float(a), 3), k))
def declick(k, a, b):  # two ticks of the recorder itself, a millisecond each
    y = SRC[k][0]; i = int(a * SR) + int(np.argmax(np.abs(np.diff(y[int(a * SR):int(b * SR)], 2)))); w = int(.0012 * SR); y[i - w:i + w] = np.linspace(y[i - w], y[i + w], 2 * w)
declick('a', 10.92 + .33, 10.92 + .42); declick('a', 9.416 + .26, 9.416 + .34)
# ---- what happens in the picture: (second, weight). 3 a new scene, 2 something lands, 1 a detail
EV = [(2.5, 1), (3.25, 1), (4.0, 3), (5.083, 2), (6.5, 3), (7.5, 2), (9.0, 3), (10.5, 2), (11.5, 3), (12.5, 1), (13.0, 3), (14.5, 3), (16.0, 2), (16.5, 3), (17.0, 2), (17.5, 3), (18.0, 2), (19.5, 3), (23.5, 3), (24.5, 2), (25.5, 2), (26.5, 3), (27.5, 1),
      (29.5, 3), (30.5, 1), (31.5, 1), (32.0, 3), (33.5, 3), (34.5, 3), (39.0, 3), (42.0, 3), (43.0, 1), (44.0, 3), (45.5, 2), (46.0, 1), (47.0, 1), (49.0, 3), (51.0, 2)]
def warped(s0, t0, s1, pins):  # the recording from s0 to s1, a semitone down, bent by a few hundredths of a second so that the strokes in `pins` {source: film} fall exactly; every attack is copied untouched
    y = SRC['a'][0]; y1 = ndi.map_coordinates(y, [np.arange(s0 * SR, s1 * SR, R1)], order=3); P = [(0.0, t0)] + [((a - s0) / R1, t) for a, t in sorted(pins.items())]; pts = [(P[0][1], P[0][0])]
    for p, t in P[1:]: pts += [(t - .014, p - .014), (t + .055, p + .055)]
    end = pts[-1][0] + len(y1) / SR - pts[-1][1]; pts.append((end, len(y1) / SR)); tx, px = np.array(pts).T; W = int(.046 * SR) // 2 * 2; H = W // 2; w = np.hanning(W + 1)[:W]; n = int((end - t0) * SR); out = np.zeros(n + 2 * W); nat = None; lock = np.array([t for _, t in P[1:]]); y1 = np.pad(y1, (W, 2 * W))
    for k in range(0, n, H):
        t = t0 + k / SR; q = int(np.interp(t, tx, px) * SR) + W - H
        if nat is not None and not np.any((t > lock - .030) & (t < lock + .050)): R = int(.007 * SR); seg = y1[nat:nat + H]; c = sg.fftconvolve(y1[q - R:q + R + H], seg[::-1], 'valid'); e = np.sqrt(np.convolve(y1[q - R:q + R + H] ** 2, np.ones(H), 'valid')) + 1e-6; q += int(np.argmax(c / e - .02 * np.abs(np.arange(-R, R + 1)) / R)) - R
        out[k:k + W] += y1[q:q + W] * w; nat = q + H
    return out[H:H + n], end
def lean(t):  # the player leans into every event: a breath held just before it, weight on it, then back
    g = np.zeros_like(t)
    for e, k in EV: x = t - e; b, u = ((0, .5), (0, 1.2), (0, 1.8))[k - 1]; g += np.where(x < 0, b * np.exp(-(np.minimum(x + .012, 0) / .075) ** 2), 0) * (x > -.4) * (x < -.004) + np.where(x >= -.004, u * np.exp(-np.maximum(x, 0) / .22), 0)
    return ndi.gaussian_filter1d(g, .0022 * SR) if len(g) > 999 else g
def run(t0, s0, s1, pins, v=0.0, fade=.02, fi=.006, shape=None):
    y, end = warped(s0, t0, s1, pins); t = t0 + np.arange(len(y)) / SR; g = lean(t) + (np.interp(t, *shape) if shape else 0); y = y / REFS['a'] * db(v - 20 + g); q = int(fi * SR); y[:q] *= np.linspace(0, 1, q); q = int(fade * SR); y[-q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2; place('plk', t0, np.repeat(y[:, None], 2, 1), 0.0); [LOGD.append((round(b, 3), round(a, 3), 'a')) for a, b in pins.items()]; return end
def pin(shift, evs, near=.075):  # for each film time the loudest attack of the recording within reach; shift: film = shift + source / R1
    out = {}; _, T2, FL = SRC['a']; T2 = T2[:len(FL)]
    for t in evs: s = (t - shift) * R1; i = (T2 > s - near * R1) & (T2 < s + near * R1); out[float(T2[i][np.argmax(FL[i] * (1 - .35 * np.abs(T2[i] - s) / near))])] = t
    return out
KEEP = {t for t, k in EV}
def strum(t, v, d=.9):  # the open strings struck once more, together with him, where a scene begins between his own accents
    lay(t, 73.325, d, v, .35, True)
def one(t, s, d, v=0.0, fade=.10, hit=None):  # a single stroke, left to ring, as loud as he is on average plus v; hit: the open strings under it for the attack
    s = onset(s, .02); lay(t, s, d, v + 20 * np.log10(REFS['a'] / rmsof('a', s, s + .14)), fade, False); hit is None or lay(t, 73.325, .11, hit, .07)
# ---- 0-21  the opening and all six letters: the performance from its first stroke to its last
grid = lambda a, b, d=.5: [round(a + d * i, 4) for i in range(int(round((b - a) / d)) + 1)]
S1 = 7.5 - 64.871 / R1; P1 = {60.135: 2.5, 60.869: 3.25, 61.567: 4.0, 62.611: 5.083, 63.951: 6.5} | pin(S1, [7.5, 8.5, 9.0, 9.5, 10.5, 11.5, 12.5, 13.0, 13.5, 14.5, 15.5, 16.0, 16.5, 17.0, 17.5, 18.0, 18.5, 19.5, 20.0, 20.5]); P1 = {onset(k, .02): v for k, v in P1.items() if v in KEEP or v == 2.5}
run(2.5 - (60.135 - 57.93) / R1, 57.93, 77.58, P1, 0, fade=.05)
# ---- 21-23.5  he stops. The rings of the dome lock one after another, one stroke each
for t, s, d, v in ((21.167, 16.107, .30, 0), (21.5, 3.095, .30, .5), (21.833, 15.275, .30, 1), (22.167, 3.748, .30, 1.5), (22.5, 21.063, .62, 2.5)): one(t, s, d, v, .06)
for i in range(3): one(23.0 + i / 6, 64.44 + (0, .112, .25)[i], .15, 1.5 * i - 1, .02)
# ---- 23.5-34.5  tiles, flowers, loom, silk: the dance again; it breaks off on the word
S2 = 23.5 - 66.745 / R1; P2 = pin(S2, [23.5, 24.0, 24.5, 25.5, 26.5, 27.5, 28.5, 29.5, 30.5, 31.5, 32.0, 32.5, 33.5, 34.5]); P2 = {onset(k, .02): v for k, v in P2.items() if v in KEEP}; s2 = max(P2)
run(23.5 - .012, min(P2) - .012 * R1, s2 - .012, {k: v for k, v in P2.items() if v < 34.5}, 1.5, fade=.012, shape=([23, 29.61, 29.66, 31.955, 31.975, 60], [0, 0, -70, -70, 0, 0]))
# ---- 34.5-39  one string, plucked for every weight and every width
for t, s, d, v in ((34.5, 16.755, .38, 2), (35.0, 16.107, .33, 1), (35.5, 3.095, .31, 1.5), (36.0, 15.275, .31, 2), (36.5, 3.748, .30, 2.5), (37.0, 47.487, .33, 3), (37.5, 36.048, .38, 2), (38.0, 21.063, .85, 3.5)): one(t, s, d, v, .12)
# ---- 39-51  night: he begins under his breath, a column to a stroke, and is in full voice when the dome comes on; the tune ends as the name is written
S3 = 39.0 - 65.804 / R1; P3 = pin(S3, [39.0] + grid(39.5, 41.5) + [42.0, 42.5, 43.0, 43.5, 44.0, 44.5, 45.0, 45.5, 46.0, 46.5, 47.0, 47.5, 48.0, 48.5, 49.0, 49.5, 50.0, 50.5, 51.0]); P3 = {onset(k, .02): v for k, v in P3.items() if v in KEEP}
run(39.0 - .012, min(P3) - .012 * R1, 77.58, P3, 1.5, fade=.10, shape=([39, 39.3, 40, 41, 41.9, 42.0, 60], [-7, -12, -9, -5, -1.5, 0, 0]))
one(52.0, 16.107, .33, -1, .30); one(53.0, 21.063, .88, -1, .40)
# ---- the drum
def skin(n): y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', HERE6 + f'/data/bendir/{n}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, 'f4').astype(float); return sg.sosfiltfilt(sg.butter(2, 45, 'hp', fs=SR, output='sos'), y)
def strokes(n, thr, ln):  # every separate stroke of a recording: low (open, in the middle of the skin) or high (at the rim); repeats of the same sound are dropped
    y = skin(n); L = 20 * np.log10(np.sqrt(np.maximum(ndi.uniform_filter1d(y ** 2, 192), 0))[::48] + 1e-5); r = np.array([L[i] - L[max(0, i - 18):max(1, i - 6)].max() for i in range(len(L))]); pk = [i for i in sg.find_peaks(r, height=6, distance=70)[0] if L[i:i + 20].max() > thr]; out = {'D': [], 'T': []}; seen = []
    for a, b in zip(pk, pk[1:] + [len(L)]):
        k = max(1, a - 14) + int(np.argmax(np.diff(L[max(0, a - 14):a + 4]))); q = y[max(0, k * 48 - 96):min(len(y), k * 48 + int(min(ln, (b - a) * .001 - .02) * SR))].copy(); u = q[:6000]
        if len(u) < 6000: continue
        F = np.fft.rfft(u / np.linalg.norm(u), 16384)
        if any(np.fft.irfft(F * np.conj(G), 16384).max() > .985 for G in seen): continue
        seen.append(F); P = np.abs(F) ** 2; fr = np.fft.rfftfreq(16384, 1 / SR); low = P[fr < 160].sum() / P.sum(); q[:48] *= np.linspace(0, 1, 48); f = int(.08 * SR); q[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2; out['D' if low > .55 else 'T'].append(q / np.sqrt((q[:int(.09 * SR)] ** 2).mean()))
    return out
SK, SL, SB = strokes('696751', -28, 1.0), strokes('698799', -24, 1.0), strokes('140291', -24, 1.0); LOWS, RIMS = SK['D'] + SB['D'] + SL['D'][:2], SK['T'] + SB['T'] + SL['T'][:4]; print('drum: different low strokes', len(LOWS), 'rim strokes', len(RIMS)); hist = {'D': [], 'T': []}; HITS = []
def f0(q): u = q[2000:20000]; S = np.abs(np.fft.rfft(u * np.hanning(len(u)), 1 << 17)) ** 2; fr = np.fft.rfftfreq(1 << 17, 1 / SR); m_ = (fr > 50) & (fr < 900); return fr[m_][np.argmax(S[m_])]
KEYNOTE = 159.8  # his open string. The drum is warmed over the fire until it agrees: the low stroke an octave below it, the rim two octaves above
TL = [KEYNOTE / 2 / f0(q) for q in LOWS]; TR = [(lambda f: 1.18 if f < 200 else min((KEYNOTE * k / f for k in (2, 2.25, 3, 4)), key=lambda r: abs(np.log(r / 1.18))))(f0(q)) for q in RIMS]
def body(q):  # what a small loudspeaker can carry of a deep drum: the skin's own overtones, brought up
    h = sg.sosfilt(sg.butter(2, [170, 1100], 'bp', fs=SR, output='sos'), np.tanh(2.2 * q)); return q * .80 + h * .75
LV = {'D': 0, 'd': -6.5, 'T': -3.5, 't': -9.5, 'k': -15}
flux = None
def his(t):  # where the dutor player really is, around the time t: seconds late (+) or early (-), and how surely
    global flux
    if flux is None: z = dry['plk'].mean(1); _, tt, Z = sg.stft(z, SR, nperseg=512, noverlap=448); M = np.log1p(40 * np.abs(Z) / np.abs(Z).max() * 100); f = np.maximum(0, np.diff(M[3:130], axis=1)).sum(0); flux = (tt[1:1 + len(f)] , f, np.percentile(f, 90))
    tt, f, hi = flux; m = (tt > t - .038) & (tt < t + .038); w = f[m] * (1 - .4 * np.abs(tt[m] - t) / .038); q = int(np.argmax(w)); return (tt[m][q] - t, min(1, f[m][q] / hi))
def hit(t, c, v=0.0, free=True, dt=0.0):
    k = 'D' if c in 'Dd' else 'T'; B = LOWS if k == 'D' else RIMS; o = [i for i in range(len(B)) if i not in hist[k][-min(len(B) - 2, 9):]]; i = int(rng.choice(o)); hist[k].append(i); q = B[i]; lv = LV[c] + v + rng.normal(0, .9); r = (TL if k == 'D' else TR)[i] * {'k': 1.125}.get(c, 1.0) * (1 + rng.normal(0, .004)); q = ndi.map_coordinates(q, [np.arange(0, len(q) - 2, r)], order=3)
    if k == 'D': q = body(q)
    else: q = sg.sosfilt(sg.butter(1, {'T': 9000, 't': 5200, 'k': 3600}[c], fs=SR, output='sos'), q); q = q[:int({'T': .5, 't': .30, 'k': .16}[c] * SR)]; f = int(.05 * SR); q[-f:] *= np.linspace(1, 0, f)  # soft fingers are darker and shorter
    late, sure = his(t); s = t + (late * sure * .75 if free else 0) + {'D': -.001, 'd': .001, 'T': .002, 't': .005, 'k': .004}[c] + (rng.normal(0, .0035) if free else 0) + dt; place('drum', s - .002, np.repeat((q * db(lv - 21))[:, None], 2, 1), {'D': .04, 'd': .04, 'T': .16, 't': .20, 'k': .24}[c]); HITS.append((round(s, 4), c, round(lv, 1), round(t, 4)))
def bar(t0, p, v=0.0, v1=None):  # one bar: six or twelve places
    n = len(p); assert n in (6, 12), p
    for i, c in enumerate(p):
        if c != '.': hit(t0 + i / n, c, v + ((v1 - v) * i / n if v1 is not None else 0), not any(abs(t0 + i / n - e) < .004 for e, _ in EV))
PART = [  # bar starts on his downbeat. D d open skin, T t rim, k one finger
 (2.5, 'd.....', -5), (3.5, '....t.D...t.', -3), (4.5, 'd...t..D..t.', -3), (5.5, 'd.tdk.', -4, -1), (6.5, 'D.tdt.', -3), (7.5, 'D.kdt.', -3), (8.5, 'd.tDt.', -2), (9.5, 'd.tdtk', -2.5), (10.5, 'D.tdt.', -2), (11.5, 'D.kdtk', -2.5), (12.5, 'd.tDt.', -1.5), (13.5, 'd...t.t.t.tk', -3, 0),
 (14.5, 'D.tDT.', 0), (15.5, 'd.tDTt', 0), (16.5, 'D.tDT.', .5), (17.5, 'D.tDtk', .5), (18.5, 'd.k.t.D.T.tt', 0, 1), (19.5, 'D.tDT.', .5), (20.5, 'D.t...', 0),
 (23.5, 'D.tDT.', 1), (24.5, 'D.tDTt', 1), (25.5, 'DktDT.', 1), (26.5, 'D.k.k.', -2), (27.5, 'D.kdkk', -4), (28.5, 'd.kdt.t.t.tt', -3, 1), (29.5, 'D.k.T.k.T.kk', 0), (30.5, 'D.k.T.k.Tkkt', .5, 1), (31.5, 'D.T.t.......', 1), (32.5, 'd.tDT.', 1), (33.5, 'D.tDT.T.T.tt', 1, 2),
 (42.0, 'D..d.k', 1), (43.0, 'd.tdt.', -3), (44.0, 'D.kdt.', -1.5), (45.0, 'd.tDt.', -2), (46.0, 'D.tdtk', -2), (47.0, 'd.tdt.', -1.5), (48.0, 'D.tDt.T.t.tt', -1, 1), (49.0, 'D.tDT.', .5), (50.0, 'D.tDT.T.T.TT', 0, 2)]
for b in PART: bar(*b)
for i, (t, v) in enumerate(((21.167, -2), (21.5, -1.5), (21.833, -.5), (22.167, .5), (22.5, 2))): hit(round(t * 6) / 6, 'D', v, False)  # the rings of the dome lock
for i in range(4): hit(22.5 + (i + 1) / 6 - .02 * (i < 0), 'k', -2 + i, False)
for i in range(4): hit(23.167 + i / 12, 'tktT'[i], -1 + 1.6 * i, False)
hit(32.0, 'D', 2, False); hit(32.003, 'T', -4, False); hit(32.167, 't', 1); hit(32.333, 'T', 0); strum(32.0, -.5)  # and he is back, all strings at once, with the silk
hit(34.5, 'D', 2.5, False)
for t, c, v in ((35.0, 't', 0), (35.5, 'd', -1), (36.0, 't', .5), (36.5, 'D', -2), (37.0, 'T', -1), (37.5, 'd', 0), (37.833, 'k', 0), (38.0, 'D', 1)): hit(t, c, v, False)  # one stroke for every weight and width
hit(39.0, 'd', -7, False)
for i in range(13): hit(39.0 + (2 + i) / 6, 'k' if i % 3 else 't', -7 + .62 * i - (0 if i % 3 else 3), False)  # a finger for every column
for i in range(6): hit(41.5 + i / 12, 'tkttTT'[i], -3 + .8 * i, False)
hit(51.0, 'D', 2.5, False); hit(52.0, 'k', -1, False); hit(53.0, 'd', -6, False)
shake, sr_ = sf.read(glob.glob(V2 + '/samples/inst/Tamb1-Roll*')[0], always_2d=True); shake = sg.resample_poly(shake.mean(1), SR, sr_); shake /= np.sqrt((shake ** 2).mean()); shake = sg.sosfilt(sg.butter(2, 2800, 'hp', fs=SR, output='sos'), shake)
def rings(t, d, v, rise):  # the small rings inside the rim: they shiver with the strong strokes and with the rolls
    n = int(d * SR); a = int(rng.uniform(.2, .6) * SR); q = shake[a:a + n].copy(); n = len(q); x = np.arange(n) / n; q *= (x ** 1.6 if rise else np.exp(-x * 5.0)) * np.minimum(1, (1 - x) * 12) * np.minimum(1, x * 90); place('drum', t, np.repeat((q * db(v - 21))[:, None], 2, 1), .12)
for s_, c, lv, t in HITS:
    if c in 'DT' and lv > -4.5: rings(s_, .16, lv - 17, False)
rings(23.0, .5, -11, True); rings(41.4, .6, -11, True); rings(50.6, .4, -13, True); json.dump(HITS, open(HERE6 + '/build/hits.json', 'w'))
DRIFT = [round(1000 * (S + a / R1 - b)) for S, P in ((S2, P2), (S3, P3)) for a, b in P.items()]; print('his own timing against the grid, ms:', DRIFT)
dry['hand'][:] = 0
if not SOLO:
    U = lambda a, b: rng.uniform(a, b); f = 1 / 24
    # the line crossing paper: one long soft drag, a letter sinking in every so often
    foley(1898, .30, -33, .55, d=2.3, fi=.35, fo=.6, lp=2600, onset=False); [foley(2183, .42 + .133 * i, -34 + U(-1, 1), U(.95, 1.1), d=.20, fo=.12, pan=-.35 + .045 * i) for i in range(16) if i not in (4, 8, 11)]; foley(1898, 3.54, -32, .75, d=.9, fi=.25, fo=.3, lp=3000, onset=False, pan=.3)
    foley(1898, 6.55, -33, .5, d=.9, fi=.3, fo=.5, lp=1800, onset=False)  # the flame, the glass
    [foley(1104, 11.55 + .17 * i, -33 - i * .4, U(1.0, 1.3), d=.3, fo=.2, pan=.05 * i) for i in range(6)]  # thread through cloth
    foley(2857, 17.0, -30, .7, d=.3); foley(1898, 18.1, -34, .5, d=1.4, fo=.7)  # copper, bolt, doors
    for t0, n, v in ((24.12, 18, 0), (25.12, 30, -1)): [foley(int(rng.choice([2585, 2857, 1119])), t0 + .72 * (i / n) + U(-.012, .012), -36 + v + 3 * np.sin(np.pi * i / n), U(.8, 1.25), d=.12, pan=-.5 + i / n) for i in range(n)]
    [foley(1104, 26.6 + .31 * i, -35, U(.9, 1.2), d=.3, fo=.2, pan=-.3 + .1 * i) for i in range(7)]
    for i in range(7): t = 29.5 + i / 3; foley(2384, t - .06, -37, .8, d=.2)
    for t, r, d, p in ((32.05, .6, 1.3, -.25), (33.5, .8, 1.0, .25)): foley(1898, t, -33, r, d=d, fo=.7, pan=p)
    foley(1898, 42.75, -31, .9, d=1.2, fi=.3, fo=.6, lp=2400, onset=False)  # the dome, the flag
    foley(1898, 43.16, -15, 1.3, d=.98, fi=.62, fo=.30, lp=5200, onset=False, pan=.15)  # the whip across the court, cut short by the stroke at 44.0
    foley(1898, 49.25, -33, .55, d=1.75, fi=.3, fo=.5, lp=2600, onset=False); [foley(2183, 49.42 + .24 * i, -33 + U(-1, 1), U(.95, 1.1), d=.20, fo=.12, pan=-.2 + .06 * i) for i in range(7)]
tail = cut('# The room:', '# the conductor:').replace("'plk': -10.5", "'plk': -9.0").replace("'drum': 1.5", "'drum': 8.0").replace("'drum': -14", "'drum': -10.5").replace("k in ('hand', 'plk', 'keys')", "k in ('hand', 'plk', 'keys', 'drum')"); exec(tail); mix = bell(bell(bell(mix, 210, 3.0, .8), 2600, 3.0, .7), 7000, 2.0, .7, 'shelf')
x = np.arange(N) / SR; mix *= db(np.interp(x, [0, 4, 7.4, 12, 20.9, 23.4, 23.5, 34.8, 35.2, 39, 43.9, 49, 54], [3.5, 3, 1, 0, .5, 0, 0, 0, 1.5, 0, 0, 0, .5]))[:, None]; mix *= np.clip((DUR - x) / 1.2, 0, 1)[:, None] ** 1.2; mix = np.tanh(mix / np.abs(mix).max() * 1.25) * .6; out = HERE6 + '/build/' + 'score_navtech'; sf.write(out + '_raw.wav', mix, SR, subtype='PCM_24'); json.dump(LOGD, open(out + '.json', 'w'))
j = subprocess.run(['ffmpeg', '-hide_banner', '-i', out + '_raw.wav', '-af', 'loudnorm=I=-15:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(j[j.rindex('{'):j.rindex('}') + 1]); g = min(-15 - float(j['input_i']), 9); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out + '_raw.wav', '-af', f'volume={g}dB,alimiter=limit=.86:attack=3:release=60:level=false', '-c:a', 'pcm_s24le', out + '.wav'], check=True); print(out, 'gain', round(g, 1), 'dB; in', j['input_i'], 'LUFS')
