"""NavKhat, the score. Piano, strings, lute-like plucked strings and frame drum, 6/8 at one bar a second.
Every note is a recording of a player and every touch a recording of hands (the CC0 / free samples and the player engine of ../v2/score.py, read as they are)."""
import os, re; HERE5 = os.path.dirname(os.path.abspath(__file__)); V2 = os.path.abspath(HERE5 + '/../v2'); src = open(V2 + '/score.py').read()
cut = lambda a, b: src[src.index(a):src.index(b)] if b else src[src.index(a):]
eng = cut('"""', '# I · Six hands').replace("HERE = os.path.dirname(os.path.abspath(__file__)); Q = json.load(open(HERE + '/cues.json'))", f"HERE = {V2!r}; Q = {{'dur': 41.0}}"); assert "'dur': 41.0" in eng
exec(eng); exec(cut('def key(', 'foley(1530, 0.05')); exec(cut("R = {'Dm'", 'TH = [')); OFF = 0.0; os.makedirs(HERE5 + '/build', exist_ok=True)
def arp(t, pat, v, end, inst='pno'): [play(inst, t + i * E8, n, max(0.2, min(0.9, end - t - i * E8)), v + (2.4 if i == 0 else 0.8 if i % 6 == 3 else 0), rel=0.3) for i, n in enumerate(pat) if n]
def lute(t, notes, v, d=1.2, gap=0.028, rel=0.4):  # fingers across the strings, low to high
    for i, n in enumerate(notes): play('nyl', t - 0.028 + i * gap, n, d, v - 0.5 * i, rel=rel, human=0.4); i == 0 and play('vcP', t - 0.02, n, min(0.5, d), v - 6, rel=0.3, human=0.3)
def hitlow(t, n, v=-14, d=1.2): play('pnoF', t, n, d, v, rel=0.4, human=0.2); play('cbP', t, m(n) + (12 if m(n) < 31 else 0), min(d, 1.0), v + 0.5, rel=0.2, human=0.2)

# 0.0  the line is typed; the view lifts and the sentence is whole
BEAT = [8, 12, 14, 18, 22, 26, 28, 32, 34, 38, 42, 44, 48, 52, 54, 58]; T = [b / 24 for b in BEAT]
for t, ch in zip(T, 'Фарқ дар як хат.'): key(t, -27 if ch == ' ' else -21, 0.8 if ch == ' ' else 1.0)
for i, n, d, v in [(0, 'D4', .4, -19), (2, 'F4', .3, -20), (3, 'A4', .5, -18), (5, 'D4', .3, -20), (6, 'G4', .3, -19), (7, 'Bb4', .5, -18), (9, 'D5', .4, -17.5), (10, 'C5', .5, -18), (12, 'E5', .3, -17), (13, 'F5', .3, -16.5), (14, 'A5', 1.0, -15.5)]: play('pno', T[i], n, d, v, rel=0.5, human=0.4)
play('pno', 0.333, 'D2', 1.4, -20, rel=0.4); play('pno', 2.25, 'Bb2', 1.1, -18, rel=0.3); play('pno', 2.25, 'F3', 1.1, -21, rel=0.3)
chordline(1.5, [('va', 'D4', 0), ('vc', 'Bb2', 0)], 1.95, -25, (-12, 0.96, 0)); play('vn', 2.3, 'A4', 1.15, -23, swell=(-12, 0.97, 0), atk=0.25, rel=0.06); foley(2604, 2.98, -29, 1.3, d=0.5, fi=0.3, fo=0.05, onset=False)

# 3.5  six letters. An eighth-note pulse never stops; every stroke lands with a drum
def letters(t, n, r, ost, v, hi=False):
    pulse(t, n, ost, 'vaS', v); pulse(t, n, [m(x) - 12 for x in ost], 'vcS', v - 3); hi and pulse(t, n, [m(x) + 12 for x in ost], 'vnS', v - 3); play('cbP', t, r, 0.8, -16)
def strike(t, bass, top, v=0.0): low(t, -8.5 + v); dum(t, -14 + v); hitlow(t, bass, -14.5 + v, 0.7); [play('pnoF', t, n, 0.6, -17 + v, rel=0.4, human=0.2) for n in top]
play('pno', 3.5, 'D2', 1, -17); pulse(3.5, 6, ['D3', 'A3', 'D3', 'F3', 'A3', 'D3'], 'vcS', -25, shape=lambda u: 5 * u); play('vc', 3.55, 'D3', 0.93, -23, swell=(-14, 0.98, 0), atk=0.3, rel=0.06)
strike(4.5, 'D1', ['D4', 'A4', 'D5'], 1.0); foley(2933, 4.5, -21, 0.7, d=0.3, lp=2600); letters(4.5, 6, 'D2', R['Dm'][2], -21.5)
letters(5.5, 6, 'Bb1', R['Bb'][2], -21); strike(5.917, 'Bb1', ['F4', 'Bb4', 'F5']); foley(2183, 5.917, -20, 0.9, d=0.9, fo=0.6, hp=300, pan=0.2)
letters(6.5, 6, 'G1', R['Gm'][2], -20.5); strike(6.96, 'G1', ['D4', 'Bb4', 'G5']); foley(2933, 6.96, -19, 0.55, d=0.35, lp=1800, pan=-0.15)
letters(7.5, 6, 'C2', R['C'][2], -20, True); strike(7.875, 'C2', ['E4', 'C5', 'G5'], 0.5); foley(1269, 7.875, -24, 0.72, d=0.4); dum(8.105, -19); tek(8.19, -23)
letters(8.5, 4, 'F1', R['F'][2], -19.5, True); strike(8.86, 'F1', ['F4', 'A4', 'C5']); play('glk', 8.86, 'A6', 1.0, -23); play('glk', 8.90, 'F6', 1.0, -26); play('harp', 8.86, 'C5', 1.2, -19)
letters(9.25, 4, 'A1', R['A'][2], -19, True); strike(9.59, 'A1', ['E4', 'C#5', 'A5'], 1.0); foley(2585, 9.59, -24); play('trem', 9.3, 'A4', 0.72, -22, swell=(-14, 0.98, 0), atk=0.2, rel=0.05)

# 10.0  the row: six strokes, six notes up the strings, then the whole room
low(10.0, -8); hitlow(10.0, 'D1', -14, 1.9)
for i, n in enumerate(['D4', 'F4', 'A4', 'D5', 'F5', 'A5']): t = 10.22 + i / 6; v = -17 + 0.8 * i; play('vnSF', t, n, 0.2, v, human=0.3); play('vaS', t, m(n) - 12, 0.2, v, human=0.3); play('pnoF', t, n, 0.5, v - 1, rel=0.4, human=0.3); play('harp', t, n, 0.9, v - 1.5); tek(t, -23 + i * 0.6); dum(t, -21 + i)
for inst, n, dv in [('vnF', 'D5', -1), ('vnF', 'A5', 0), ('vaF', 'F4', 0), ('vcF', 'D3', 0), ('horn', 'A3', -3)]: play(inst, 11.22, n, 0.62, -17.5 + dv, atk=0.05, rel=0.35, swell=(-1, 0.15, -8))
low(11.22, -9)

# 12.0  one word on one string. The lute leads, hands underneath, nobody else speaks
for t, c, b in [(12.0, ['D3', 'A3', 'D4', 'F4'], 'D2'), (12.5, ['D3', 'A3', 'D4', 'G4'], None), (13.0, ['Bb2', 'F3', 'D4', 'A4'], 'Bb1'), (13.5, ['Bb2', 'F3', 'D4', 'Bb4'], None), (14.0, ['C3', 'G3', 'E4', 'C5'], 'C2')]: lute(t, c, -13.5 + (t - 12) * 0.5, 0.46, 0.012, 0.12); b and play('cbP', t, b, 0.8, -14.5); dum(t, -16 + (t - 12) * 0.6); tek(t + 2 * E8, -25)
for t, c, b in [(14.5, ['A2', 'E3', 'A3'], 'A1'), (15.0, ['F2', 'C3', 'A3', 'C4', 'F4', 'A4'], 'F1'), (15.5, ['G2', 'D3', 'Bb3', 'D4', 'G4'], 'G1')]: lute(t, c, -12.5, 0.46, 0.010, 0.12); hitlow(t, b, -16, 0.45); low(t, -14); dum(t, -15); [tek(t + k * E8, -25 + k) for k in (1, 2)]
for t, c, b in [(16.0, ['D3', 'A3', 'F4'], 'D2'), (16.5, ['E3', 'A3', 'G4'], 'C#2'), (17.0, ['D3', 'A3', 'D4', 'F4', 'A4', 'D5'], 'D1')]: lute(t, c, -12.5 + (1.5 if t == 17 else 0), 0.46 if t < 17 else 0.95, 0.014, 0.12 if t < 17 else 0.5); hitlow(t, b, -15.5, 0.45 if t < 17 else 0.9); low(t, -12 if t < 17 else -8); dum(t, -15)
pulse(16.0, 9, ['D4', 'F4', 'A4'], 'vnP', -24); chordline(14.95, [('va', 'C4', 0), ('vc', 'F2', 0)], 1.0, -26); foley(2604, 17.5, -27, 1.2, d=0.55, fi=0.35, fo=0.05, onset=False); play('vc', 17.3, 'D3', 0.68, -20, swell=(-16, 0.98, 0), atk=0.25, rel=0.05)

# 18.0  one string becomes hundreds: each doubling adds a desk of players
for k, (inst, n) in enumerate([('vcF', 'D3'), ('vaF', 'A3'), ('va', 'D4'), ('vn', 'F4'), ('vn', 'A4'), ('trem', 'D5'), ('trem', 'F5'), ('trem', 'A5')]): t = 18.0 + 0.115 * k; play(inst, t, n, 19.46 - t, -20.5 - 0.3 * k, swell=(-9, 0.97, 0), atk=0.10, rel=0.08); play('nyl', t, n, 0.6, -18 + 0.4 * k, rel=0.4, human=0.3); play('harp', t, n, 0.7, -21, human=0.3)
low(18.0, -9); foley(1898, 18.45, -25, 0.9, d=1.1, fi=0.4, fo=0.08, onset=False, pan=0.2); pulse(18.5, 6, ['D3', 'D3', 'D3'], 'vcS', -21, shape=lambda u: 5 * u)

# 19.5  the letter folds over: 1, 2, 4 … 256, each one sooner than the last
FT = [20.08, 20.44, 20.76, 21.03, 21.26, 21.46, 21.63, 21.78]
play('pnoF', 19.5, 'Bb1', 0.55, -15, rel=0.1); play('cbP', 19.5, 'Bb1', 0.55, -14); dum(19.5, -15); low(19.5, -11)
for i, (t, b, c) in enumerate(zip(FT, ['Bb1', 'C2', 'D2', 'E2', 'F2', 'G2', 'G#2', 'A2'], [('D4', 'F4', 'Bb4'), ('E4', 'G4', 'C5'), ('F4', 'A4', 'D5'), ('G4', 'C5', 'E5'), ('A4', 'C5', 'F5'), ('Bb4', 'D5', 'G5'), ('B4', 'D5', 'G#5'), ('C#5', 'E5', 'A5')])):
    v = -17 + 0.55 * i; d = (FT + [22.0])[i + 1] - t; play('vcS', t, m(b) + 12, 0.2, v, human=0.2); play('cbP', t, b, d, v + 1.5, rel=0.08, human=0.2); play('pnoF', t, b, d, v, rel=0.1, human=0.2)
    for inst, n in zip(('vaS', 'vnSF', 'vnSF'), c): play(inst, t, n, 0.2, v, human=0.2)
    dum(t, -15 + 0.35 * i); low(t, -14 + 0.5 * i); drum('claves_pp1', t, -23, 0.55, 0.25); foley(2933, t, -24, 0.75 + 0.05 * i, d=0.2, lp=3200); foley(1105, t - 0.10, -30, 1.3 + 0.08 * i, d=0.25, fo=0.12)
play('trem', 21.0, 'A5', 0.97, -22, swell=(-14, 0.98, 0), atk=0.3, rel=0.04); play('vnF', 21.0, 'C#5', 0.97, -21, swell=(-14, 0.98, 0), atk=0.3, rel=0.04)

# 22.0  it is cloth. Everyone, long bows over a running ostinato
BIG = [(22.0, 1.0, 'Dm', 'D3', 'F4'), (23.0, 0.5, 'C', 'E3', 'G4'), (23.5, 1.0, 'Bb', 'D3', 'F4'), (24.5, 0.5, 'F', 'C3', 'A4'), (25.0, 0.75, 'Gm', 'G3', 'Bb4'), (25.75, 0.5, 'A', 'E3', 'A4')]
for t, d, ch, a, b in BIG:
    r, r2, ost, tri = R[ch]; full = t in (22.0, 23.5, 25.0); low(t, -5.5 if t == 22 else -8 if full else -12); hitlow(t, r, -13 if full else -15, d); play('cb', t, m(r) + (12 if m(r) < 33 else 0), d, -15, atk=0.06, swell=(0, 0.1, -3))
    for inst, n, dv in [('vcF', r2, 0), ('vcF', a, -2), ('vaF', b, -1.5), ('horn', a, -2.5)]: play(inst, t, n, d + 0.05, -17.5 + dv, swell=(-3, 0.5, -3), atk=0.07, rel=0.3)
    k = int(d / E8 + 0.01); pulse(t, k, ost, 'vaS', -19.5); pulse(t, k, ost, 'vnS', -21.5); pulse(t, k, [m(x) + 12 for x in ost], 'pnoF', -21.5, hum=0.7); dum(t, -13.5); [tek(t + j * E8, -22 - (j % 2)) for j in range(1, k)]; k > 3 and dum(t + 0.5, -17)
for t, n, d in [(22.0, 'A5', .667), (22.667, 'G5', .167), (22.833, 'F5', .167), (23.0, 'E5', .333), (23.333, 'G5', .167), (23.5, 'F5', .667), (24.167, 'D5', .167), (24.333, 'E5', .167), (24.5, 'F5', .333), (24.833, 'A5', .167), (25.0, 'Bb5', .5), (25.5, 'A5', .25), (25.75, 'G5', .25), (26.0, 'E5', .25)]: play('vnF', t, n, d, -13.5, swell=(-3, 0.4, -2), atk=0.045, rel=0.18, early=0.02); play('solo', t, n, d, -16.5, swell=(-3, 0.4, -2), atk=0.045, rel=0.18); play('vnF', t, m(n) - 12, d, -18, swell=(-3, 0.4, -2), atk=0.05, rel=0.18); play('nyl', t, m(n) - 12, d + 0.2, -17, rel=0.3)
drum('susp_hit_softmall_p', 22.0, -21, 1.0, 3)
for t, r, d, p in [(22.15, .7, 1.2, -0.2), (23.5, .48, 1.4, 0.25), (25.0, .42, 1.3, -0.25), (26.15, .36, 1.1, 0.3)]: foley(1898, t, -24, r, d=d, fo=0.7, pan=p)

# 26.25  the cloth is gone and it is quiet. A small clean thing in the dark
low(26.25, -12); play('pno', 26.25, 'D2', 1.6, -17, rel=0.6); play('pno', 26.25, 'A2', 1.6, -21, rel=0.6)
for t, n, v in [(26.75, 'D5', -17), (27.0, 'A5', -18), (27.333, 'F5', -18.5), (27.667, 'E5', -18)]: play('pno', t, n, 0.9, v, rel=0.8, human=0.4); play('harp', t, m(n) + 0, 0.9, -23)
for t in (28.0, 28.167, 28.333, 28.5, 28.667, 28.833, 29.0, 29.167, 29.333): i = round((t - 28) * 6); play('vnP', t, ['D5', 'A4', 'F4', 'G4', 'Bb4', 'D5', 'E5', 'C5', 'A4'][i], 0.3, -19 + 0.35 * i); play('nylS', t, m(['D4', 'A3', 'F3', 'G3', 'Bb3', 'D4', 'E4', 'C4', 'A3'][i]), 0.3, -19 + 0.3 * i, rel=0.2)
play('vcP', 28.0, 'Bb2', 0.5, -16); play('vcP', 28.5, 'G2', 0.5, -16); play('vcP', 29.0, 'A2', 0.5, -15); key(28.0, -27, 1.1); foley(1898, 28.42, -33, 1.2, d=0.5, fi=0.2, fo=0.2, onset=False); key(29.05, -27, 1.2)
# 29.5  it turns to us and the page runs
for i, ch in enumerate(['Dm', 'Bb', 'C']): groove(29.5 + i, ch, v=-1.6 + 0.9 * i, kit=1, up=i > 1)
play('pnoF', 29.5, 'D2', 0.95, -16, rel=0.15); play('pnoF', 30.5, 'Bb1', 0.95, -16, rel=0.15); play('pnoF', 31.5, 'C2', 0.95, -15.5, rel=0.15); low(29.5, -12); low(31.2, -13); dum(31.2, -16); foley(2933, 31.2, -25, 0.8, d=0.2, lp=2600)
tune(29.5, [('A4', 2), ('D5', 1), ('E5', 1), ('F5', 2), ('F5', 2), ('E5', 1), ('D5', 3), ('E5', 2), ('G5', 1), ('C6', 3)], -17)
for t in (30.60, 31.35, 31.92): foley(1104, t, -31, 1.35, d=0.3, fo=0.2)
# 32.5  the lid opens, the light comes up
hitlow(32.5, 'G1', -14.5, 1.45); low(32.5, -9); chordline(32.45, [('vaF', 'D4', 0), ('vcF', 'G2', 0), ('vnF', 'Bb4', -1), ('vn', 'G5', -1)], 1.55, -18.5, (-12, 0.95, 0)); arp(32.5, ['G3', 'D4', 'G4', 'Bb4', 'D5', 'G5', 'A5', 'Bb5', 'D6'], -19, 34.0, 'pnoF'); pulse(33.0, 6, R['Gm'][2], 'vaS', -23, shape=lambda u: 5 * u); play('harp', 32.5, 'G4', 1.2, -20); foley(2380, 33.72, -29, 0.8, d=0.3, fo=0.2, lp=2500)
# 34.0  three weights, three steps up
low(34.0, -10); groove(34.0, 'Bb', 6, 0.6, 1, True); groove(35.0, 'A', 6, 1.0, 1, True); groove(36.0, 'A', 3, 1.4, 1, True)
for t, b, c in [(34.25, 'Bb1', ['D4', 'F4', 'Bb4']), (34.75, 'G1', ['D4', 'G4', 'D5']), (35.25, 'A1', ['E4', 'A4', 'C#5', 'E5', 'A5'])]: lute(t, c, -13, 0.48 if t < 35 else 1.1, 0.012, 0.15); hitlow(t, b, -14.5, 0.48 if t < 35 else 1.1); [play('vnSF', t, n, 0.2, -18) for n in c[-2:]]; low(t, -11)
chordline(35.25, [('vnF', 'A5', 0), ('vaF', 'C#5', -1), ('vcF', 'A2', 0), ('horn', 'E4', -3)], 1.2, -18, (-9, 0.97, 0)); play('trem', 35.4, 'E5', 1.06, -22, swell=(-14, 0.98, 0), atk=0.3, rel=0.05)

# 36.5  the name, and the room lets go
play('pno', 36.5, 'D2', 1.3, -19, rel=0.3)
for f, n, v in zip([8, 12, 16, 20, 24, 28, 32], ['D4', 'F4', 'A4', 'D5', 'E5', 'F5', 'A5'], [-18, -18, -17.5, -17, -16.5, -16, -15]): t = 36.5 + f / 24; key(t, -21); play('pno', t, n, 0.5 if f < 32 else 2.4, v, rel=0.8, human=0.3); f in (8, 20, 32) and play('nyl', t, m(n) - 12, 0.9, -18, rel=0.5)
low(37.833, -8.5); hitlow(37.833, 'D1', -14.5, 2.4); play('pno', 37.833, 'D2', 2.6, -15, rel=1.0); play('pno', 37.833, 'F4', 2.4, -19, rel=1.0); lute(37.833, ['D3', 'A3', 'D4', 'F4', 'A4', 'D5'], -15, 2.2, 0.030, 0.9)
chordline(37.75, [('vn', 'A4', -1), ('va', 'F4', 0), ('va', 'D4', 0), ('vc', 'D3', 0), ('vc', 'A2', -1)], 2.2, -20.5, (-6, 0.25, -14)); play('glk', 37.85, 'A6', 1.5, -29)
play('pno', 39.75, 'E5', 0.5, -20, rel=0.8); play('pno', 40.0, 'D5', 1.0, -19, rel=0.8); foley(2585, 40.62, -23); play('nylS', 40.62, 'D3', 0.4, -24, rel=0.3)

tail = cut('# The room:', '# the conductor:'); exec(tail)
RIDE = [(0, -1.5), (3.4, -1.0), (3.5, -3.0), (4.4, -2.5), (4.5, -1.5), (10.0, -1.0), (11.9, 0), (12.0, -2.0), (14.5, -2.0), (17.9, -1.5), (18.0, -2.5), (19.45, 0.5), (19.5, -1.0), (21.95, 0.8), (22.0, 2.2), (26.2, 2.6), (26.3, -0.5), (29.4, -1.0), (29.5, -2.0), (32.4, -1.0), (32.5, -1.5), (34.0, 0), (36.45, 1.5), (36.5, -3.5), (41, -3.5)]
x = np.arange(N) / SR; mix *= db(np.interp(x, *zip(*RIDE)))[:, None]; mix *= np.clip((DUR - x) / 0.35, 0, 1)[:, None] ** 1.2
mix = np.tanh(mix / np.abs(mix).max() * 1.15) * 0.6; sf.write(HERE5 + '/build/raw.wav', mix, SR, subtype='PCM_24'); json.dump(LOG, open(HERE5 + '/build/notes.json', 'w')); print(len(LOG), 'notes played')
