"""Build upright, variable type studies. See README.md for sources."""

from copy import deepcopy
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import check_output
from sys import argv

from fontTools.ttLib import TTFont
from fontTools.otlLib.builder import buildLookup, buildPairPosGlyphs, buildValue
from fontTools.ttLib.tables._g_l_y_f import flagOverlapSimple
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.ttGlyphPen import TTGlyphPen

ROOT = Path(__file__).resolve().parent
SOURCES = {
    "Manrope": (
        "b31870aff700ab7a1d74fa0c6887d95beb9e0037",
        "3ae11c49db0455a3cc33e37d380f20fdb8c7f8b41dc07625c177e3d87a9d6ae6",
    ),
    "Onest": (
        "4c1db3aec83c67dd223dd82a68c039cab30917a9",
        "966c5c29b4755da84b6854d5c21dd4eaa2420225d0e9874de602de176d4a9f31",
    ),
}


def polygon(pen, points):
    pen.moveTo(points[0])
    for point in points[1:]:
        pen.lineTo(point)
    pen.closePath()


class Master:
    def __init__(self, font, weight):
        self.font = instantiateVariableFont(font, {"wght": weight})
        self.cmap = self.font.getBestCmap()
        self.glyf = self.font["glyf"]
        self.drawings = {}

    def original(self, char):
        key = self.cmap[ord(char)]
        return deepcopy(self.glyf[key]), self.font["hmtx"][key][0]

    def save(self, char, glyph, width):
        glyph.recalcBounds(self.glyf)
        self.drawings[char] = (glyph, round(width))

    def edit(self, char, changes, spacing=0):
        glyph, width = self.original(char)
        for i, (dx, dy) in changes.items():
            x, y = glyph.coordinates[i]
            glyph.coordinates[i] = round(x + dx), round(y + dy)
        self.save(char, glyph, width + spacing)


def monday(m):
    # The horizontal strokes rise gently. Preserve a generous lower
    # aperture in e, and match the separate outline for Cyrillic ё.
    for char, start in [("e", 0), ("ё", 8)]:
        g, _ = m.original(char)
        x = [coord[0] for coord in g.coordinates[start:]]

        def lift(i):
            return (x[i] - 600) * 0.114

        steps = {
            12: lift(12),
            13: lift(13),
            14: lift(14),
            15: 22,
            30: lift(30),
            31: lift(31),
            32: lift(32),
            33: lift(33),
            26: -12,
            27: -26,
            28: -8,
        }
        m.edit(char, {i + start: (0, dy) for i, dy in steps.items()})
    for char in "Гг":
        m.edit(char, {3: (-52, 0)})
    m.edit("t", {8: (0, -62), 9: (0, 16), 17: (28, 0), 20: (-40, 0)})
    m.edit("т", {2: (34, 0), 5: (-34, 0)})
    for char, indices in [("i", [0]), ("j", [12]), ("ё", [0, 4]), (".", [0])]:
        g, w = m.drawings.get(char, m.original(char))
        for start in indices:
            # A small diagonal cut across each dot.
            for i, dx, dy in [(0, -12, 5), (1, -12, -20), (2, 12, 20), (3, 12, 5)]:
                x, y = g.coordinates[start + i]
                g.coordinates[start + i] = x + dx, y + dy
        m.save(char, g, w)

    # The Latin lowercase l ends in a shallow, angled foot.
    g, w = m.original("l")
    left, right = g.xMin, g.xMax
    stem = right - left
    pen = TTGlyphPen(None)
    pen.moveTo((left, g.yMax))
    pen.lineTo((right, g.yMax))
    pen.lineTo((right, stem * 1.55))
    pen.qCurveTo((right, stem * 0.84), (right + 155, stem * 0.96))
    pen.lineTo((right + 128, 0))
    pen.qCurveTo((left, -20), (left, stem * 1.45))
    pen.closePath()
    m.save("l", pen.glyph(), w + 93)

    # Build twelve Tajik glyphs. The source has no precomposed forms for
    # these letters. Use a compact squared descender with a bevel cut
    # into the outer corner. No extra dangling component at the join.
    for char, base in zip("ҚқҲҳҶҷ", "KкXxЧч"):
        g, w = m.original(base)
        coords = list(g.coordinates)
        outer = {"K": 7, "к": 7, "X": 8, "x": 8, "Ч": 24, "ч": 26}[base]
        x = coords[outer][0]
        right = x + (134 if base in "Чч" else 78)
        bottom = -302
        top = round(stem * 0.87)
        # Find the point on the right diagonal at the top of the foot.
        px, py = coords[outer - 1]
        joint = round(x + (px - x) * top / py)
        cut = round(0.39 * stem)
        tail = [
            (joint, top),
            (right, top),
            (right, bottom + cut),
            (right - cut, bottom),
            (right - stem, bottom),
            (right - stem, 0),
        ]
        pen = TTGlyphPen(None)
        if base in "Чч":
            # The inner stem is the first point of the original contour.
            pen.moveTo(coords[0])
            for i in range(1, outer):
                if g.flags[i] & 1:
                    pen.lineTo(coords[i])
                else:
                    j = i + 1
                    while not g.flags[j] & 1:
                        j += 1
                    if g.flags[i - 1] & 1:
                        pen.qCurveTo(*coords[i : j + 1])
            for point in tail:
                pen.lineTo(point)
            pen.closePath()
        else:
            polygon(pen, coords[:outer] + tail + coords[outer + 1 :])
        m.save(char, pen.glyph(), right + 90)

    for char, base in zip("Ғғ", "Гг"):
        g, w = m.original(base)
        l = 222
        r = l + stem
        top = g.yMax
        h = top - g.coordinates[3][1]
        mid = top * 0.51
        end = r + (0.38 if char == "Ғ" else 0.36) * (w - r)
        b, t = mid - 0.45 * h, mid + 0.45 * h
        pen = TTGlyphPen(None)
        polygon(
            pen,
            [
                (l, 0),
                (l, b),
                (48, b),
                (48, t),
                (l, t),
                (l, top),
                (w + 64, top),
                (w + 12, top - h),
                (r, top - h),
                (r, t),
                (end, t),
                (end - 45, b),
                (r, b),
                (r, 0),
            ],
        )
        m.save(char, pen.glyph(), w + 100)

    for char, base in zip("ӢӣӮӯ", "ИиУy"):
        g, w = m.original(base)
        pen = TTGlyphPen(None)
        g.draw(pen, m.glyf)
        cx = w / 2
        y = g.yMax + 172
        h = 0.78 * stem + 18
        half = 0.285 * w
        polygon(
            pen,
            [
                (cx - half, y),
                (cx - half + 43, y + h),
                (cx + half, y + h),
                (cx + half - 43, y),
            ],
        )
        m.save(char, pen.glyph(), w)

    # Leave room at the baseline after diagonals and between repeated t's.
    for char in "Kк":
        m.edit(char, {}, 66 if char == "к" else 36)


def anor(m):
    # A standalone barred I keeps reference numbers readable.
    g, w = m.original("I")
    w += 130
    l, r = g.xMin + 65, g.xMax + 65
    h = g.yMax
    t = 0.83 * (r - l)
    pen = TTGlyphPen(None)
    polygon(
        pen,
        [
            (43, 0),
            (43, t),
            (l, t),
            (l, h - t),
            (43, h - t),
            (43, h),
            (w - 43, h),
            (w - 43, h - t),
            (r, h - t),
            (r, t),
            (w - 43, t),
            (w - 43, 0),
        ],
    )
    m.save("I", pen.glyph(), w)

    # A circular single-storey a with a short ear, in both alphabets.
    for char in "aа":
        g, w = m.original("d")
        p = g.coordinates
        p[13] = p[13][0] + 6, 527
        p[14] = p[14][0], 527
        p[12] = p[12][0], p[12][1] - 7
        m.save(char, g, w + 2)

    # Rounded underside on the descenders, with a vertical fall to
    # distinguish them from the dot of a comma or the next letter.
    for char, idx in zip("ҚқҲҳҶҷ", [10, 10, 10, 10, 24, 23]):
        g, w = m.original(char)
        p = g.coordinates
        x, _ = p[idx]
        left = p[idx + 1][0]
        assert p[idx - 1][0] == x and left < x
        radius = round((x - left) * 0.78)
        bottom = -156
        p[idx] = x, bottom + radius
        p[idx + 1] = left, bottom
        from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

        g.coordinates = GlyphCoordinates(
            list(p[: idx + 1])
            + [(x, bottom), (x - radius, bottom)]
            + list(p[idx + 1 :])
        )
        g.flags[idx + 1 : idx + 1] = bytearray([0, 1])
        g.endPtsOfContours[0] += 2
        m.save(char, g, w + 27)

    # Capsule-shaped macrons, drawn independently of the Latin accents.
    for char, base in zip("ӢӣӮӯ", "ИиУу"):
        g, w = m.original(base)
        pen = TTGlyphPen(None)
        # Flatten the y composite at the master so all points interpolate.
        if g.isComposite():
            from fontTools.pens.recordingPen import DecomposingRecordingPen

            glyphs = m.font.getGlyphSet()
            record = DecomposingRecordingPen(glyphs)
            glyphs[m.cmap[ord(base)]].draw(record)
            record.replay(pen)
        else:
            g.draw(pen, m.glyf)
        radius = (m.original("I")[0].xMax - m.original("I")[0].xMin) * 0.34 + 7
        cy = g.yMax + 94 + radius
        a, b = w * 0.20 + radius, w * 0.8 - radius
        pen.moveTo((a, cy - radius))
        pen.qCurveTo(
            (a - 1.04 * radius, cy - radius),
            (a - 1.04 * radius, cy + radius),
            (a, cy + radius),
        )
        pen.lineTo((b, cy + radius))
        pen.qCurveTo(
            (b + 1.04 * radius, cy + radius),
            (b + 1.04 * radius, cy - radius),
            (b, cy - radius),
        )
        pen.closePath()
        m.save(char, pen.glyph(), w)

    for char in "Ғғ":
        g, w = m.original(char)
        g.coordinates.translate((51, 0))
        m.save(char, g, w + 51)
    # More open e and a slightly flared exit on the r.
    for char in "eе":
        m.edit(char, {25: (-3, -3), 26: (-6, -21), 27: (-6, -10)})
    m.edit("r", {10: (-5, 0), 11: (4, -9)})


def build(source, family, design):
    revision, digest = SOURCES[source]
    url = f"https://raw.githubusercontent.com/google/fonts/{revision}/ofl/{source.lower()}/{source}%5Bwght%5D.ttf"
    data = (
        (Path(argv[1]) / (source + ".ttf")).read_bytes()
        if len(argv) > 1
        else check_output(["curl", "-fsSL", url])
    )
    if sha256(data).hexdigest() != digest:
        raise ValueError("Source revision mismatch")
    font = TTFont(BytesIO(data), recalcTimestamp=False)
    instantiateVariableFont(
        font, {"wght": (300, 400, 800)}, inplace=True, updateFontNames=True
    )
    masters = [Master(font, w) for w in (400, 300, 800)]
    for master in masters:
        design(master)
    # Source advances are also encoded in gvar phantom points. Keep one
    # source of metrics so added characters work at intermediate weights.
    del font["HVAR"]
    for char, (glyph, width) in masters[0].drawings.items():
        key = masters[0].cmap.get(ord(char), f"uni{ord(char):04X}")
        if char == "I":
            key = "I.barred"
        variations = []
        for master, axis in zip(masters[1:], [(-1, -1, 0), (0, 1, 1)]):
            other, advance = master.drawings[char]
            assert (
                glyph.flags == other.flags
                and glyph.endPtsOfContours == other.endPtsOfContours
            ), char
            delta = [
                (round(x), round(y)) for x, y in other.coordinates - glyph.coordinates
            ]
            delta += [(0, 0), (advance - width, 0), (0, 0), (0, 0)]
            variations.append(TupleVariation({"wght": axis}, delta))
        glyph.flags[0] |= flagOverlapSimple
        font["glyf"][key] = glyph
        font["gvar"].variations[key] = variations
        font["hmtx"][key] = width, glyph.xMin
        for table in font["cmap"].tables:
            if table.isUnicode():
                table.cmap[ord(char)] = key
    font.setGlyphOrder(font["glyf"].glyphOrder)
    font["maxp"].numGlyphs = len(font.getGlyphOrder())
    # Additional pair spacing at repeated diagonals and around Cyrillic
    # consonants. Keep the existing pair positioning and language systems.
    if source == "Manrope":
        groups = [
            ("КЖ", "лд", 98),
            ("УӮ", "УӮХЪ", 60),
            ("k", "XxAzty", 62),
            ("YV", "XVY", 48),
        ]
    else:
        groups = [
            ("УӮТЖК", "ЖТУӮЪ", 22),
            ("уӯк", "ъуӯт", 23),
            ("кХхЖж", "А", 17),
            ("А", "ХхЖжҲҳ", 16),
            ("kKXx", "AXxvw", 22),
            ("vw", "vw", 21),
            ("AVWY", "XVWYT", 15),
        ]
    if family == "Davr":
        groups.extend([
            ("ғгж", "ъ", 18),
            ("х", "жхҳ", 13),
            ("щ", "Ажхҳ", 12),
        ])
    cmap = font.getBestCmap()
    pairs = {
        (cmap[ord(a)], cmap[ord(b)]): (buildValue({"XAdvance": dx}), None)
        for first, second, dx in groups
        for a in first
        for b in second
    }
    gpos = font["GPOS"].table
    index = len(gpos.LookupList.Lookup)
    gpos.LookupList.Lookup.append(
        buildLookup(buildPairPosGlyphs(pairs, font.getReverseGlyphMap()))
    )
    gpos.LookupList.LookupCount += 1
    for record in gpos.FeatureList.FeatureRecord:
        if record.FeatureTag == "kern":
            record.Feature.LookupListIndex.append(index)
            record.Feature.LookupCount += 1
    if family == "Davr":
        font["OS/2"].sxHeight = 506
    stem = family.replace(" ", "")
    names = font["name"]
    for r in names.names:
        if r.nameID >= 256 and source in r.toUnicode():
            r.string = r.toUnicode().replace(source, stem).encode(r.getEncoding())
    for i in [7, 11, 12, 16, 17]:
        names.removeNames(nameID=i)
    for i, s in {
        1: family,
        2: "Regular",
        3: "0.100;EKHZ;" + stem + "-Regular",
        4: family + " Regular",
        5: "Version 0.100",
        6: stem + "-Regular",
        8: "eKhizmat",
        9: "eKhizmat, based on " + source + " by " + names.getDebugName(9),
        10: "An upright type study for eKhizmat.",
        25: stem,
    }.items():
        names.removeNames(nameID=i)
        names.setName(s, i, 3, 1, 0x409)
    font["head"].fontRevision = 0.1
    font["OS/2"].achVendID = "EKHZ"
    for fmt in ["ttf", "woff2"]:
        font.flavor = None if fmt == "ttf" else fmt
        font.save(ROOT / stem / (stem + "." + fmt))


if __name__ == "__main__":
    build("Manrope", "Monday 38", monday)
    build("Onest", "Anor", anor)
