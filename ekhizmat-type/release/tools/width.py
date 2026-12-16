"""Construct the six optical width masters from NavJovid's three normal masters.

This is a source design tool. The production compiler reads the finished UFOs.
"""

from pathlib import Path
import plistlib
from copy import deepcopy

import ufoLib2
from fontTools.designspaceLib import (
    AxisDescriptor,
    DesignSpaceDocument,
    InstanceDescriptor,
    SourceDescriptor,
)

SOURCES = Path(__file__).resolve().parents[1] / "sources"
WEIGHTS = dict(
    zip(
        range(300, 801, 100),
        ("Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold"),
    )
)
WIDTHS = {
    75: "Condensed",
    87.5: "SemiCondensed",
    100: "",
    112.5: "SemiExpanded",
    125: "Expanded",
}
MASTERS = (400, 300, 800)
STEMS = {300: 72, 400: 87, 800: 162}
NARROW = {
    "i",
    "dotlessi",
    "j",
    "uni0237",
    "l",
    "l_alt",
    "I",
    "uni0406",
    "uni0456",
    "uni0458",
    "uni0408",
    "bar",
    "brokenbar",
}
DOTS = {
    "period",
    "colon",
    "semicolon",
    "comma",
    "periodcentered",
    "ellipsis",
    "bullet",
    "uni0307",
    "dotbelowcomb",
    "uni030A",
    "uni0308",
    "uni0308.narrow",
    "degree",
    "ring",
    "exclam",
    "exclamdown",
}
DIAGONALS = set("AVWXKYZkvwxyz") | {"uni%04X" % ord(c) for c in "АЖКҚХҲУӮжкқхҳуӯ"}
CROWDED = {"m", "M", "W", "w"} | {"uni%04X" % ord(c) for c in "ЖжМмШшЩщЫыЮюФф"}
# Extra space at exposed edges in the bold condensed corner. For example
# the top bar of Г must clear the two dots of ё even with kerning.
LEFT = {
    name: 9
    for name in [
        "A",
        "w",
        "W",
        "uni0410",
        "uni042A",
        "uni044A",
        "uni0416",
        "uni0436",
        "X",
        "x",
        "uni0425",
        "uni0445",
        "uni04B2",
        "uni04B3",
    ]
}
RIGHT = {
    name: 9
    for name in [
        "A",
        "w",
        "W",
        "K",
        "K_alt",
        "uni0410",
        "uni041A",
        "uni0416",
        "uni0436",
        "X",
        "x",
        "uni0425",
        "uni0445",
        "uni0426",
        "uni0446",
        "uni0429",
        "uni0449",
        "uni0443",
        "uni04EF",
        "uni0492",
        "uni0493",
        "uni0433",
    ]
}
RIGHT["uni0413"] = 20


def room(name, weight, width):
    if weight == 800 and width == 75:
        return LEFT.get(name, 0), RIGHT.get(name, 0)
    return 0, 0


def ratio(name, advance, width, weight):
    if width == 100:
        return 1.0
    # Small letters and punctuation need a larger fraction of their original
    # side spaces. Keep all tabular numerals on the same measure.
    change = width / 100 - 1
    if name in {"logo", "uni0308.narrow"}:
        return 1.0
    if not advance:
        return 1 + change * 0.55
    if name in {"ellipsis", "uni25CC", "registered", "uni0308.narrow"}:
        gain = 0.25
    elif name in NARROW:
        gain = 0.54 if width == 75 else 0.64
    elif advance < 370 and not name.endswith((".numr", ".dnom")):
        gain = 0.72
    elif name in CROWDED and width == 75:
        gain = 0.94 if weight != 800 else 0.84
    else:
        gain = 1
    return 1 + gain * change


def adjust(g, light, heavy, weight, width, originals):
    """Borrow the horizontal stroke growth of the designer's weight drawings.

    Measure the growth about each point's fractional position in the advance.
    This separates changes of spacing from growth of the ink. The x correction
    cancels most of the loss of stem width in condensed and excess in expanded.
    """
    name = g.name
    advance = g.width
    s = ratio(name, advance, width, weight)
    g.width = round(advance * s)
    if advance:
        s = g.width / advance
    for c in g.components:
        t = c.transformation
        base = originals[c.baseGlyph]
        # A base carries its own change in width. Place it by its center,
        # including the case of zero-advance combining accents.
        newbase = round(base.width * ratio(base.name, base.width, width, weight))
        dx = round((t.dx + base.width / 2) * s - newbase / 2)
        # Clear the horn on the bold condensed Vietnamese ỡ.
        lift = (
            name == "uni1EE1"
            and c.baseGlyph == "tildecomb"
            and width == 75
            and weight == 800
        )
        c.transformation = (
            *t[:4],
            dx - 12 if lift else dx,
            t.dy + 24 if lift else t.dy,
        )
    mix = 0.86 if width > 100 else (0.52 if weight == 800 else 0.83)
    if name in DIAGONALS:
        mix *= 0.76 if name == "v" and width == 75 and weight == 800 else 0.95
    if name in {"w", "W", "M", "uni041C", "uni043C", "uni0414", "uni0434"}:
        mix *= 1.04
    if name in NARROW and weight == 800 and width == 75:
        mix = 0.18
    elif name in NARROW:
        mix = 0.96
    if not advance or name in {"registered", "uni25CC"}:
        mix = 0

    for idx, (path, thin, bold) in enumerate(
        zip(g.contours, light.contours, heavy.contours, strict=True)
    ):
        xs = [p.x for p in path.points]
        ys = [p.y for p in path.points]
        mid = (min(xs) + max(xs)) / 2
        # Preserve round punctuation, i dots, and the dots in combining marks.
        dot = (
            name.split(".")[0] in DOTS
            or name in DOTS
            or (
                max(xs) - min(xs) < 211
                and max(ys) - min(ys) < 215
                and len(path.points) >= 8
                and (min(ys) > 530 or max(ys) < 205)
            )
        )
        for p, a, b in zip(path.points, thin.points, bold.points, strict=True):
            if min(ys) > 710 and name.startswith("uni1E"):
                p.x = round(p.x * s)
                continue
            if dot:
                p.x = round(mid * s + (p.x - mid))
                continue
            z = p.x / advance if advance else 0
            shift = (b.x - a.x) - z * (heavy.width - light.width)
            # Constrain the correction on contour points that move substantially
            # along a curve between the light and heavy master.
            slope = max(-0.80, min(0.80, shift / (STEMS[800] - STEMS[300])))
            p.x = round(p.x * s + (1 - s) * STEMS[weight] * mix * slope)
    left, right = room(name, weight, width)
    if left or right:
        g.width += left + right
        g.move((left, 0))
    for anchor in g.anchors:
        anchor.x = round(anchor.x * s)


def balance_diagonals(g, weight, width):
    """Keep the diagonal close to the apparent weight of its adjacent stems.

    Shift opposite endpoints together along the baseline and the two inside
    edges. This preserves the outside width and leaves the macron undisturbed.
    """
    i = (300, 400, 800).index(weight)
    narrow = width == 75
    if g.name in {"N", "uni0418", "uni0419", "uni04E2", "uni0438", "uni04E3"}:
        small = g.name in {"uni0438", "uni04E3"}
        p = g.contours[0].points
        dx = (10, 13, 18)[i] if narrow else (-6, -7, -10)[i]
        dy = (18, 22, 40)[i] if narrow else (-8, -10, -20)[i]
        if small:
            if narrow and weight == 800:
                dx, dy = 11, 25
            p[1].x += dx
            p[9].x -= dx
            for j in range(2, 6):
                p[j].y -= dy
                p[j + 8].y += dy
        elif g.name == "N":
            p[3].x -= dx
            p[8].x += dx
            p[2].y -= dy
            p[7].y += dy
        else:
            p[1].x += dx
            p[6].x -= dx
            p[2].y -= dy
            p[7].y += dy
    elif g.name in {"M", "uni041C", "uni043C"}:
        p = g.contours[0].points
        dx = (6, 7, 8)[i] if narrow else (-3, -4, -6)[i]
        dy = (8, 10, 12)[i] if narrow else (-4, -5, -10)[i]
        p[11].x += dx
        p[9].x -= dx
        p[3].x += round(dx * 0.6)
        p[4].x -= round(dx * 0.6)
        p[10].y += dy
        p[2].y -= dy
        p[5].y -= dy


def style(d, w):
    return (WIDTHS[d] + " " + ("" if d != 100 and w == 400 else WEIGHTS[w])).strip()


def main():
    doc = DesignSpaceDocument()
    doc.addAxis(
        AxisDescriptor(name="Width", tag="wdth", minimum=75, default=100, maximum=125)
    )
    doc.addAxis(
        AxisDescriptor(name="Weight", tag="wght", minimum=300, default=400, maximum=800)
    )
    for w in MASTERS:
        path = SOURCES / f"NavJovid-{WEIGHTS[w]}.ufo/fontinfo.plist"
        info = plistlib.loads(path.read_bytes())
        info["versionMinor"] = 0
        path.write_bytes(plistlib.dumps(info))
    originals = {
        w: ufoLib2.Font.open(SOURCES / f"NavJovid-{WEIGHTS[w]}.ufo", lazy=False)
        for w in MASTERS
    }
    for d in (100, 75, 125):
        for w in MASTERS:
            st = style(d, w)
            file = "NavJovid-" + st.replace(" ", "") + ".ufo"
            if d != 100:
                font = deepcopy(originals[w])
                font.info.styleName = st
                font.info.openTypeOS2WidthClass = 3 if d == 75 else 7
                for g in font:
                    adjust(
                        g,
                        originals[300][g.name],
                        originals[800][g.name],
                        w,
                        d,
                        originals[w],
                    )
                    balance_diagonals(g, w, d)
                font.save(SOURCES / file, overwrite=True)
            doc.addSource(
                SourceDescriptor(
                    filename=file,
                    name=st,
                    familyName="NavJovid",
                    styleName=st,
                    location={"Width": d, "Weight": w},
                    copyLib=w == 400 and d == 100,
                    copyInfo=w == 400 and d == 100,
                )
            )
    # Keep the six conventional weight presets. Width stays continuous.
    for d in (100,):
        for w in WEIGHTS:
            st = style(d, w)
            doc.addInstance(
                InstanceDescriptor(
                    name="NavJovid " + st,
                    familyName="NavJovid",
                    styleName=st,
                    postScriptFontName="NavJovid-" + st.replace(" ", ""),
                    location={"Width": d, "Weight": w},
                )
            )
    doc.write(SOURCES / "NavJovid.designspace")


if __name__ == "__main__":
    main()
