"""Compare independently rasterized desktop formats against the variable TTF."""

from pathlib import Path

import freetype as ft
import numpy as np
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1] / "fonts"
ref = root / "variable/NavJovid[wdth,wght].ttf"
cps = sorted(TTFont(ref).getBestCmap())


def face(path, w, width=100):
    f = ft.Face(str(path))
    f.set_pixel_sizes(0, 128)
    if f.has_multiple_masters:
        f.set_var_design_coords([width, w])
    return f


def draw(f, cp):
    f.load_char(cp, ft.FT_LOAD_RENDER | ft.FT_LOAD_NO_HINTING)
    g = f.glyph
    b = g.bitmap
    a = np.zeros((210, 550), dtype=np.int16)
    if b.rows:
        y = 152 - g.bitmap_top
        x = 36 + g.bitmap_left
        a[y : y + b.rows, x : x + b.width] = np.array(b.buffer).reshape(b.rows, b.width)
    return a


for i, style in enumerate(
    ("Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold")
):
    w = 300 + 100 * i
    for width in (100, 75, 125):
        r = face(ref, w, width)
        for folder, name in [
            ("ttf", style + ".ttf"),
            ("otf", style + ".otf"),
            ("cff2", "[wdth,wght].otf"),
        ]:
            if folder != "cff2" and width != 100:
                continue
            other = face(
                root / folder / ("NavJovid" + ("" if folder == "cff2" else "-") + name),
                w,
                width,
            )
            diffs = []
            for cp in cps:
                a = draw(r, cp)
                b = draw(other, cp)
                diff = np.abs(a - b).sum() / max(255, a.sum())
                diffs.append((float(diff), f"U+{cp:04X}"))
            assert max(diffs)[0] < 0.05, max(diffs)
            print(
                width,
                style,
                folder,
                len(diffs),
                round(np.mean([d[0] for d in diffs]) * 100, 3),
                "% mean absolute ink difference, max",
                max(diffs),
                flush=True,
            )
