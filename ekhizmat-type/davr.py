"""Davr, an upright display grotesk for Latin and Cyrillic."""

from copy import deepcopy

from fontTools.pens.ttGlyphPen import TTGlyphPen

from build import ROOT, build, polygon
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

X = 506
CAP = 707


def oval(pen, x, y, rx, ry, inner=False):
    """A continuous eight-control quadratic with cardinal extrema."""
    a, b = rx * 0.425, ry * 0.425
    if inner:
        rx, a = -rx, -a
    pen.moveTo((x, y - ry))
    pen.qCurveTo((x - a, y - ry), (x - rx, y - b), (x - rx, y))
    pen.qCurveTo((x - rx, y + b), (x - a, y + ry), (x, y + ry))
    pen.qCurveTo((x + a, y + ry), (x + rx, y + b), (x + rx, y))
    pen.qCurveTo((x + rx, y - b), (x + a, y - ry), (x, y - ry))
    pen.closePath()


def open_round(p, cx, cy, rx, ry, s, t):
    """Open a circular bowl, finishing both terminals on horizontal cuts."""

    def arc(x, y, h, inside):
        # Two controls per shoulder keep the outside tangent circular.
        cut = ry * 0.276 / y
        angle = 0.335 - 0.247 * (cut - 0.276)
        edge = (1 - cut * cut) ** 0.5
        path = [
            (cx + x * edge, cy - h),
            (cx + x * (edge - cut * angle), cy - h - y * angle * edge),
            (cx + x * angle, cy - y),
            (cx, cy - y),
            (cx - x * 0.426, cy - y),
            (cx - x, cy - y * 0.424),
            (cx - x, cy),
            (cx - x, cy + y * 0.424),
            (cx - x * 0.426, cy + y),
            (cx, cy + y),
            (cx + x * angle, cy + y),
            (cx + x * (edge - cut * angle), cy + h + y * angle * edge),
            (cx + x * edge, cy + h),
        ]
        if inside:
            path.reverse()
            p.lineTo(path[0])
        else:
            p.moveTo(path[0])
        p.qCurveTo(*path[1:4])
        p.qCurveTo(*path[4:7])
        p.qCurveTo(*path[7:10])
        p.qCurveTo(*path[10:13])

    arc(rx, ry, ry * 0.276, False)
    arc(rx - s, ry - t, ry * 0.276, True)
    p.closePath()


def davr(m):
    stem = m.original("l")[0]
    s = stem.xMax - stem.xMin
    t = round(0.84 * s)
    side = round(63 - 0.218 * s)
    upright = round(81 - 0.226 * s)
    cap_s = s + 4
    r = round(240 + 0.125 * s)
    h = X / 2
    # Start with a common lower x-height and compact sidebearings. Flatten
    # components before editing so the two scripts remain independent.
    for c in "abcdefghijklmnopqrstuvwxyzабвгғдеёжзиӣйкқлмнопрстуӯфхҳцчҷшщъыьэюя":
        g, w = m.original(c)
        if g.isComposite():
            g.coordinates, g.endPtsOfContours, g.flags = g.getCoordinates(m.glyf)
            del g.components
            g.flags = bytearray(flag & 1 for flag in g.flags)
            g.program = TTGlyphPen(None).glyph().program
            g.numberOfContours = len(g.endPtsOfContours)
        for i, (x, y) in enumerate(g.coordinates):
            y = (
                y * X / 527
                if 0 < y <= 527
                else y - 21 * max(0, (CAP - y) / (CAP - 527))
                if y > 527
                else y
            )
            g.coordinates[i] = round(x - 5), round(y)
        m.save(c, g, w - 10)

    def save(chars, pen, w):
        g = pen.glyph()
        for c in chars:
            m.save(c, deepcopy(g), w)

    def bar(p, x, y, w, height):
        polygon(p, [(x, y), (x, y + height), (x + w, y + height), (x + w, y)])

    def macron(p, w, top):
        length = round(w * 0.58)
        bar(p, round((w - length) / 2), top + 83, length, round(t * 0.92))

    # The near-circular bowls are shared across scripts and sizes.
    for upper in [False, True]:
        rx = round(332 + s * 0.184) if upper else r
        ry = CAP / 2 + 10 if upper else h + 11
        cy = CAP / 2 if upper else h
        width = cap_s + 2 if upper else s
        thick = t + 7 if upper else t
        cx = side + rx
        p = TTGlyphPen(None)
        oval(p, cx, cy, rx, ry)
        oval(p, cx, cy, rx - width, ry - thick, True)
        save("OО" if upper else "oо", p, 2 * cx)
        p = TTGlyphPen(None)
        open_round(p, cx, cy, rx, ry, width, thick)
        save("CС" if upper else "cс", p, 2 * cx - 10)

    # Low horizontal crossbar, round spine and a straight exit on e.
    for c in "eеё":
        p = TTGlyphPen(None)
        x = side + r - 5
        a = side + s
        b = 2 * x - side
        low = 267 - round(0.44 * t)
        high = low + round(0.86 * t)
        roof = X + 11
        thick = round(0.94 * t)
        p.moveTo((b, low))
        p.lineTo((a, low))
        p.qCurveTo((a + 6, thick - 11), (x + 3, thick - 11))
        p.qCurveTo((b - s - 19, thick - 11), (b - s + 1, 142))
        p.lineTo((b - 6, 142))
        p.qCurveTo((b - 46, -11), (x + 1, -11))
        p.qCurveTo((x - r * 0.42, -11), (side, h - r * 0.43), (side, h))
        p.qCurveTo((side, h + r * 0.44), (x - r * 0.42, roof), (x, roof))
        p.qCurveTo((x + r * 0.43, roof), (b, h + r * 0.45), (b, h))
        p.closePath()
        p.moveTo((a + 2, high))
        p.lineTo((b - s + 2, high))
        p.qCurveTo((b - s - 5, roof - thick), (x, roof - thick))
        p.qCurveTo((a + 15, roof - thick), (a + 2, high))
        p.closePath()
        if c == "ё":
            for shift in [-109, 109]:
                bar(p, x + shift - (s + 4) / 2, 590, s + 4, s + 4)
        save(c, p, 2 * x)

    # The a has a two-storey silhouette and a diagonal feed into the bowl.
    p = TTGlyphPen(None)
    l = side + 3
    w = round(393 + 0.48 * s)
    b = l + w
    a = b - s
    x = l + w * 0.5
    roof = X + 11
    level = round(261 + 0.19 * t)
    p.moveTo((b, 0))
    p.lineTo((a + 4, 0))
    p.lineTo((a + 4, 65))
    p.qCurveTo((a - 42, -11), (x - 45, -11))
    p.qCurveTo((l + 62, -11), (l, 77), (l, 145))
    p.qCurveTo((l, level - 46), (x - 24, level))
    p.lineTo((a, level + 20))
    p.lineTo((a, 340))
    p.qCurveTo((a, roof - 0.91 * t), (x + 3, roof - 0.91 * t))
    p.qCurveTo((l + s + 30, roof - 0.91 * t), (l + s + 15, 349))
    p.lineTo((l + 21, 349))
    p.qCurveTo((l + 33, roof), (x + 3, roof))
    p.qCurveTo((b, roof), (b, 332))
    p.closePath()
    p.moveTo((a, level + 20 - 0.82 * t))
    p.lineTo((x - 7, level - 0.83 * t))
    p.qCurveTo((l + s, level - 0.97 * t), (l + s, 149))
    p.qCurveTo((l + s, 0.85 * t - 11), (x - 17, 0.85 * t - 11))
    p.qCurveTo((a, 0.85 * t - 11), (a, 191))
    p.closePath()
    save("aа", p, b + upright)

    # A firm, upright shoulder. The u is the rotated n, with a right stem.
    w = round(428 + 0.34 * s)
    for c in "nhu":
        p = TTGlyphPen(None)
        l = upright
        b = l + w
        x = l + 0.595 * w
        j = l + s
        p.moveTo((l, 0))
        p.lineTo((l, CAP if c == "h" else X))
        p.lineTo((j, CAP if c == "h" else X))
        p.lineTo((j, 430))
        p.qCurveTo((j + 44, X + 11), (x, X + 11))
        p.qCurveTo((b, X + 11), (b, 303))
        p.lineTo((b, 0))
        p.lineTo((b - s, 0))
        p.lineTo((b - s, 284))
        p.qCurveTo((b - s, X + 11 - t), (x - 26, X + 11 - t))
        p.qCurveTo((j, X + 11 - t), (j, 255))
        p.lineTo((j, 0))
        p.closePath()
        g = p.glyph()
        if c == "u":
            for i, (px, py) in enumerate(g.coordinates):
                g.coordinates[i] = (b + l - px, X - py)
        m.save(c, g, b + l)

    p = TTGlyphPen(None)
    l = upright
    j = l + s
    b = l + round(268 + 0.28 * s)
    p.moveTo((l, 0))
    p.lineTo((l, X))
    p.lineTo((j, X))
    p.lineTo((j, 409))
    p.qCurveTo((j + 45, X + 15), (b, X + 6))
    p.lineTo((b, X - s))
    p.qCurveTo((j, X - s + 15), (j, 221))
    p.lineTo((j, 0))
    p.closePath()
    save("r", p, b + 16)

    # Single-storey g and matching b, d, p and q. Rotate both axes when
    # reflecting a bowl to preserve the winding of the counter.
    for c in "dbpqgр":
        p = TTGlyphPen(None)
        lower = c in "gqpр"
        top = X if lower else CAP
        bottom = -205 if c in "qpр" else 0
        b = side + 2 * r + 8
        j = b - s
        x = side + r - 28
        y = 19 if c == "g" else -11
        roof = X + 11
        mid = (y + roof) / 2
        p.moveTo((b, top))
        if c == "g":
            p.lineTo((b, 13))
            p.qCurveTo((b, -93), (b - 132, -219), (x + 35, -219))
            p.qCurveTo((side + 68, -219), (side + 23, -54))
            p.lineTo((side + 20 + s, -54))
            p.qCurveTo((side + s + 40, -219 + t), (x + 34, -219 + t))
            p.qCurveTo((j - 58, -219 + t), (j, -58), (j, 2))
        else:
            p.lineTo((b, bottom))
            p.lineTo((j, bottom))
        p.lineTo((j, y + 84))
        p.qCurveTo((j - 50, y), (x, y))
        p.qCurveTo((x - 97, y), (side, mid - 112), (side, mid))
        p.qCurveTo((side, mid + 112), (x - 97, roof), (x, roof))
        p.qCurveTo((j - 50, roof), (j, roof - 84))
        p.lineTo((j, top))
        p.closePath()
        oval(p, side + r + 5, mid, r + 5 - s, (roof - y) / 2 - t, True)
        g = p.glyph()
        advance = b + upright
        if c in "bpр":
            for i, (px, py) in enumerate(g.coordinates):
                g.coordinates[i] = (advance - px, py)
            from fontTools.pens.reverseContourPen import ReverseContourPen

            reverse = TTGlyphPen(None)
            g.draw(ReverseContourPen(reverse), m.glyf)
            g = reverse.glyph()
        m.save(c, g, advance)

    # A continuous diagonal rather than a curved hook on y and у.
    width = round(488 + 0.41 * s)
    slope = 0.385
    for c in "vyуӯ":
        p = TTGlyphPen(None)
        mid = width / 2
        heavy = round(s * 1.075)
        if c == "v":
            polygon(
                p,
                [
                    (12, X),
                    (12 + heavy, X),
                    (mid, 1.01 * s),
                    (width - 12 - heavy, X),
                    (width - 12, X),
                    (mid + 0.61 * s, 0),
                    (mid - 0.61 * s, 0),
                ],
            )
        else:
            b = width - 12
            j = b - slope * (X + 205)
            polygon(
                p,
                [
                    (10, X),
                    (10 + heavy + 4, X),
                    (b - heavy - slope * (X - s), s),
                    (b - heavy, X),
                    (b, X),
                    (j, -205),
                    (j - heavy, -205),
                    (b - heavy - slope * X, 0),
                ],
            )
        if c == "ӯ":
            macron(p, width, X)
        save(c, p, width)

    # Square dots and long crossbars. Align the top of i with the caps.
    for c in "ij":
        p = TTGlyphPen(None)
        l = upright
        if c == "i":
            bar(p, l, 0, s, X)
        else:
            p.moveTo((l + s, X))
            p.lineTo((l + s, -44))
            p.qCurveTo((l + s, -205), (l - 25, -205))
            p.lineTo((-27, -205))
            p.lineTo((-27, -205 + t))
            p.lineTo((l - 32, -205 + t))
            p.qCurveTo((l, -205 + t), (l, -30))
            p.lineTo((l, X))
            p.closePath()
        bar(p, l - 3, CAP - s - 6, s + 6, s + 6)
        save(c, p, 2 * l + s)
    for c in "ft":
        p = TTGlyphPen(None)
        l = round(157 - 0.24 * s)
        j = l + s
        b = round(346 + 0.21 * s)
        low = X - t
        if c == "t":
            p.moveTo((b, -3))
            p.lineTo((j + 38, -3))
            p.qCurveTo((l, -3), (l, 146))
            p.lineTo((l, low))
            p.lineTo((10, low))
            p.lineTo((10, X))
            p.lineTo((l, X))
            p.lineTo((l, 669))
            p.lineTo((j, 669))
            p.lineTo((j, X))
            p.lineTo((b, X))
            p.lineTo((b, low))
            p.lineTo((j, low))
            p.lineTo((j, 158))
            p.qCurveTo((j, t - 3), (j + 57, t - 3))
            p.lineTo((b, t - 3))
        else:
            p.moveTo((l, 0))
            p.lineTo((l, low))
            p.lineTo((14, low))
            p.lineTo((14, X))
            p.lineTo((l, X))
            p.lineTo((l, 561))
            p.qCurveTo((l, CAP + 10), (j + 39, CAP + 10))
            p.lineTo((b, CAP + 10))
            p.lineTo((b, CAP + 10 - t))
            p.lineTo((j + 54, CAP + 10 - t))
            p.qCurveTo((j, CAP + 10 - t), (j, 553))
            p.lineTo((j, X))
            p.lineTo((b, X))
            p.lineTo((b, low))
            p.lineTo((j, low))
            p.lineTo((j, 0))
        p.closePath()
        save(c, p, b + 21)

    # Tajik accents use the same stroke rhythm as f and t. Shorter
    # squared descenders echo the cuts on the i and the lowercase y.
    for c, base in zip("ӢӣӮ", "ИиУ"):
        g, w = m.drawings.get(base, m.original(base))
        p = TTGlyphPen(None)
        g.draw(p, m.glyf)
        macron(p, w, X if c.islower() else CAP)
        save(c, p, w)
    for c in "Ғғ":
        g, w = m.drawings.get(c, m.original(c))
        g.coordinates.translate((51, 0))
        m.save(c, g, w + 51)
    for c, i in zip("ҚқҲҳҶҷ", [10, 10, 10, 10, 24, 23]):
        g, w = m.drawings.get(c, m.original(c))
        for index in [i, i + 1]:
            px, _ = g.coordinates[index]
            g.coordinates[index] = (px, -158)
        m.save(c, g, w + 27)


def poster():
    # A separate family so the single-weight cut and variable file can coexist.
    source = TTFont(ROOT / "Davr/Davr.ttf", recalcTimestamp=False)
    font = instantiateVariableFont(source, {"wght": 570})
    if "STAT" in font:
        del font["STAT"]
    table = font["name"]
    table.names = [record for record in table.names if record.nameID < 25]
    for key, value in {
        1: "Davr Poster",
        2: "Regular",
        3: "0.100;EKHZ;DavrPoster-Regular",
        4: "Davr Poster",
        6: "DavrPoster-Regular",
        10: "The Davr circular specimen cut at weight 570.",
    }.items():
        table.removeNames(nameID=key)
        table.setName(value, key, 3, 1, 0x409)
    font.save(ROOT / "Davr/Davr-Poster.ttf")


if __name__ == "__main__":
    build("Onest", "Davr", davr)
    poster()
