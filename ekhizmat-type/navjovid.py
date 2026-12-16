"""Build NavJovid with the custom a and а, Monday 38's y and Дд, Anor's у and custom M forms."""

from copy import deepcopy
from pathlib import Path

from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "NavJovid"

# The lowercase Cyrillic form has a wider stance and a raised central foot.
# Each row sets ink width, stem, shoulder, inner vertex, foot width and lift.
CAP_M = {
    300: (682, 69, 85, 92, 60, 0),
    400: (698, 83, 102, 110, 74, 0),
    800: (786, 153, 190, 218, 134, 0),
}
SMALL_M = {
    300: (580, 71, 88, 96, 56, 14),
    400: (590, 86, 108, 115, 68, 16),
    800: (656, 144, 173, 198, 122, 14),
}


def draw_m(advance, height, design):
    width, stem, shoulder, valley, foot, lift = design
    left = round((advance - width) / 2)
    right = left + width
    mid = left + width // 2
    # Keep the two edges of each diagonal parallel, even at the heavy master.
    inset = (width // 2 - stem - foot // 2) * (height - valley)
    join = lift + round(inset / (width // 2 - shoulder))
    assert lift < valley < join < height
    pen = TTGlyphPen(None)
    pen.moveTo((left, 0))
    for point in [
        (left, height),
        (left + shoulder, height),
        (mid, valley),
        (right - shoulder, height),
        (right, height),
        (right, 0),
        (right - stem, 0),
        (right - stem, join),
        (mid + foot // 2, lift),
        (mid - foot // 2, lift),
        (left + stem, join),
        (left + stem, 0),
    ]:
        pen.lineTo(point)
    pen.closePath()
    glyph = pen.glyph()
    glyph.recalcBounds(None)
    return glyph


def install_m_forms(font):
    letters = "MМм"
    keys = {ch: font.getBestCmap()[ord(ch)] for ch in letters}
    drawings = {ch: {} for ch in letters}
    for weight in CAP_M:
        instance = instantiateVariableFont(font, {"wght": weight})
        for ch, key in keys.items():
            advance = instance["hmtx"][key][0]
            height = instance["glyf"][key].yMax
            design = SMALL_M if ch == "м" else CAP_M
            drawings[ch][weight] = draw_m(advance, height, design[weight])

    glyf = font["glyf"]
    variations = font["gvar"].variations
    for ch, key in keys.items():
        default = drawings[ch][400]
        for variation in variations[key]:
            # Retain the four phantom points that encode spacing at each weight.
            weight = {-1: 300, 1: 800}[variation.axes["wght"][1]]
            deltas = drawings[ch][weight].coordinates - default.coordinates
            variation.coordinates = list(deltas) + variation.coordinates[-4:]
        glyf[key] = default
        font["hmtx"][key] = font["hmtx"][key][0], default.xMin


def a_master(target, weight):
    """Read the same quadratic drawing as the release, preserving Studio IDs."""
    from types import SimpleNamespace

    from fontTools.pens.pointPen import PointToSegmentPen
    from fontTools.pens.reverseContourPen import ReverseContourPen
    from fontTools.ufoLib.glifLib import readGlyphFromString

    style = {300: "Light", 400: "Regular", 800: "ExtraBold"}[weight]
    path = ROOT / f"release/sources/NavJovid-{style}.ufo/glyphs/a.glif"
    glyph = SimpleNamespace()
    pen = TTGlyphPen(None)
    readGlyphFromString(path.read_bytes(), glyph, PointToSegmentPen(ReverseContourPen(pen)))
    outline = pen.glyph()
    outline.recalcBounds(target["glyf"])
    return outline, int(glyph.width)


def crossing(a, b, c, d):
    """Join the two intersecting straight strokes at one editable corner."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    ex, ey = d[0] - c[0], d[1] - c[1]
    t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / (dx * ey - dy * ex)
    assert 0 < t < 1
    return a[0] + t * dx, a[1] + t * dy


def y_master(target, source, weight):
    # Monday's y is two overlapping diagonals. Fit their span to NavJovid's v
    # and keep the long flat-cut tail. Cyrillic у remains independent in Anor.
    donor = source["glyf"]["y"]
    donor.recalcBounds(source["glyf"])
    v = target["glyf"]["v"]
    v.recalcBounds(target["glyf"])
    width = v.xMax - v.xMin
    gap = 18
    sx = width / (donor.xMax - donor.xMin)
    sy = v.yMax / donor.yMax
    assert len(donor.coordinates) == 10 and all(flag & 1 for flag in donor.flags)
    # At ExtraBold, bring the inner edges in to balance the heavier v.
    offsets = {0: -14, 1: -14, 4: 16, 5: 16, 6: -16, 7: -16} if weight == 800 else {}
    p = [
        (gap + (x - donor.xMin) * sx + offsets.get(i, 0), y * sy)
        for i, (x, y) in enumerate(donor.coordinates)
    ]
    pen = TTGlyphPen(None)
    pen.moveTo(p[0])
    pen.lineTo(crossing(*p[:4]))
    pen.lineTo(p[3])
    pen.lineTo(p[4])
    pen.lineTo(crossing(*p[4:8]))
    for point in p[7:]:
        pen.lineTo(point)
    pen.closePath()
    glyph = pen.glyph()
    glyph.recalcBounds(None)
    return glyph, width + 2 * gap


def de_master(target, source, ch):
    """Keep Monday 38's shoulders and short feet within NavJovid's spacing."""
    original = target["glyf"][target.getBestCmap()[ord(ch)]]
    glyph = source["glyf"][source.getBestCmap()[ord(ch)]]
    original.recalcBounds(target["glyf"])
    glyph.recalcBounds(source["glyf"])
    sx = (original.xMax - original.xMin) / (glyph.xMax - glyph.xMin)
    sy = original.yMax / glyph.yMax
    # Both cases share a common foot depth in Monday 38.
    below = target["head"].unitsPerEm / source["head"].unitsPerEm
    glyph.coordinates = GlyphCoordinates(
        (
            original.xMin + round((x - glyph.xMin) * sx),
            round(y * (sy if y >= 0 else below)),
        )
        for x, y in glyph.coordinates
    )
    glyph.recalcBounds(target["glyf"])
    return glyph, target["hmtx"][target.getBestCmap()[ord(ch)]][0]


def install_monday_forms(base, donor):
    de_keys = {ch: base.getBestCmap()[ord(ch)] for ch in "Дд"}
    drawings = {key: {} for key in ("a", "y", *de_keys.values())}
    for weight, source_weight in ((400, 465), (300, 370), (800, 800)):
        target = instantiateVariableFont(base, {"wght": weight})
        source = instantiateVariableFont(donor, {"wght": source_weight})
        drawings["a"][weight] = a_master(target, weight)
        drawings["y"][weight] = y_master(target, source, weight)
        for ch, key in de_keys.items():
            drawings[key][weight] = de_master(target, source, ch)
    for key, masters in drawings.items():
        regular, width = masters[400]
        variants = []
        for weight, region in [(300, (-1, -1, 0)), (800, (0, 1, 1))]:
            g, advance = masters[weight]
            assert (
                g.flags == regular.flags
                and g.endPtsOfContours == regular.endPtsOfContours
            )
            delta = list(g.coordinates - regular.coordinates)
            delta.extend([(0, 0), (advance - width, 0), (0, 0), (0, 0)])
            variants.append(TupleVariation({"wght": region}, delta))
        base["glyf"][key] = regular
        base["gvar"].variations[key] = variants
        base["hmtx"][key] = width, regular.xMin


def square_tajik_descenders(font):
    """Make the outer control point a corner, dropping both tangent points."""
    for ch in "ҚқҲҳҶҷ":
        key = font.getBestCmap()[ord(ch)]
        glyph = font["glyf"][key]
        variants = font["gvar"].variations[key]
        start, corner, end, inner = [
            i for i, (x, y) in enumerate(glyph.coordinates) if y < 0
        ]
        assert glyph.numberOfContours == 1 and glyph.flags[corner] == 0
        assert glyph.coordinates[start][0] == glyph.coordinates[corner][0]
        assert glyph.coordinates[corner][1] == glyph.coordinates[inner][1]
        glyph.flags[corner] = 1
        for i in (end, start):
            del glyph.coordinates[i]
            del glyph.flags[i]
            glyph.endPtsOfContours[0] -= 1
            for variant in variants:
                del variant.coordinates[i]


def square_tajik_macrons(font):
    """Use the existing outer control points as the four corners of each bar."""
    for ch in "ӢӣӮӯ":
        key = font.getBestCmap()[ord(ch)]
        g = font["glyf"][key]
        # Decode the lazy gvar data while it still has its original point count.
        variants = font["gvar"].variations[key]
        start = g.endPtsOfContours[-2] + 1
        assert list(g.flags[start:]) == [1, 0, 0, 1, 1, 0, 0, 1]
        corners = [start + i for i in (1, 2, 5, 6)]
        g.coordinates = GlyphCoordinates(
            list(g.coordinates[:start]) + [g.coordinates[i] for i in corners]
        )
        g.flags[start:] = bytearray([1] * 4)
        g.endPtsOfContours[-1] = start + 3
        for variation in variants:
            # Preserve the base letter and four spacing points unchanged.
            deltas = variation.coordinates
            assert all(deltas[i] is not None for i in corners)
            variation.coordinates = deltas[:start] + [deltas[i] for i in corners] + deltas[-4:]


def build():
    OUT.mkdir(exist_ok=True)
    base = TTFont(ROOT / "Anor/Anor.ttf", recalcTimestamp=False)
    donor = TTFont(ROOT / "Monday38/Monday38.ttf", recalcTimestamp=False)
    # Keep the original components for the separately encoded accented forms.
    glyf, variations = base["glyf"], base["gvar"].variations
    cyrillic_a = base.getBestCmap()[0x0430]
    preserved = ("a", "M", "y", cyrillic_a)
    for key in preserved:
        old = key + ".original"
        assert old not in glyf
        glyf[old] = deepcopy(glyf[key])
        variations[old] = deepcopy(variations[key])
        base["hmtx"][old] = base["hmtx"][key]
    base.setGlyphOrder(glyf.glyphOrder)
    base["maxp"].numGlyphs = len(base.getGlyphOrder())
    for key in base.getGlyphOrder():
        for component in getattr(glyf[key], "components", []):
            if component.glyphName in preserved:
                component.glyphName += ".original"
    install_monday_forms(base, donor)
    # Match U+0430 to the finished Latin a at every weight. Keep both glyph
    # IDs so existing projects and script-specific kerning still work.
    glyf[cyrillic_a] = deepcopy(glyf["a"])
    variations[cyrillic_a] = deepcopy(variations["a"])
    base["hmtx"][cyrillic_a] = base["hmtx"]["a"]
    install_m_forms(base)
    square_tajik_macrons(base)
    square_tajik_descenders(base)
    names = base["name"]
    for record in names.names:
        if record.nameID > 255:
            text = record.toUnicode().replace("Anor-", "NavJovid-")
            record.string = text.encode(record.getEncoding())
    for idx, text in {
        0: names.getDebugName(0) + "\n" + donor["name"].getDebugName(0),
        1: "NavJovid",
        3: "0.108;EKHZ;NavJovid-Regular",
        4: "NavJovid Regular",
        5: "Version 0.108",
        6: "NavJovid-Regular",
        25: "NavJovid",
        8: "NavTech",
        9: "NavTech, " + names.getDebugName(9) + " and Manrope by Mikhail Sharanda",
        10: "An eKhizmat type study with a straight Latin y, a curved Cyrillic у and deep diagonal M forms.",
    }.items():
        names.removeNames(nameID=idx)
        names.setName(text, idx, 3, 1, 0x409)
    base["head"].fontRevision = 0.108
    for ext in ["ttf", "woff2"]:
        base.flavor = None if ext == "ttf" else ext
        base.save(OUT / f"NavJovid.{ext}")
    anor = (ROOT / "Anor/OFL.txt").read_text()
    monday = (ROOT / "Monday38/OFL.txt").read_text()
    notices = list(
        dict.fromkeys(
            [
                anor.splitlines()[0],
                monday.splitlines()[0],
                *names.getDebugName(0).splitlines(),
            ]
        )
    )
    (OUT / "OFL.txt").write_text(
        "\n".join(notices) + "\n\n" + anor[anor.index("This Font Software") :]
    )


if __name__ == "__main__":
    # The old drawing recipe above is retained as design history only.
    # Refresh the editor from the production fonts, never the early sketch.
    from shutil import copyfile

    release = ROOT / "release"
    OUT.mkdir(exist_ok=True)
    for directory, ext in (("variable", "ttf"), ("web", "woff2")):
        copyfile(release / "fonts" / directory / f"NavJovid[wdth,wght].{ext}", OUT / f"NavJovid.{ext}")
    copyfile(release / "OFL.txt", OUT / "OFL.txt")
