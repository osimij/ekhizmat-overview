# NavKhat outlines for Blender: cubic beziers in em units, y up. -> data/glyphs.json
# uv run --with fonttools --with uharfbuzz glyphs.py
import json, os
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
FONT = os.path.expanduser('~/Desktop/NavKhat/NavKhat.ttf'); U = 1000
BASE = {'Қ': 'К', 'Ғ': 'Г', 'Ҷ': 'Ч', 'Ӯ': 'У', 'Ҳ': 'Х', 'Ӣ': 'И'}
cache = {}
def inst(wg, wd):
    k = (wg, wd)
    if k not in cache:
        f = instantiateVariableFont(TTFont(FONT), {'wght': wg, 'wdth': wd}, inplace=False, optimize=False); cache[k] = (f, f.getGlyphSet(), f.getBestCmap())
    return cache[k]
def contours(name, wg, wd, dx=0):  # every contour: list of [on, handle_right, handle_left_of_next] as closed cubic segments
    f, gs, _ = inst(wg, wd); p = DecomposingRecordingPen(gs); gs[name].draw(p); out = []; cur = None
    P = lambda q: ((q[0] + dx) / U, q[1] / U)
    for op, a in p.value:
        if op == 'moveTo': cur = [P(a[0])]; segs = []
        elif op == 'lineTo': e = P(a[0]); segs.append(('l', cur[-1], e)); cur.append(e)
        elif op == 'qCurveTo':
            pts = [q for q in a]; off = pts[:-1]; end = pts[-1]
            for i, o in enumerate(off):
                e = end if i == len(off) - 1 else ((o[0] + off[i + 1][0]) / 2, (o[1] + off[i + 1][1]) / 2); s = cur[-1]; O = P(o); E = P(e)
                c1 = (s[0] + 2 / 3 * (O[0] - s[0]), s[1] + 2 / 3 * (O[1] - s[1])); c2 = (E[0] + 2 / 3 * (O[0] - E[0]), E[1] + 2 / 3 * (O[1] - E[1])); segs.append(('c', s, c1, c2, E)); cur.append(E)
        elif op == 'closePath':
            if max(abs(cur[-1][0] - cur[0][0]), abs(cur[-1][1] - cur[0][1])) > 1e-6: segs.append(('l', cur[-1], cur[0]))
            n = len(segs); pts = []
            for i, s in enumerate(segs):
                pr = segs[i - 1]; hl = pr[3] if pr[0] == 'c' else [s[1][0] + (pr[1][0] - s[1][0]) / 3, s[1][1] + (pr[1][1] - s[1][1]) / 3]; e = s[4] if s[0] == 'c' else s[2]
                hr = s[2] if s[0] == 'c' else [s[1][0] + (e[0] - s[1][0]) / 3, s[1][1] + (e[1] - s[1][1]) / 3]; pts.append([[round(v, 5) for v in q] for q in (hl, s[1], hr)])
            out.append(pts)
    return out
def shape(text, wg, wd):
    f = hb.Font(hb.Face(hb.Blob.from_file_path(FONT))); f.set_variations({'wght': wg, 'wdth': wd}); b = hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(f, b, {'kern': True}); x = 0; r = []
    order = inst(wg, wd)[0].getGlyphOrder()
    for i, p in zip(b.glyph_infos, b.glyph_positions): r.append((order[i.codepoint], x + p.x_offset, i.cluster)); x += p.x_advance
    return r, x / U
def word(text, wg, wd=100):
    g, adv = shape(text, wg, wd); return {'text': text, 'adv': adv, 'at': [x / U for _, x, _ in g], 'glyphs': [contours(n, wg, wd, x) for n, x, _ in g]}
six = json.load(open('../v2/build/six.json')); out = {'six': {}}
for L, B in BASE.items():
    s = six[L]; _, _, cm = inst(700, 100); x0, y0, x1, y1 = [v / U for v in s['r']]
    out['six'][L] = {'base': contours(cm[ord(B)], 700, 100, s['dx']), 'line': [x0, -y1, x1, -y0], 'adv': s['adv'] / U}
out['type'] = word('Фарқ дар як хат.', 700, 108); out['name'] = word('NavKhat', 700, 100)
# one word on both axes: the font is linear between these corners, so nine masters give every style exactly
out['var'] = {'text': 'хат', 'wg': [300, 400, 800], 'wd': [75, 100, 125], 'm': {f'{g},{d}': word('хат', g, d) for g in (300, 400, 800) for d in (75, 100, 125)}}
t = {f'{g}': word('хат', g, 100)['glyphs'] for g in (600,)}; a, b, c = [out['var']['m'][f'{g},100']['glyphs'][1][0][3][1] for g in (400, 800)] + [t['600'][1][0][3][1]]
print('linear check', a, b, c, 'mid', [(p + q) / 2 for p, q in zip(a, b)]); json.dump(out, open('data/glyphs.json', 'w'), ensure_ascii=False); print(os.path.getsize('data/glyphs.json'), {k: v['line'] for k, v in out['six'].items()}, out['type']['adv'], out['name']['adv'])
