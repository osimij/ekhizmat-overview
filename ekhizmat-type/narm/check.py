"""Check Narm.ttf and Narm.woff2 in the given folder."""

from io import BytesIO
from pathlib import Path
from unicodedata import normalize

import sys

import glyphsets
import ots
import uharfbuzz as hb
from fontTools.ttLib import TTFont

root = Path(sys.argv[1])
styles = ["Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold"]
weights = dict(zip(styles, range(300, 801, 100)))
alphabet = "АБВГҒДЕЁЖЗИӢЙКҚЛМНОПРСТУӮФХҲЦЧҶШЩЪЫЬЭЮЯABCDEFGHIJKLMNOPQRSTUVWXYZ"
sample = alphabet + alphabet.lower() + " 0123456789.,!?—«»"
sets = [
    set(glyphsets.unicodes_per_glyphset("GF_" + key))
    for key in ("Latin_Core", "Cyrillic_Core", "Cyrillic_Plus")
]
reference = TTFont(root / "Narm.ttf")
cmap = set(reference.getBestCmap())
base = set(TTFont(Path(__file__).resolve().parents[2] / "design-system/assets/fonts/NavKhat.woff2").getBestCmap()); extra = sorted(cmap - base)
assert len(base) == 784 and not base - cmap
print(len(cmap), "characters, new:", " ".join(f"{c:04X}" for c in extra))


def shape(font, s, lang, **flags):
    buf = hb.Buffer()
    buf.add_str(s)
    buf.guess_segment_properties()
    buf.language = lang
    hb.shape(font, buf, flags)
    result = [
        (g.codepoint, p.x_advance, p.x_offset, p.y_offset)
        for g, p in zip(buf.glyph_infos, buf.glyph_positions)
    ]
    assert result and all(k[0] for k in result), s
    return result


def check(p):
    res = ots.sanitize(str(p), capture_output=True)
    assert not res.returncode, (p, res.stderr)
    f = TTFont(p)
    n = f["name"]
    assert n.getBestFamilyName() == "Narm" and n.getDebugName(5) == "Version 0.100"
    assert (
        "NavTech" in n.getDebugName(9)
        and "Open Font License" in n.getDebugName(13)
        and not f["OS/2"].fsType
    )
    assert all(s in n.getDebugName(0) for s in ["Onest", "Manrope", "NavTech"])
    # Both scripts must retain identical geometry and advances in every export.
    from fontTools.pens.recordingPen import RecordingPen

    pairs = [f.getBestCmap()[ord(c)] for c in "aа"]
    for width in [75, 87.5, 100, 112.5, 125] if "fvar" in f else [100]:
        for weight in [300, 400, 570, 800] if "fvar" in f else [None]:
            gs = f.getGlyphSet(
                location={"wdth": width, "wght": weight} if weight else None
            )
            forms = []
            for key in pairs:
                pen = RecordingPen()
                gs[key].draw(pen)
                forms.append((gs[key].width, pen.value))
            assert forms[0] == forms[1], (p, weight)
            for ch in "ҚқҲҳҶҷ":
                pen = RecordingPen()
                gs[f.getBestCmap()[ord(ch)]].draw(pen)
                low = min(pt[1] for op, pts in pen.value for pt in pts)
                assert abs(low + 156) < .6, (p, ch, width, weight, low)
    chars = set(f.getBestCmap())
    assert set(map(ord, sample)) <= chars and sets[2] <= chars and sets[1] <= chars
    assert chars == cmap and sets[0] <= chars
    variable = True
    assert "fvar" in f
    if variable:
        assert "HVAR" in f
        assert [
            (a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in f["fvar"].axes
        ] == [("wdth", 75, 100, 125), ("wght", 300, 400, 800), ("opsz", 11, 16, 48)]
        assert len(f["fvar"].instances) == 6
        for d in (100,):
            assert {
                i.coordinates["wght"]
                for i in f["fvar"].instances
                if i.coordinates["wdth"] == d
            } == set(weights.values())
    else:
        assert (
            weights[n.getBestSubFamilyName()]
            == f["OS/2"].usWeightClass
            == weights[p.stem.removeprefix("NavKhat-")]
        )
    if "CFF " in f:
        assert (
            len(f["CFF "].cff[0].charset)
            == f["hhea"].numberOfHMetrics
            == f["maxp"].numGlyphs
        )
    sfnt = BytesIO()
    f.flavor = None
    f.save(sfnt)
    font = hb.Font(hb.Face(sfnt.getvalue()))
    for d in [75, 87.5, 100, 112.5, 125] if variable else [100]:
        for w in weights.values() if variable else [f["OS/2"].usWeightClass]:
            ref.set_variations({"wdth": d, "wght": w})
            if variable:
                font.set_variations({"wdth": d, "wght": w})
            for vowel in "АаЕеИиОоУуЫыЭэЮюЯя":
                stress = shape(font, vowel + "\u0301", "ru")
                assert len(stress) == 2 and stress[1][1] == 0 and stress[1][2] != 0, (
                    p,
                    w,
                    vowel,
                    stress,
                )
            for lang, s in [
                ("ru", "вы́бор о́бласть а́вгуст Москва́"),
                ("tg", "Ғғ Ӣӣ Ққ Ӯӯ Ҳҳ Ҷҷ Кӯҳи дӯстӣ"),
                ("ru", "Душанбе, съёмка и подъём"),
                ("en", "Narm Monday way"),
                ("tg", sample),
            ]:
                result = shape(font, s, lang)
                assert result == shape(font, normalize("NFD", s), lang), (p, lang, w)
                # The static instance rounds the interpolated y coordinate of a
                # zero-width combining mark to the nearest integer design unit.
                for actual, expected in zip(result, shape(ref, s, lang), strict=True):
                    assert actual[1:3] == expected[1:3], (p, w, s)
                    tolerance = 1 if not variable and actual[1] == 0 else 0
                    assert abs(actual[3] - expected[3]) <= tolerance, (p, w, s)
            assert len({k[1] for k in shape(font, "0123456789", "en", tnum=True)}) == 1
            assert shape(font, "AV", "en", kern=True) != shape(
                font, "AV", "en", kern=False
            )
    print("Pass", p.relative_to(root))


ref = hb.Font(hb.Face((root / "Narm.ttf").read_bytes()))
files = [root / "Narm.ttf", root / "Narm.woff2"]
for p in files:
    check(p)
print(len(files), "files passed")

f = reference
hbf = hb.Font(hb.Face((root / "Narm.ttf").read_bytes()))
def kern(a, b):
    return shape(hbf, a + b, "tg")[0][1] - shape(hbf, a + b, "tg", kern=False)[0][1]
pairs = dict(zip("ҒғҚқҲҳҶҷӮӯӢӣ", "ГгКкХхЧчУуИи")); bad = []
for w in (300, 400, 600, 800):
    hbf.set_variations({"wght": w})
    for t, b in pairs.items():
        for c in "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЭЮЯабвгдежзийклмнопрстуфхцчшщэюя.,":
            if kern(t, c) != kern(b, c): bad.append(t + c)
            if kern(c, t) != kern(c, b): bad.append(c + t)
print("Tajik pairs spaced unlike the Russian base:", sorted(set(bad)))
hbf.set_variations({"wght": 400})
for tag, text in (("zero", "0"), ("sups", "0123456789"), ("subs", "0123456789")):
    a = shape(hbf, text, "en"); b = shape(hbf, text, "en", **{tag: True})
    assert all(x[0] != y[0] for x, y in zip(a, b)), tag
print("zero, sups, subs work")
