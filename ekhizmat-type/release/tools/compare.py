from fontTools.ttLib import TTFont
from pathlib import Path
import uharfbuzz as hb
from fontTools.pens.recordingPen import RecordingPen
import sys

old = Path(sys.argv[1])
new = Path("fonts/variable/NavJovid[wdth,wght].ttf")
orig, vf = TTFont(old), TTFont(new)
before, after = [hb.Font(hb.Face(p.read_bytes())) for p in [old, new]]


def run(f, text, w, d):
    f.set_variations({"wdth": d, "wght": w})
    b = hb.Buffer()
    b.add_str(text)
    b.guess_segment_properties()
    hb.shape(f, b)
    return [
        (i.codepoint, p.x_advance, p.x_offset, p.y_offset)
        for i, p in zip(b.glyph_infos, b.glyph_positions)
    ]


lines = [
    "NavJovid Visual AVENUE navigation, 2026. Change every update.",
    "Субҳ ба хайр! Ҷавонӣ, Хуҷанд, Душанбе, шаҳрҳои Тоҷикистон.",
    "Вы́бор го́рода. Щука, фрукты, поезда, транспорт и движение.",
]
print("Advance and positioning comparison with NavJovid 1.101")
assert orig.getBestCmap() == vf.getBestCmap()
assert orig.getGlyphOrder() == vf.getGlyphOrder()
for d in (75, 87.5, 100, 112.5, 125):
    for w in (300, 350, 400, 500, 570, 600, 650, 700, 800):
        for text in lines:
            assert run(before, text, w, d) == run(after, text, w, d)
        for i in range(len(orig.getGlyphOrder())):
            assert before.get_glyph_h_advance(i) == after.get_glyph_h_advance(i)
        print(d, w, len(orig.getGlyphOrder()), "advances and 3 sample runs identical")
print("Width tests")
for w in (300, 400, 570, 650, 800):
    for line in lines:
        runs = [
            sum(p[1] for p in run(after, line, w, 75 + step / 2)) for step in range(101)
        ]
        assert all(y > x for x, y in zip(runs, runs[1:]))
        print(
            w,
            line[:9],
            *[round(runs[i] * 100 / runs[50], 2) for i in [0, 25, 50, 75, 100]],
        )
    for d in [75, 87.5, 100, 112.5, 125]:
        g = vf.getGlyphSet(location={"wdth": d, "wght": w})
        pen = RecordingPen()
        g["H"].draw(pen)
        l, r = sorted({pt[0] for _, pts in pen.value for pt in pts if pt[1] == 0})[:2]
        print("H", w, d, round(r - l, 1), int(g["H"].width))
        for ch in "ӢӣӮӯ":
            pen = RecordingPen()
            g[vf.getBestCmap()[ord(ch)]].draw(pen)
            pts = [pts[0] for op, pts in pen.value[-5:-1]]
            assert len({x for x, y in pts}) == 2 and len({y for x, y in pts}) == 2
