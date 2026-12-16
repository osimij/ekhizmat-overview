"""Check all exports for shaping, vertical fit and equal-width numerals."""

import unicodedata
from io import BytesIO
from pathlib import Path

import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent
ALPHABETS = "АБВГҒДЕЁЖЗИӢЙКҚЛМНОПРСТУӮФХҲЦЧҶШЩЪЫЬЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ"
TEST = ALPHABETS + ALPHABETS.lower() + "0123456789№«»—–.,:;!?"


def shape(font, text, tabular=False):
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"tnum": tabular})
    assert all(g.codepoint for g in buf.glyph_infos), text
    return [
        (g.codepoint, p.x_advance) for g, p in zip(buf.glyph_infos, buf.glyph_positions)
    ]


def test(name, fmt):
    font = TTFont(ROOT / name / (name + "." + fmt))
    assert font["name"].getDebugName(1).replace(" ", "") == name
    assert set(map(ord, TEST)) <= font.getBestCmap().keys()
    stream = BytesIO()
    font.flavor = None
    font.save(stream)
    shaper = hb.Font(hb.Face(stream.getvalue()))
    for weight in [300, 400, 450, 500, 550, 600, 680, 700, 800]:
        shaper.set_variations({"wght": weight})
        shape(shaper, TEST)
        assert len({w for _, w in shape(shaper, "0123456789", True)}) == 1
        for word in ["ӢӣӮӯ", "Хуҷанд", "ҳуқуқӣ", "Ёжик", "Йӯ"]:
            assert shape(shaper, word) == shape(
                shaper, unicodedata.normalize("NFD", word)
            )
        f = instantiateVariableFont(font, {"wght": weight})
        for c in TEST:
            key = f.getBestCmap()[ord(c)]
            g = f["glyf"][key]
            g.recalcBounds(f["glyf"])
            assert g.xMin < g.xMax and g.yMin < g.yMax and f["hmtx"][key][0] > 0, (
                c,
                weight,
            )
            assert f["hhea"].descent <= g.yMin and g.yMax <= f["hhea"].ascent, (
                c,
                weight,
            )
    print(name, fmt, "passed")


def shape_and_spacing(font, k):
    glyf = font["glyf"]
    xy, ends, flags = glyf[k].getCoordinates(glyf)
    return list(xy), list(ends), [v & 1 for v in flags], font["hmtx"][k]


def test_navjovid():
    for kind, ext in (("variable", "ttf"), ("web", "woff2")):
        source = ROOT / "release/fonts" / kind / f"NavJovid[wdth,wght].{ext}"
        assert source.read_bytes() == (ROOT / "NavJovid" / f"NavJovid.{ext}").read_bytes()
    assert (ROOT / "release/OFL.txt").read_bytes() == (ROOT / "NavJovid/OFL.txt").read_bytes()


    # Check the new contours by character rather than the early sketch's point order.
    font = TTFont(ROOT / "NavJovid/NavJovid.ttf")
    for weight in (300, 400, 570, 800):
        g = instantiateVariableFont(font, {"wdth": 100, "wght": weight})
        cmap = g.getBestCmap()
        def drawing(c):
            return shape_and_spacing(g, cmap[ord(c)])
        assert drawing("a") == drawing("а")
        assert len(drawing("a")[1]) == 2
        for c in "ҚқҲҳҶҷ":
            tail = [p for p in drawing(c)[0] if p[1] < 0]
            assert len(tail) == 2 and all(y == -156 for x,y in tail)
        for c in "ӢӣӮӯ":
            pts, ends, flags, _ = drawing(c)
            assert ends[-1]-ends[-2] == 4 and all(flags[-4:])
            assert all(len(set(coords)) == 2 for coords in zip(*pts[-4:]))
        for c in "Дд":
            pts, ends, _, _ = drawing(c)
            assert len(ends) == 2 and min(y for x,y in pts) == -120
        for c in "MМм":
            pts, ends, flags, _ = drawing(c)
            assert len(pts) == 13 and all(flags)
            assert pts[9][1] == pts[10][1] < pts[3][1] < pts[8][1]
        assert len(drawing("y")[0]) == 8 and all(drawing("y")[2])
        assert not all(drawing("у")[2])


test_navjovid()
for family in ["Monday38", "Anor", "Davr", "NavJovid"]:
    for extension in ["ttf", "woff2"]:
        test(family, extension)


def test_poster():
    fixed = TTFont(ROOT / "Davr/Davr-Poster.ttf", checkChecksums=2)
    assert "fvar" not in fixed and fixed["name"].getDebugName(1) == "Davr Poster"
    variable = TTFont(ROOT / "Davr/Davr.ttf")
    reference = instantiateVariableFont(variable, {"wght": 570})
    assert fixed.getBestCmap() == reference.getBestCmap()
    for c in TEST:
        k = fixed.getBestCmap()[ord(c)]
        assert fixed["hmtx"][k] == reference["hmtx"][k]
        expected, ends, flags = reference["glyf"][k].getCoordinates(reference["glyf"])
        actual, actual_ends, actual_flags = fixed["glyf"][k].getCoordinates(
            fixed["glyf"]
        )
        assert list(ends) == list(actual_ends)
        assert [f & 1 for f in flags] == [f & 1 for f in actual_flags]
        assert max(abs(v) for pt in actual - expected for v in pt) <= 1, c
    print("Davr Poster matches weight 570")


test_poster()
