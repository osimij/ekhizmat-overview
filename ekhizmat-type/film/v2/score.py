"""Хат. A small chamber piece for piano, strings, plucked strings and frame drum, 6/8 at one bar a second.
Nothing here is synthesised: every note is a recording of a player (VSCO 2 CE and Meta Open Sound, both CC0),
and every craft is heard through a recording of hands at work (Mixkit free sound effects)."""
import json, re, glob, os
from functools import lru_cache
import numpy as np, soundfile as sf
from scipy import signal as sg, ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__)); Q = json.load(open(HERE + '/cues.json')); SR = 48000; DUR = Q['dur']; N = int((DUR + 0.05) * SR); E8 = 1 / 6
rng = np.random.default_rng(1928); db = lambda x: 10 ** (x / 20)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def m(s): return s if not isinstance(s, str) else 12 * (int(s[-1]) + 1) + NOTE[s[0]] + (1 if '#' in s else 0) - (1 if s[1:2] == 'b' else 0)
# bank: pattern, octave correction, cents, alternate takes
B = {'pno': ('JHPiano_Sus_Close_*_vl2_rr1', 0), 'pnoF': ('JHPiano_Sus_Close_*_vl3_rr1', 0), 'harp': ('KSHarp_*_mf', 0), 'vn': ('VlnEns_susVib_*_v1', 1), 'vnF': ('VlnEns_susVib_*_v2', 1), 'va': ('ViolaEns_susvib_*_v1_1', 1), 'vaF': ('ViolaEns_susvib_*_v2_1', 1), 'vc': ('Cello_susvib_*_v1_1', 1), 'vcF': ('susvib_*_v3_1', 1), 'cb': ('BKCtbss_SusNV_*', 1), 'solo': ('LLVln_ArcoVib_*_p', 0),
     'vnS': ('VlnEns_Spic_*_v1_rr?', 1), 'vnSF': ('VlnEns_Spic_*_v2_rr1', 1), 'vaS': ('Violas_spic_*_rr?', 1), 'vcS': ('Cello_spic_*_v1_RR?', 1), 'vnP': ('VlnEns_Pizz_*_rr?', 1), 'vaP': ('ViolaEns_pizz_*_rr1', 1), 'vcP': ('Cello_pizzT_*_RR?', 1), 'cbP': ('BKCtbss_Pizz_*', 1), 'trem': ('VlnEns_Trem_*_v1', 1), 'vcT': ('Cello_trem_*', 1), 'fl': ('LDFlute_expvib_*', 1), 'horn': ('MOHorn_sus_*_v1_1', 1), 'glk': ('glock_medium_*', 1), 'nyl': ('INSGuitarNylon_*_Vel03Pick_*', 0), 'nylS': ('INSGuitarNylon_*_Vel02Pick_*', 0)}
BANK = {}
for k, (p, o) in B.items():
    l = []
    for f in sorted(glob.glob(HERE + '/samples/inst/' + p.replace('[', '?') + '.wav')):
        g = re.findall(r'_([A-G](?:#|s)?[0-8])(?=_|$)', os.path.basename(f)[:-4]); l.append((m(g[-1].replace('s', '#')) + 12 * o, f))
    assert l, k; BANK[k] = l
CENT = {'pno': -8, 'pnoF': -8, 'harp': 9, 'vnP': 0, 'cbP': -10, 'glk': -8, 'horn': 7}
TOP = {'pno': 7800, 'pnoF': 12000, 'vn': 9000, 'vnF': 11000, 'va': 8500, 'vaF': 10000, 'solo': 10500, 'trem': 9000, 'harp': 11000}
TUNE = json.load(open(HERE + '/tuning.json')) if os.path.exists(HERE + '/tuning.json') else {}  # cents, measured from the recordings
MANY = ('vnS', 'vnSF', 'vaS', 'vcS', 'vnP', 'vcP', 'nyl', 'nylS', 'pnoF')  # quick notes borrow their neighbours' recordings, so no two in a row are the same
@lru_cache(900)
def take(inst, note, rr):
    L = BANK[inst]; base = min({a for a, _ in L}, key=lambda a: (abs(a - note), a)); near = sorted({a for a, _ in L if abs(a - note) <= abs(base - note) + (3 if inst in MANY else 0)}, key=lambda a: abs(a - note)); c = [(a, f) for a in near for b, f in L if b == a]; base, f = c[rr % len(c)]; fix = TUNE.get(os.path.basename(f), 0)
    y, sr = sf.read(f, always_2d=True, frames=sf.info(f).samplerate * 9); y = np.repeat(y, 2, 1) if y.shape[1] == 1 else y[:, :2]; r = sr / SR * 2 ** ((note - base + (CENT.get(inst, 0) + fix) / 100) / 12)
    if r > 1.05: y = sg.sosfilt(sg.butter(6, min(0.49 * sr, 0.46 * sr / r * 1.0), fs=sr, output='sos'), y, axis=0)
    x = np.arange(0, len(y) - 2, r); y = np.stack([ndi.map_coordinates(s, [x], order=3) for s in y.T], 1)
    e = ndi.uniform_filter1d(np.abs(y).max(1), 144); pk = e[:int(1.4 * SR)].max(); on = max(0, int(np.argmax(e > pk * 0.07)) - 120); y = y[on:]
    y = sg.sosfilt(sg.butter(2, 32, 'hp', fs=SR, output='sos'), y, axis=0)
    if inst in TOP: y = sg.sosfilt(sg.butter(1, TOP[inst], fs=SR, output='sos'), y, axis=0)
    w = int(0.05 * SR); q = y[:int(1.6 * SR)]; n = max(1, len(q) // w); lv = np.sort(np.sqrt((q[:n * w].reshape(n, w, 2) ** 2).mean((1, 2))))[-3:].mean(); y = y / max(lv, 1e-5); y[:48] *= np.linspace(0, 1, 48)[:, None]; return y.astype(np.float32)
dry = {k: np.zeros((N, 2)) for k in ('keys', 'str', 'plk', 'low', 'drum', 'hand')}
WHERE = {'pno': ('keys', -0.12, 0.8), 'pnoF': ('keys', -0.12, 0.8), 'harp': ('plk', 0.32, 0.6), 'vn': ('str', -0.38, 0.7), 'vnF': ('str', -0.38, 0.7), 'va': ('str', 0.16, 0.6), 'vaF': ('str', 0.16, 0.6), 'vc': ('str', 0.38, 0.6), 'vcF': ('str', 0.38, 0.6), 'cb': ('low', 0.28, 0.4), 'solo': ('str', -0.14, 0.5), 'vnS': ('str', -0.42, 0.6), 'vnSF': ('str', -0.42, 0.6), 'vaS': ('str', 0.2, 0.5), 'vcS': ('str', 0.42, 0.5), 'vnP': ('plk', -0.4, 0.5), 'vaP': ('plk', 0.15, 0.5), 'vcP': ('plk', 0.36, 0.5), 'cbP': ('low', 0.2, 0.3), 'trem': ('str', -0.46, 0.8), 'vcT': ('str', 0.4, 0.7), 'fl': ('str', 0.06, 0.5), 'horn': ('str', 0.1, 0.5), 'glk': ('plk', 0.4, 0.5), 'nyl': ('plk', -0.05, 0.7), 'nylS': ('plk', -0.05, 0.7)}
count = {}; LOG = []
OFF = 0.0  # the piece was written before the typed opening was added (+2.5 s) and two scenes after the silk were cut (-1.5 s)
def place(bus, t, y, pan=0.0, width=1.0):
    t += OFF
    mid = y.mean(1, keepdims=True); y = mid + (y - mid) * width; y = y * np.array([np.sqrt(1 - pan), np.sqrt(1 + pan)]); i = int(round(t * SR)); a = max(0, -i); j = min(N, i + len(y)); dry[bus][i + a:j] += y[a:a + j - i - a]
def play(inst, t, note, d=0.5, v=-18.0, atk=None, rel=None, swell=None, human=1.0, early=0.0):
    """One played note. swell = (start, peak position 0..1, end) in dB, the bow arm; each player is a little off."""
    note = m(note); k = (inst, note); count[k] = count.get(k, int(rng.integers(0, 2))) + 1; y = take(inst, note, count[k]); bow = inst in ('vn', 'vnF', 'va', 'vaF', 'vc', 'vcF', 'cb', 'solo', 'trem', 'vcT', 'fl', 'horn')
    rel = rel if rel is not None else (0.28 if bow else 0.5); atk = atk if atk is not None else (0.07 if bow else 0.0); n = min(len(y), int((d + rel) * SR)); y = y[:n].astype(np.float64).copy(); x = np.arange(n) / SR
    g = np.ones(n)
    if atk: g *= np.clip(x / atk, 0, 1) ** 1.3
    g *= np.where(x > d, np.cos(np.clip((x - d) / rel, 0, 1) * np.pi / 2) ** 2, 1.0)
    if swell: a, p, z = swell; g *= db(np.interp(x / d, [0, p, 1.0, 1.0 + rel / d], [a, 0, z, z - 3]))
    g *= db(v + rng.normal(0, 0.9) * human); tt = t - early - (0.06 if bow and atk > 0.04 else 0) + rng.normal(0, 0.0075) * human; b, pan, w = WHERE[inst]; place(b, tt, y * g[:, None], pan, w); LOG.append((round(t + OFF, 3), inst, note, round(d, 3), round(v, 1)))
@lru_cache(99)
def hand(i):
    y, _ = sf.read(f'{HERE}/samples/hand/{i}.wav', always_2d=True); e = np.abs(y).max(1); return y / e.max(), int(np.argmax(e > e.max() * 0.06))
def foley(i, t, v=-20, rate=1.0, a=0.0, d=None, fi=0.003, fo=0.06, pan=0.0, lp=None, hp=None, bus='hand', onset=True):
    y, on = hand(i); s = int(a * SR) + (max(0, on - 96) if onset and a == 0 else 0); y = y[s:s + int((d * rate if d else 60) * SR)]; x = np.arange(0, len(y) - 2, rate); y = np.stack([ndi.map_coordinates(c, [x], order=1) for c in y.T], 1)
    if lp: y = sg.sosfilt(sg.butter(2, lp, fs=SR, output='sos'), y, axis=0)
    if hp: y = sg.sosfilt(sg.butter(2, hp, 'hp', fs=SR, output='sos'), y, axis=0)
    n = len(y); g = np.ones(n); k = min(n, int(fi * SR)); g[:k] = np.linspace(0, 1, k); k = min(n, int(fo * SR)); g[-k:] *= np.linspace(1, 0, k) ** 1.5; w = int(0.02 * SR); r = np.sqrt(np.convolve((y ** 2).mean(1), np.ones(w) / w, 'same').max()) + 1e-9; place(bus, t, y / r * (g * db(v))[:, None], pan)
def drum(f, t, v, rate=1.0, d=1.6, lp=None, pan=0.0):
    y, sr = sf.read(f'{HERE}/samples/inst/{f}.wav', always_2d=True); y = np.repeat(y, 2, 1) if y.shape[1] == 1 else y[:, :2]; e = np.abs(y).max(1); on = max(0, int(np.argmax(e > e.max() * 0.1)) - 48); y = y[on:on + int(d * rate * sr)]; x = np.arange(0, len(y) - 2, rate * sr / SR); y = np.stack([ndi.map_coordinates(c, [x], order=1) for c in y.T], 1)
    if lp: y = sg.sosfilt(sg.butter(2, lp, fs=SR, output='sos'), y, axis=0)
    y = y / (np.abs(y).max() + 1e-9); k = min(len(y), int(0.25 * SR)); y[-k:] *= np.linspace(1, 0, k)[:, None]; place('drum', t + rng.normal(0, 0.004), y * db(v + rng.normal(0, 0.8)), pan)
low = lambda t, v=-9, r=1.0: drum('bdrum_mp_1', t, v, r, 2.4, 900)
dum = lambda t, v=-13: foley(562, t, v, rng.uniform(0.86, 0.9), d=0.5, bus='drum', pan=0.05)
tek = lambda t, v=-21: foley(558, t, v, rng.uniform(1.22, 1.34), d=0.22, bus='drum', pan=-0.12, hp=240)
def chordline(t, notes, d, v, sw=None):  # a string section breathing together
    for inst, nt, dv in notes: play(inst, t, nt, d, v + dv, swell=sw or (-7, 0.55, -5), atk=0.12, rel=0.4)
def pulse(t, n, pat, inst, v, acc=(3.0, 0, -1, 1.5, 0, -1), step=E8, hum=1.0, shape=None):
    for i in range(n): nt = pat[i % len(pat)]; s = shape(i / n) if shape else 0; nt is not None and play(inst, t + i * step, nt, 0.16, v + acc[i % 6] + s, human=hum)

# I · Six hands. The piano is alone with each craft; one more player joins at every letter.
def key(t, v=-21, r=1.0): foley(2541, t, v - 2, r * rng.uniform(0.92, 1.06), d=0.14, pan=rng.uniform(-0.15, 0.15)); foley(2933, t + 0.004, v - 6, r * rng.uniform(0.95, 1.15), d=0.12, lp=2600)
foley(1530, 0.05, -33, 0.8, fo=0.5)
for t, ch in zip(Q['keys'], 'Фарқ дар як хат.'): key(t, -27 if ch == ' ' else -22, 0.8 if ch == ' ' else 1.0)
for t, n, v in [(0.5, 'D4', -20), (1.0, 'F4', -20), (1.3333, 'G4', -20), (1.5, 'A4', -18.5), (1.6667, 'C5', -19), (1.8333, 'D5', -18), (2.0, 'E5', -16.5)]: play('pno', t, n, 0.5 if t < 2 else 0.95, v, rel=0.5, human=0.5)
play('pno', 2.0, 'D2', 0.95, -19, rel=0.3); play('glk', 2.02, 'A6', 0.9, -28); play('vc', 2.15, 'D3', 0.85, -23, swell=(-14, 0.97, 0), atk=0.3, rel=0.12); play('va', 2.15, 'A3', 0.85, -25, swell=(-14, 0.97, 0), atk=0.3, rel=0.12); foley(1898, 2.3, -33, 0.6, d=0.7, fi=0.3, fo=0.06, onset=False)
OFF = 2.5
for t, n, d, v in [(0.5, 'D4', 2.6, -17), (0.92, 'A4', 2.2, -18.5), (1.28, 'E5', 2.0, -17), (2.0, 'Bb2', 2.4, -17), (2.03, 'F3', 2.2, -21), (2.0, 'D5', 1.2, -15.5), (2.52, 'C5', 1.0, -18), (2.86, 'A4', 1.1, -19), (3.12, 'Bb4', 0.8, -18.5)]: play('pno', t, n, d, v, rel=0.9, human=0.5)
foley(2384, 1.98, -31, 0.7)
def arp(t, pat, v, d=0.9, inst='pno'): [play(inst, t + i * E8 + (0.012 if i % 3 == 1 else 0), n, max(0.2, min(d, next((z for z in (3.5, 6.0, 8.5, 11.0, 13.0, 15.0) if z > t), 99) - t - i * E8)), v + (2.6 if i == 0 else 0.9 if i % 6 == 3 else 0) - 0.15 * i, rel=0.3) for i, n in enumerate(pat) if n]
# lamp: F
foley(2585, 3.5, -22); foley(1119, 3.67, -36, 1.4); play('pno', 3.5, 'F2', 2.4, -16, rel=0.8); arp(3.5, ['A3', 'C4', 'F4', 'A4', 'C5', None], -19.5); play('pno', 4.5, 'C5', 1.4, -15, rel=0.8); arp(4.5, [None, 'F4', 'A4', None, 'A4', 'C5', 'F5', 'E5', 'C5'], -20); chordline(3.6, [('va', 'C4', 0), ('vn', 'A4', -1)], 2.2, -27); play('harp', 4.5, 'F5', 1.5, -22); play('harp', 4.52, 'C4', 1.5, -24)
# plaster: C
foley(1269, 5.96, -27, 0.72, d=0.42); foley(1269, 6.48, -31, 0.8, a=0.5, d=0.35, onset=False); foley(2933, 7.0, -27, 0.8, d=0.4); play('pno', 6.0, 'C2', 2.4, -16, rel=0.8); arp(6.0, ['G3', 'E4', 'G4', 'C5', 'D5', 'E5'], -19); play('pno', 7.0, 'G5', 1.3, -15.5, rel=0.8); arp(7.0, [None, 'E5', 'C5', 'G4', 'C5', 'E5', 'D5', 'C5', 'G4'], -20)
for t, n in [(6.0, 'C3'), (6.5, 'G3'), (7.0, 'C3'), (7.5, 'E3'), (8.0, 'G3')]: play('vcP', t, n, 0.8, -19.5)
chordline(5.95, [('va', 'E4', 0), ('vn', 'G4', -1), ('vc', 'C3', -2)], 2.4, -25.5)
# embroidery: G minor
for k, (t, r) in enumerate([(8.46, 0.9), (8.98, 1.05), (9.48, 0.95), (9.98, 1.1), (10.48, 1.0)]): foley(1898, t, -30, r, d=0.36, fo=0.2, pan=(-0.3, 0.3)[k % 2]); foley(2384, t + 0.08, -36, 1.5)
play('pno', 8.5, 'G2', 2.4, -15.5, rel=0.8); arp(8.5, ['D4', 'G4', 'Bb4', 'D5', 'Bb4', 'G4'], -18.5); play('pno', 9.5, 'F5', 1.3, -14.5, rel=0.8); arp(9.5, [None, 'D5', 'Bb4', 'G4', 'Bb4', 'D5', 'E5', 'D5', 'Bb4'], -19.5)
pulse(8.5, 15, ['D4', 'G4', 'D4', 'Bb4', 'G4', 'D4'], 'vaS', -25.5, shape=lambda u: 2.5 * u)
for t, n in [(8.5, 'G2'), (9.0, 'D3'), (9.5, 'G2'), (10.0, 'Bb2'), (10.5, 'D3')]: play('vcP', t, n, 0.8, -18.5)
chordline(8.45, [('vn', 'D5', 0), ('va', 'G4', -1), ('vc', 'G3', -1)], 2.45, -24); play('harp', 9.5, 'Bb5', 1.4, -22)
# copper: B flat
for t, v, r in [(11.0, -25, 0.92), (11.5, -33, 1.1), (11.75, -25, 0.96), (12.25, -33, 1.16), (12.5, -31, 1.02)]: foley(2183, t, v, r, d=0.7, fo=0.5, pan=0.25, hp=400)
play('pno', 11.0, 'Bb1', 2, -14.5, rel=0.7); arp(11.0, ['F4', 'Bb4', 'D5', 'F5'], -17.5); arp(11.75, ['G5', 'F5', 'D5', 'Bb4', 'D5', 'F5', 'G5'], -18); pulse(11.0, 12, ['D4', 'F4', 'Bb4', 'F4', 'D4', 'F4'], 'vaS', -23, shape=lambda u: 2 * u); pulse(11.0, 12, ['Bb4', 'D5', 'F5', 'D5', 'Bb4', 'D5'], 'vnS', -26, shape=lambda u: 2.5 * u)
for t, n in [(11.0, 'Bb2'), (11.5, 'F3'), (11.75, 'Bb2'), (12.25, 'D3'), (12.5, 'F3')]: play('vcP', t, n, 0.7, -17.5); t in (11.0, 11.75) and play('cbP', t, 'Bb1', 1.2, -17)
chordline(10.95, [('vn', 'F5', 0), ('va', 'D4', -1), ('vc', 'Bb3', -1)], 2.0, -22.5); play('glk', 11.0, 'F6', 1.2, -29); play('glk', 11.75, 'D6', 1.2, -29)
# wood: A, leaning home
for t, v, r in [(13.0, -20, 0.8), (13.33, -27, 0.95), (13.5, -24, 0.88), (13.75, -20, 0.82), (14.08, -27, 0.95), (14.25, -24, 0.9), (14.5, -22, 0.84), (14.67, -24, 0.92), (14.83, -22, 0.98)]: foley(2933, t, v - 3, r * 1.1, d=0.2, pan=-0.2, lp=3500); drum('claves_pp1', t, v - 9, r * 0.62, 0.3)
play('pno', 13.0, 'A1', 1.9, -13.5, rel=0.4); arp(13.0, ['E4', 'A4', 'C#5', 'E5'], -17); arp(13.75, ['G5', 'E5', 'C#5', 'A4', 'C#5', 'E5', 'G5'], -16.5); pulse(13.0, 12, ['E4', 'A4', 'C#5', 'A4', 'E4', 'A4'], 'vaS', -21.5, shape=lambda u: 4 * u); pulse(13.0, 12, ['C#5', 'E5', 'A5', 'E5', 'C#5', 'E5'], 'vnS', -23.5, shape=lambda u: 5 * u); pulse(13.0, 12, ['A2', 'E3', 'A3', 'E3', 'A2', 'E3'], 'vcS', -23.5, shape=lambda u: 5 * u)
for t in (13.0, 13.75, 14.5): play('cbP', t, 'A1', 1, -15.5)
chordline(12.95, [('vn', 'E5', 0), ('vnF', 'G5', -2), ('va', 'C#5', -1), ('vcF', 'A3', -1)], 1.95, -20.5, (-9, 0.97, 0)); play('trem', 13.6, 'A4', 1.36, -23, swell=(-14, 0.98, 0), atk=0.3, rel=0.08)
low(13.0, -15); low(13.75, -14); [drum('bdrum_muted_mp_1', 14.5 + i / 6, -16 + 2 * i, 1.0, 0.5) for i in range(3)]

# II · The dance. Theme in the violins and the plucked strings, drum in six.
R = {'Dm': ('D2', 'D3', ['D4', 'A4', 'F4', 'D5', 'A4', 'F4'], ['F4', 'A4', 'D5']), 'Bb': ('Bb1', 'Bb2', ['D4', 'Bb4', 'F4', 'D5', 'Bb4', 'F4'], ['D4', 'F4', 'Bb4']), 'C': ('C2', 'C3', ['E4', 'G4', 'C5', 'E5', 'C5', 'G4'], ['E4', 'G4', 'C5']), 'F': ('F1', 'F2', ['C4', 'A4', 'F4', 'C5', 'A4', 'F4'], ['C4', 'F4', 'A4']), 'Gm': ('G1', 'G2', ['D4', 'Bb4', 'G4', 'D5', 'Bb4', 'G4'], ['D4', 'G4', 'Bb4']), 'A': ('A1', 'A2', ['E4', 'A4', 'C#5', 'E5', 'C#5', 'A4'], ['E4', 'A4', 'C#5'])}
def groove(t, ch, n=6, v=0.0, kit=1, up=False):
    r, r2, ost, tri = R[ch]; play('cbP', t, r, min(0.8, n * E8 * 0.9), -13.5 + v, rel=0.12); play('vcP', t, r2, 0.45, -16.5 + v, rel=0.15)
    if n == 6: play('vcP', t + 0.5, m(r2) + 7, 0.4, -18.5 + v); play('cbP', t + 5 * E8, m(r) + 7, 0.3, -18.5 + v)
    pulse(t, n, ost, 'vaS', -20.5 + v); pulse(t, n, [m(x) - 12 for x in ost], 'vcS', -23.5 + v); pulse(t, n, [None, tri[1], tri[2]] * 2, 'vnP', -22 + v)
    if up: pulse(t, n, [m(x) + 12 for x in ost], 'vnS', -24 + v)
    if kit: dum(t, -14 + v); n == 6 and tek(t + 2 * E8, -23 + v); n == 6 and dum(t + 3 * E8, -18.5 + v); tek(t + (4 if n == 6 else 2) * E8, -21 + v); n == 6 and tek(t + 5 * E8, -24.5 + v); kit > 1 and low(t, -13 + v)
def tune(t, seq, v=-17, oct=0, rub=True, bow=True, step=E8):
    for n, d in seq:
        if n:
            if bow: play('vnF' if v > -18 else 'vn', t, m(n) + oct, d * step * 0.98, v - 0.5, swell=(-3, 0.35, -4), atk=0.045, rel=0.16)
            if rub: play('nyl', t, m(n), d * step + 0.04, v + 0.5, rel=0.22); play('nyl', t + 0.011 + rng.uniform(0, 0.004), m(n) + 12 if m(n) < 67 else m(n), d * step + 0.02, v - 6, rel=0.2)
        t += d * step
TH = [('A4', 2), ('D5', 1), ('E5', 1), ('F5', 2), ('E5', 2), ('D5', 1), ('C5', 3), ('D5', 2), ('Bb4', 1), ('C5', 1), ('D5', 2), ('C5', 2), ('A4', 4), ('Bb4', 2), ('D5', 1), ('G5', 1), ('F5', 2), ('E5', 2), ('F5', 1), ('E5', 1), ('D5', 1), ('C5', 1), ('C#5', 2), ('E5', 1), ('A5', 5), ('F5', 1), ('E5', 1), ('D5', 2)]
foley(2604, 14.62, -27, 1.3, d=0.6, fo=0.3); low(15.0, -7); drum('susp_hit_softmall_p', 15.0, -24, 1.0, 2.5)
for i, (ch, k) in enumerate([('Dm', 1), ('Dm', 1), ('Bb', 1), ('F', 1), ('Gm', 1), ('C', 1)]): groove(15.0 + i, ch, v=0.18 * i, kit=k + (i in (0, 2, 4)), up=i >= 4)
tune(15.0, TH, -16.5)
for t, ch, d in [(15.0, 'Dm', 1.9), (17.0, 'Bb', 0.95), (18.0, 'F', 0.95), (19.0, 'Gm', 0.95), (20.0, 'C', 0.95)]: play('pnoF', t, R[ch][0], d, -15.5, rel=0.12); play('pnoF', t, R[ch][1], d, -17, rel=0.12)
chordline(17.0, [('va', 'D4', 0), ('vc', 'Bb2', 0)], 1.0, -22); chordline(18.0, [('va', 'C4', 0), ('vc', 'A2', 0)], 1.0, -22); chordline(19.0, [('va', 'D4', 0), ('vc', 'G2', 0)], 1.0, -21); chordline(20.0, [('va', 'E4', 0), ('vc', 'C3', 0)], 1.0, -21)
groove(21.0, 'A', 3, 1.0, 1, True)
# the summit: the floor drops away for a moment, the line climbs
low(21.5, -7.5); play('pnoF', 21.5, 'D2', 0.95, -14, rel=0.12); play('pnoF', 21.5, 'A2', 0.95, -17, rel=0.12); play('pnoF', 22.5, 'Bb1', 0.95, -14.5, rel=0.12); play('pnoF', 22.5, 'F2', 0.95, -17, rel=0.12); groove(21.5, 'Dm', 6, 0.4, 1, True); groove(22.5, 'Bb', 6, 0.8, 1, True); chordline(21.45, [('vnF', 'A5', 0), ('vaF', 'F4', -1), ('vcF', 'D3', -1), ('horn', 'A3', -3)], 1.05, -19); chordline(22.45, [('vnF', 'D5', -1), ('vaF', 'F4', -1), ('vcF', 'Bb2', -1), ('horn', 'D4', -3)], 1.05, -19)
tune(23.5, [('D5', 2), ('E5', 1), ('F5', 1), ('G5', 2), ('A5', 2), ('G5', 1), ('F5', 1), ('E5', 2)], -16); groove(23.5, 'Gm', 6, 1.0, 2, True); groove(24.5, 'A', 6, 1.4, 1, True); chordline(24.45, [('vnF', 'E5', 0), ('vaF', 'C#5', -1), ('vcF', 'A2', 0)], 1.02, -19, (-8, 0.97, 0))
# hands under the sheets
foley(1105, 16.93, -27, 1.1, d=0.5, fo=0.3); foley(1104, 17.34, -28, 1.0, d=0.5, fo=0.3); foley(1104, 17.76, -27, 1.15, d=0.5, fo=0.3)
for a, n in zip(Q['typed'], (27, 26, 30)): [key(17.0 + a + i * 2 * Q['speed'], -28, 1.15) for i in range(n // 2)]
for t, r in [(18.97, 0.9), (19.47, 1.0), (19.97, 0.85)]: foley(2380, t - 0.05, -25, r, d=0.4, fo=0.2); foley(2933, t + 0.05, -29, 0.7, d=0.3, lp=1800)
foley(2995, 20.5, -21, 0.85, d=0.4); foley(1267, 21.3, -33, 1.0, a=5, d=2.6, fi=0.6, fo=0.8, onset=False)
for t in (24.0, 24.5, 25.0): foley(1104, t - 0.03, -31, 1.2, d=0.4, fo=0.25)

# III · The name. Everyone stops; one plucked string speaks.
low(25.5, -13); play('pno', 25.5, 'D2', 2.6, -17, rel=0.6); play('pno', 25.5, 'D3', 2.6, -21, rel=0.6)
for t, n, d, v in [(25.5, 'A3', 1.3, -15), (25.66, 'D4', 1.2, -17), (26.0, 'F4', 0.6, -14.5), (26.2, 'E4', 0.4, -18), (26.37, 'F4', 0.4, -18.5), (26.52, 'E4', 0.5, -17), (26.78, 'D4', 0.9, -16), (27.08, 'C#4', 0.5, -17.5), (27.28, 'D4', 0.9, -17)]: play('nyl', t, n, d, v, rel=0.6, human=0.4); play('nylS', t + 0.012, m(n), d, v - 5, rel=0.6, human=0.4)
for i, n in enumerate(['A3', 'A3', 'A3']): play('nylS', 27.55 + i * 0.14, n, 0.3, -24 + i * 1.5)
play('vc', 27.3, 'D3', 0.75, -21, swell=(-16, 0.97, 0), atk=0.25, rel=0.2); play('vcT', 27.3, 'A3', 0.72, -25, swell=(-16, 0.97, 0), atk=0.25, rel=0.1)

for t in (25.5, 25.66, 25.83, 26.0, 26.2, 26.37): key(t, -25, 0.85)
# IV · Six strings. Each weight is one string of the lute; then the hand strums.
def pluck(t, n, v, d=1.8):  # the palm damps the strings when the harmony moves
    stop = next((s for s in (30.0, 31.0, 32.0) if s > t + 0.05), 99); d, r = (stop - t - 0.05, 0.09) if t + d > stop - 0.05 else (d, 0.7)
    play('nyl', t, n, d, v, rel=r, human=0.4); play('nyl', t + 0.009, n, d, v - 3.5, rel=r, human=0.4); play('vcP' if m(n) < 60 else 'vnP', t, n, min(0.5, d), v - 7, rel=min(r, 0.5), human=0.4)
for i, n in enumerate(['D3', 'A3', 'D4', 'F4', 'A4', 'D5']): pluck(28.0 + i * E8, n, -14.5 + (1.5 if i == 0 else 0))
play('cbP', 28.0, 'D2', 1.6, -15); dum(28.0, -19)
for t, n, d in [(29.0, 'E5', 2), (29.333, 'F5', 1), (29.5, 'E5', 1), (29.667, 'D5', 1), (29.833, 'C5', 1)]: pluck(t, n, -16.5, 0.7)
play('cbP', 29.0, 'D2', 0.9, -17); dum(29.0, -20); tek(29.333, -25); tek(29.667, -24); dum(29.5, -23)
for s, (c, b) in zip(Q['poemSwap'], [(['Bb2', 'F3', 'Bb3', 'D4', 'F4', 'Bb4'], 'Bb1'), (['A2', 'E3', 'A3', 'C#4', 'E4', 'G4'], 'A1')]):
    for i, n in enumerate(c): pluck(s + i * 0.1, n, -14 + (1 if i == 0 else 0), 1.4)
    play('cbP', s, b, 0.9, -14.5); dum(s, -16); [tek(s + k * E8, -23) for k in (4, 5)]
chordline(30.0, [('va', 'D4', 0), ('vc', 'Bb2', 0)], 1.0, -25); chordline(31.0, [('vn', 'G5', -1), ('va', 'C#5', 0), ('vcF', 'A2', 0)], 1.0, -21, (-13, 0.98, 0)); play('trem', 31.2, 'E5', 0.8, -23, swell=(-16, 0.98, 0), atk=0.3, rel=0.06); pulse(31.5, 3, ['A2', 'A2', 'A2'], 'vcS', -18, acc=(0, 1.5, 3))

# V · Silk. The loom keeps time, the whole room plays.
low(32.0, -6.5); drum('susp_hit_softmall_p', 32.0, -22, 1.0, 3)
for i in range(21): t = 32 + i * E8; i % 3 == 0 and foley(2933, t, -24 - (i % 6 > 0) * 3, 0.62, d=0.25, lp=1500, pan=-0.3); i % 3 == 1 and foley(1898, t, -33, 1.5, d=0.22, pan=0.3); i % 3 == 2 and drum('claves_pp1', t, -32, 0.5, 0.25)
for i, ch in enumerate(['Dm', 'Bb', 'C']): groove(32.0 + i, ch, v=0.6 + 0.4 * i, kit=2, up=True); play('pnoF', 32.0 + i, R[ch][0], 0.95, -14, rel=0.3)
groove(35.0, 'A', 3, 2.0, 2, True); tune(32.0, [('D5', 2), ('E5', 1), ('F5', 3), ('F5', 1), ('E5', 1), ('D5', 1), ('D5', 3), ('E5', 2), ('F5', 1), ('G5', 3), ('A5', 1), ('G5', 1), ('E5', 1)], -15.5)
chordline(34.0, [('vnF', 'G5', -1), ('vaF', 'E4', 0), ('vcF', 'C3', 0), ('horn', 'G3', -3)], 1.5, -19.5, (-8, 0.97, 0)); drum('susp_hit_woodmall_roll_cresc', 34.3, -25, 1.25, 1.3); foley(1898, 35.36, -22, 0.42, d=1.6, fo=0.9); foley(1898, 36.6, -28, 0.36, d=1.8, fo=1.0, pan=0.3)
# the cloth lets go: long bows over running piano
BIG = [(35.5, 1.25, 'Bb', 'D3', 'F4', 'D5'), (36.75, 1.25, 'C', 'E3', 'G4', 'E5'), (38.0, 1.5, 'F', 'F3', 'A4', 'A5'), (39.5, 1.0, 'Gm', 'G3', 'Bb4', 'F5'), (40.5, 1.0, 'A', 'E3', 'A4', 'E5')]
for t, d, ch, a, b, c in BIG:
    r, r2, ost, tri = R[ch]; low(t, -7 if t != 36.75 else -11); play('cb', t, m(r) + (12 if m(r) < 33 else 0), d, -15, atk=0.06, swell=(0, 0.1, -3)); play('cbP', t, r, 1, -14); play('pnoF', t, r, d, -13.5, rel=0.4); play('pnoF', t, r2, d, -16, rel=0.4)
    for inst, n, dv in [('vcF', r2, 0), ('vcF', a, -2), ('vaF', b, -1.5), ('horn', a, -2.5), ('vnF', m(c) - 12, -2.5)]: play(inst, t, n, d + 0.06, -17.5 + dv, swell=(-4, 0.5, -3), atk=0.09, rel=0.35)
    k = int(round(d / E8)); pulse(t, k, [m(x) + 0 for x in ost], 'vaS', -20); pulse(t, k, [m(x) + 12 for x in ost], 'pnoF', -21.5, hum=0.7); pulse(t, k, ost, 'vnS', -22)
    dum(t, -14); [tek(t + j * E8, -22 - (j % 2)) for j in range(2, k, 2)]; t + 0.75 < t + d - 0.2 and dum(t + 0.75, -18)
for t, n, d in [(35.5, 'D5', 0.83), (36.33, 'F5', 0.42), (36.75, 'E5', 0.83), (37.58, 'G5', 0.42), (38.0, 'A5', 1.0), (39.0, 'G5', 0.25), (39.25, 'E5', 0.25), (39.5, 'F5', 0.67), (40.17, 'D5', 0.33), (40.5, 'E5', 0.5), (41.0, 'C#5', 0.5)]: play('vnF', t, n, d, -13.5, swell=(-3, 0.4, -2), atk=0.05, rel=0.2, early=0.02); play('solo', t, n, d, -16.5, swell=(-3, 0.4, -2), atk=0.05, rel=0.2); play('vnF', t, m(n) + 12, d, -21, swell=(-3, 0.4, -2), atk=0.06, rel=0.2); play('nyl', t, n, d + 0.3, -17, rel=0.4)
foley(1898, 37.96, -25, 0.5, d=1.4, fo=0.7, pan=-0.25); foley(2541, 39.9, -27, 1.0, d=0.2); foley(2541, 40.5, -28, 1.1, d=0.2)
OFF = 1.0

# VI · Nothing to pay. Tiptoe, then one colour after another.
low(43.0, -11); play('pno', 43.0, 'D2', 1.2, -17, rel=0.4)
for t, n in [(43.0, 'A4'), (43.333, 'D5'), (43.5, 'E5'), (43.667, 'F5'), (44.0, 'E5'), (44.333, 'D5'), (44.5, 'C5')]: play('vnP', t, n, 0.4, -15.5); play('nyl', t, m(n) - 12, 0.5, -18); play('glk', t, m(n) + 12, 0.8, -31)
for t, n in [(43.0, 'D3'), (43.5, 'A3'), (44.0, 'Bb2'), (44.5, 'A2'), (44.833, 'C#3')]: play('vcP', t, n, 0.4, -16); tek(t + E8, -25)
foley(2183, 43.5, -30, 1.3, d=0.5, fo=0.4, hp=600)
for i, (b, x) in enumerate([('D3', ['A4', 'D5', 'F5']), ('E3', ['A4', 'C#5', 'G5']), ('F3', ['A4', 'D5', 'F5']), ('G3', ['Bb4', 'D5', 'G5']), ('A3', ['A4', 'D5', 'A5']), ('Bb3', ['Bb4', 'D5', 'G5']), ('B3', ['B4', 'D5', 'G#5']), ('C#4', ['A4', 'E5', 'A5'])]):
    t = 45.0 + i * Q['each']; v = -18 + 0.75 * i; play('vcS', t, b, 0.2, v + 1); play('vcS', t, m(b) - 12, 0.2, v); play('vaS', t, x[0], 0.2, v); play('vnSF', t, x[1], 0.2, v - 1); play('vnSF', t, x[2], 0.2, v); play('pnoF', t, m(b) - 12, 0.3, v, rel=0.15); play('cbP', t, m(b) - 12, 0.3, v + 1); dum(t, -17 + 0.5 * i); tek(t + 0.125, -25 + 0.5 * i); foley(2384, t - 0.02, -31, 1.2)
play('trem', 46.0, 'A5', 0.98, -23, swell=(-14, 0.98, 0), atk=0.3, rel=0.05)
low(47.0, -5.5); drum('bdrum_muted_mf_1', 47.0, -12, 1.0, 1); drum('susp_hit_softmall_p', 47.0, -22, 1.0, 3); dum(47.0, -13)
for inst, n, dv in [('vnF', 'D6', -3), ('vnF', 'A5', 0), ('vnF', 'D5', 0), ('vaF', 'F4', 0), ('vaF', 'A4', -1), ('vcF', 'D3', 1), ('vcF', 'A3', 0), ('horn', 'D4', -2), ('cb', 'D2', 0)]: play(inst, 47.0, n, 1.0, -16.5 + dv, atk=0.03, rel=0.9, swell=(0, 0.1, -9))
for n, v in [('D1', -13), ('D2', -13), ('A2', -16), ('D4', -17), ('F4', -18), ('A4', -17), ('D5', -15)]: play('pnoF', 47.0, n, 2.2, v, rel=1.2)

# VII · Paper again.
for t, n, d, v in [(48.35, 'D4', 2.4, -18.5), (48.85, 'A4', 2.2, -19.5), (49.22, 'E5', 2.0, -18), (49.95, 'F5', 1.0, -18.5), (50.5, 'D5', 2.0, -17)]: play('pno', t, n, d, v, rel=1.2, human=0.4)
play('pno', 50.5, 'D2', 2.0, -18, rel=1.0); chordline(48.2, [('va', 'F4', 0), ('vc', 'D3', 0), ('solo', 'A4', -2)], 2.2, -28); pluck(50.5, 'D4', -16, 1.6); play('nyl', 50.53, 'A4', 1.6, -19, rel=0.6); foley(1530, 48.0, -35, 0.8, fo=0.5)

# The room: one hall for everyone, built from real-hall proportions; hands sit closer than players.
def hall(rt, n, pre, seed):
    r = np.random.default_rng(seed); L = int(n * SR); x = np.arange(L) / SR; out = np.zeros((L, 2))
    for c in range(2):
        z = r.standard_normal(L); acc = np.zeros(L)
        for lo, hi, k in [(60, 250, 1.12), (250, 900, 1.0), (900, 2800, 0.82), (2800, 6500, 0.52), (6500, 13000, 0.3)]: acc += sg.sosfilt(sg.butter(2, [lo, hi], 'bp', fs=SR, output='sos'), z) * np.exp(-6.91 * x / (rt * k)) * (0.85 if hi < 300 else 1)
        bloom = 1 - np.exp(-x / 0.018); out[:, c] = acc * bloom
        for d, g in [(11, .6), (17, .5), (23, .45), (31, .34), (41, .28), (53, .2)]: i = int((d + r.uniform(-1.6, 1.6)) / 1000 * SR); out[i:i + 3, c] += g * np.array([0.5, 1, 0.5]) * np.abs(acc[:2000]).max() * (1 if r.random() > .3 else -1)
    out /= np.sqrt((out ** 2).sum(0).mean()); return np.vstack([np.zeros((int(pre * SR), 2)), out])
H1, H2 = hall(2.1, 2.8, 0.018, 4), hall(0.7, 1.0, 0.006, 9); conv = lambda a, h: np.stack([sg.fftconvolve(a[:, c], h[:, c])[:N] for c in range(2)], 1); hp = lambda a, f: sg.sosfilt(sg.butter(2, f, 'hp', fs=SR, output='sos'), a, axis=0)
GAIN = {'keys': 1.5, 'str': 0.0, 'plk': 1.0, 'low': 4.0, 'drum': 1.5, 'hand': 0.5}; SEND = {'keys': -11, 'str': -8.5, 'plk': -10.5, 'low': -19, 'drum': -14, 'hand': -19}
mix = np.zeros((N, 2)); send = np.zeros((N, 2)); near = np.zeros((N, 2))
for k, a in dry.items(): a = a * db(GAIN[k]); mix += a; send += a * db(SEND[k]); near += a * db(-17 if k in ('hand', 'plk', 'keys') else -22)
mix += conv(hp(send, 150), H1) + conv(hp(near, 120), H2)
air, _ = hand(1267); L = len(air); a = np.vstack([air[int(8 * SR):]] * 3)[:N]; a = sg.sosfilt(sg.butter(1, 1500, fs=SR, output='sos'), a, axis=0); mix += a / np.sqrt((a ** 2).mean()) * db(-64)  # the sound of a quiet room
def bell(a, f, g, q, kind='peak'):  # console EQ
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w); r = 2 * np.sqrt(A) * al
    if kind == 'peak': b, d = [1 + al * A, -2 * c, 1 - al * A], [1 + al / A, -2 * c, 1 - al / A]
    else: b, d = [A * ((A + 1) - (A - 1) * c + r), 2 * A * ((A - 1) - (A + 1) * c), A * ((A + 1) - (A - 1) * c - r)], [(A + 1) + (A - 1) * c + r, -2 * ((A - 1) + (A + 1) * c), (A + 1) + (A - 1) * c - r]
    return sg.lfilter(b, d, a, axis=0)
mix = bell(bell(bell(mix, 85, 4.0, 0.7, 'shelf'), 1700, -2.6, 0.6), 360, -1.2, 0.8)
# the conductor: quiet hands, a dance, a held breath, then silk
RIDE = [(0, -1.0), (2.9, -1.0), (6.0, -2.5), (11.0, -1.5), (15.5, -1.5), (17.45, -0.5), (17.5, -2.2), (23.9, -1.2), (27.9, -0.4), (28.0, -4), (30.5, -5.5), (33.5, -4.5), (34.45, -3), (34.5, -2), (37.9, -0.2), (38.0, 2.4), (43.9, 2.8), (44.0, -5), (45.9, -5), (46.0, -3), (47.9, 1), (48.0, 2.6), (49.0, 0), (49.4, -3), (53.5, -3)]
x = np.arange(N) / SR; mix *= db(np.interp(x, *zip(*RIDE)))[:, None]; mix *= np.clip((DUR - x) / 0.5, 0, 1)[:, None] ** 1.2
mix = np.tanh(mix / np.abs(mix).max() * 1.15) * 0.6; sf.write(HERE + '/build/raw.wav', mix, SR, subtype='PCM_24'); json.dump(LOG, open(HERE + '/build/notes.json', 'w')); print(len(LOG), 'notes played')
