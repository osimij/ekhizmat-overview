"""Sample the weight of Latin, Russian and Tajik letters in all nine masters.

Sample each contour at intervals of at most 20 design units. Trace a ray along
the inward normal until the next edge, keeping roughly parallel opposite edges.
This excludes most junctions and counters. Restrict samples to the body of each
letter and group by tangent. Dashes mean too few suitable samples. These are
diagnostics for viewing a proof, not a prescription for identical strokes.
"""

from pathlib import Path
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import LinearRing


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


def measure(gs, name):
    r = Render(gs)
    gs[name].draw(r)
    seg = np.concatenate(
        [
            np.stack([np.array(l.coords[:-1]), np.array(l.coords[1:])], 1)
            for l in r.lines
        ]
    )
    a, b = seg.transpose(1, 0, 2)
    t = b - a
    length = np.linalg.norm(t, axis=-1)
    ok = length > 0.1
    t = t[ok]
    a = a[ok]
    length = length[ok]
    v = t / length[:, None]
    reps = np.ceil(length / 20).astype(int)
    pts = (
        np.repeat(a, reps, 0)
        + np.repeat(t / reps[:, None], reps, 0)
        * np.concatenate([np.arange(n) + 0.5 for n in reps])[:, None]
    )
    normals = np.repeat(v[:, ::-1] * [1, -1], reps, 0)
    dx = a[None, :, :] - pts[:, None, :]
    det = normals[:, 0, None] * t[None, :, 1] - normals[:, 1, None] * t[None, :, 0]
    with np.errstate(all="ignore"):
        d = (dx[:, :, 0] * t[None, :, 1] - dx[:, :, 1] * t[None, :, 0]) / det
        u = (
            dx[:, :, 0] * normals[:, 1, None] - dx[:, :, 1] * normals[:, 0, None]
        ) / det
        d = np.where((d > 0.01) & (u >= 0) & (u <= 1), d, np.inf)
        i = d.argmin(axis=1)
        opp = (np.repeat(v, reps, 0) * v[i]).sum(axis=1)
        dist = d.min(axis=1)
        dist[(opp > -0.93) | (dist > 225)] = np.nan
        return np.stack([dist, abs(normals[:, 0]), *pts.T], 1)


def stats(f, d, w, chars):
    gs = f.getGlyphSet(location={"wdth": d, "wght": w})
    for c in chars:
        a = measure(gs, f.getBestCmap()[ord(c)])
        z, x, xx, y = a.T
        ok = (y >= 0) & (y <= (710 if c.isupper() else 536)) & np.isfinite(z)

        def med(q):
            t = z[ok & q]
            return str(round(np.median(t))) if len(t) else "-"

        yield (
            c,
            med(x >= 0.99),
            med(x <= 0.16),
            med((x < 0.99) & (x > 0.16)),
            med(x >= 0),
        )


if __name__ == "__main__":
    f = TTFont(
        Path(__file__).resolve().parents[1] / "fonts/variable/NavJovid[wdth,wght].ttf"
    )
    alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГҒДЕЁЖЗИӢЙКҚЛМНОПРСТУӮФХҲЦЧҶШЩЪЫЬЭЮЯ"
    print("Width Weight Character Vertical Horizontal Diagonal Median")
    for d in (75, 100, 125):
        for w in (300, 400, 800):
            results = {}
            for letter, *values in stats(f, d, w, alphabet + alphabet.lower()):
                print(d, w, letter, *values)
                results[letter] = values

            def value(c, area):
                return int(results[c][area])

            assert results["a"] == results["а"]
            assert results["И"] == results["Ӣ"] and results["и"] == results["ӣ"]
            # Optical tolerances for NavJovid. Dense forms need some relief at heavy weights.
            for c, x, k, lo, hi in [
                ("a", "n", 0, 0.94, 1.07),
                ("a", "e", 1, 0.84, 1.04),
                ("д", "н", 1, 0.89, 1.04),
                ("Д", "Н", 0, 0.92, 1.05),
                ("y", "v", 2, 0.92, 1.07),
                ("M", "H", 0, 0.93, 1.04),
                ("м", "н", 0, 0.93, 1.04),
            ]:
                assert lo <= value(c, k) / value(x, k) <= hi, (d, w, c, x, k)
            for c, x in [("и", "н"), ("И", "Н"), ("N", "H")]:
                assert 0.88 <= value(c, 2) / value(x, 0) <= 1.06, (d, w, c, x)
