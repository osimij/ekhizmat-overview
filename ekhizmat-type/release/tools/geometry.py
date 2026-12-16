"""Sample the outlines for crossings. Test same-script pairs at 256 ppem."""

from pathlib import Path

import freetype as ft
import numpy as np
import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely.geometry import LinearRing, Polygon
from shapely.validation import explain_validity


class Render(BasePen):
    def __init__(self, g):
        super().__init__(g)
        self.lines = []

    def _moveTo(self, pt):
        self.active = [pt]

    def _lineTo(self, pt):
        self.active.append(pt)

    def _qCurveToOne(self, q, b):
        a = self.active[-1]
        for j in range(1, 21):
            t = j / 20
            self.active.append(
                tuple(
                    (1 - t) ** 2 * x + 2 * t * (1 - t) * y + t * t * z
                    for x, y, z in zip(a, q, b)
                )
            )

    def _closePath(self):
        self.lines.append(LinearRing(self.active))


f = TTFont(
    Path(__file__).resolve().parents[1] / "fonts/variable/NavJovid[wdth,wght].ttf"
)
WIDTHS = (75, 87.5, 100, 112.5, 125)
overlaps = set(
    (Path(__file__).resolve().parents[1] / "sources/overlaps.txt").read_text().split()
)
for width in WIDTHS:
    for w in (300, 350, 400, 500, 570, 600, 700, 800):
        gs = f.getGlyphSet(location={"wdth": width, "wght": w})
        bad = []
        for name in f.getGlyphOrder():
            if name in overlaps:
                continue
            r = Render(gs)
            gs[name].draw(r)
            if any(
                not p.is_simple or any(p.intersects(v) for v in r.lines[i + 1 :])
                for i, p in enumerate(r.lines)
            ):
                bad.append(name)
        print(width, w, bad, flush=True)
        assert not bad
file = str(
    Path(__file__).resolve().parents[1] / "fonts/variable/NavJovid[wdth,wght].ttf"
)
face = ft.Face(file)
face.set_pixel_sizes(0, 256)
font = hb.Font(hb.Face(Path(file).read_bytes()))


def gap_test(chars, w, width):
    face.set_var_design_coords([width, w])
    font.set_variations({"wdth": width, "wght": w})
    data = {}
    for c in chars:
        face.load_char(c, ft.FT_LOAD_RENDER | ft.FT_LOAD_NO_HINTING)
        g = face.glyph
        bm = g.bitmap
        pixels = np.array(bm.buffer).reshape(bm.rows, bm.width) > 96
        left = np.full(380, 1000)
        right = np.full(380, -1000)
        rows = 260 - g.bitmap_top + np.arange(bm.rows)[pixels.any(axis=1)]
        left[rows] = g.bitmap_left + pixels.argmax(axis=1)[pixels.any(axis=1)]
        right[rows] = (
            g.bitmap_left
            + bm.width
            - pixels[:, ::-1].argmax(axis=1)[pixels.any(axis=1)]
        )
        data[c] = (left, right)
    tested = 0
    hits = []
    for a in chars:
        for b in chars:
            buf = hb.Buffer()
            buf.add_str(a + b)
            buf.guess_segment_properties()
            hb.shape(font, buf)
            if len(buf.glyph_positions) != 2:
                continue
            if [v.codepoint for v in buf.glyph_infos] != [
                face.get_char_index(ord(k)) for k in a + b
            ]:
                continue
            tested += 1
            p, q = buf.glyph_positions
            d = (p.x_advance + q.x_offset - p.x_offset) + (
                face.units_per_EM / 256
            ) * int((data[b][0] - data[a][1]).min())
            if d <= 0:
                hits.append((d, a + b))
    print(chars[:3], width, w, tested, len(hits), sorted(hits)[:18])
    return tested, len(hits)


total = errors = 0
for a in ["АБВГҒДЕЁЖЗИӢЙКҚЛМНОПРСТУӮФХҲЦЧҶШЩЪЫЬЭЮЯ", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"]:
    for width in WIDTHS:
        for w in range(300, 801, 100):
            count, hits = gap_test(a + a.lower(), w, width)
            total += count
            errors += hits
print(total, "pairs,", errors, "contacts")
assert not errors
