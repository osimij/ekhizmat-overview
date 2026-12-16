"""Pack the type studies and local design assets into a standalone HTML editor."""

from base64 import b64encode
import json
from pathlib import Path
import re
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
DS = ROOT / "design-system"
FONTS = ROOT / "node_modules/@fontsource-variable/inter"


def encode(data):
    return b64encode(data).decode()


def study(name):
    path = HERE.parent / name
    font = TTFont(path / (name + ".ttf"), recalcTimestamp=False)
    if name == "NavJovid":
        # The sketch editor has only one slider. Keep the source file intact.
        font = instantiateVariableFont(font, {"wdth": 100})
        # Studio reconstructs advances from phantom points after each edit.
        if "HVAR" in font:
            del font["HVAR"]
    assert len(font["fvar"].axes) == 1 and "avar" not in font
    # These two sources have three linear masters. Decompose all references
    # here so that changing Latin a never modifies Cyrillic а or other letters.
    masters = [instantiateVariableFont(font, {"wght": w}) for w in (400, 300, 800)]
    glyphs = []
    for key in font.getGlyphOrder():
        contours, advance, coords = [], [], []
        for m in masters:
            glyf = m["glyf"]
            g = glyf[key]
            xy, ends, flags = g.getCoordinates(glyf)
            width, bearing = m["hmtx"][key]
            advance.append(width)
            if coords:
                assert contours == ends and shape == [x & 1 for x in flags]
            contours = list(ends)
            shape = [x & 1 for x in flags]
            dx = bearing - g.xMin if contours else 0
            coords.append([(round(x + dx), round(y)) for x, y in xy])
        pts = [[flag, *a, *b, *c] for flag, a, b, c in zip(shape, *coords)]
        # Drop redundant line-to commands at the end of a curve, only
        # when the two anchor points coincide in every single master.
        outlines = []
        for i, j in zip([-1] + contours, contours):
            raw = pts[i + 1 : j + 1]
            clean = [p for n, p in enumerate(raw) if not (p[0] and p == raw[n - 1])]
            outlines.append(clean if len(clean) >= 3 else raw)
        glyphs.append(dict(a=advance, c=outlines))
    tables = {
        tag: encode(font.getTableData(tag))
        for tag in font.keys()
        if tag not in ("GlyphOrder", "glyf", "loca", "gvar", "hmtx", "name", "prep")
    }
    return dict(
        glyphs=glyphs,
        tables=tables,
        name=font["name"].getDebugName(1),
        names={r.nameID: r.toUnicode() for r in font["name"].names},
        map={chr(c): font.getGlyphID(k) for c, k in font.getBestCmap().items()},
        em=font["head"].unitsPerEm,
        cap=font["OS/2"].sCapHeight,
        xh=font["OS/2"].sxHeight,
        license=(path / "OFL.txt").read_text(),
    )


def assets():
    css = "".join(
        (DS / "tokens" / (s + ".css")).read_text()
        for s in ("color", "shape", "space", "type-scale", "type", "motion")
    )
    css = re.sub("@import[^\n]+", "", css)
    css += (FONTS / "standard.css").read_text().replace("Inter Variable", "Inter")
    css = re.sub(
        r"url\(\./files/([^)]+)\)",
        lambda m: (
            "url(data:font/woff2;base64,"
            + encode((FONTS / "files" / m[1]).read_bytes())
            + ")"
        ),
        css,
    )
    sprite = (DS / "assets/icons.svg").read_text()
    icons = "".join(
        re.search(r'<symbol id="i-' + s + r'".*?</symbol>', sprite, re.S)[0]
        for s in "logo search moon sun plus dash chev-l chev-r chev-d eye check refresh download upload x info edit".split()
    )
    return css, icons


if __name__ == "__main__":
    target = (
        Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "Type Studio.html"
    )
    css, icons = assets()
    data = {face: study(face) for face in ["Monday38", "Anor", "Davr", "NavJovid"]}
    scripts = "\n".join((HERE / file).read_text() for file in ("font.js", "precision.js", "editor.js"))
    html = (HERE / "studio.html").read_text().replace("<!--SPRITE-->", icons)
    html = html.replace("/*CSS*/", css + (HERE / "studio.css").read_text())
    html = html.replace("/*CODE*/", scripts).replace(
        "<!--DATA-->", json.dumps(data, separators=(",", ":")).replace("<", "\\u003c")
    )
    html = html.replace("<!--OFL-->", (FONTS / "LICENSE").read_text())
    target.write_text(html)
    print(target, target.stat().st_size)
