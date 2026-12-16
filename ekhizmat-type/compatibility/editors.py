"""Build the optional editor kits from the released two-axis TTF.

Run with the release requirements and an output directory as the first argument.
The fixed editions are intentionally separate families. Never overwrite the
variable face's PostScript name or install the fixed editions automatically.
"""

from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import sys
import os
import shutil
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont, OverlapMode
from fontTools.otlLib.builder import buildStatTable
import ots
import uharfbuzz as hb

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "release"
SOURCE = DIST / "fonts/variable/NavJovid[wdth,wght].ttf"
WEIGHTS = {
    300: "Light",
    400: "Regular",
    500: "Medium",
    600: "SemiBold",
    700: "Bold",
    800: "ExtraBold",
}
WIDTHS = {
    75: "Condensed",
    87.5: "SemiCondensed",
    100: "Normal",
    112.5: "SemiExpanded",
    125: "Expanded",
}
OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(exist_ok=True, parents=True)
binary_version = TTFont(SOURCE)["name"].getDebugName(5).split()[-1]
assert binary_version == "1.000"
version = "1.00"


def shape(font, text):
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf)
    assert all(i.codepoint for i in buf.glyph_infos)
    return [
        (i.codepoint, p.x_advance, p.x_offset, p.y_offset)
        for i, p in zip(buf.glyph_infos, buf.glyph_positions)
    ]


def freeze(dest, width, weight):
    font = TTFont(SOURCE, recalcTimestamp=False)
    instantiateVariableFont(
        font,
        {"wdth": width, "wght": weight},
        inplace=True,
        static=True,
        overlap=OverlapMode.REMOVE,
    )
    family = f"NavJovid Fixed {width}"
    style = WEIGHTS[weight]
    group = family if weight in (400, 700) else f"{family} {style}"
    ps = family.replace("Fixed", "Fx").replace(" ", "").replace(".", "p") + "-" + style
    n = font["name"]
    for i in [1, 2, 3, 4, 6, 10, 16, 17, 25]:
        n.removeNames(nameID=i)
    names = {
        1: group,
        2: "Bold" if weight == 700 else "Regular",
        3: binary_version + ";NONE;" + ps,
        4: family + " " + style,
        6: ps,
        10: f"Fixed width {width}% and weight {weight}. Derived from NavJovid {version} by NavTech.",
    }
    if family != group:
        names.update({16: family, 17: style})
    for key, val in names.items():
        n.setName(val, key, 3, 1, 1033)
    o = font["OS/2"]
    o.fsSelection = (1 << 7) | (1 << 8) | (32 if weight == 700 else 64)
    o.recalcAvgCharWidth(font)
    font["head"].macStyle = 1 if weight == 700 else 0
    buildStatTable(
        font,
        [
            {
                "tag": "wdth",
                "name": "Width",
                "values": [dict(value=width, name=WIDTHS[width], flags=2)],
            },
            {
                "tag": "wght",
                "name": "Weight",
                "values": [
                    dict(value=weight, name=style, flags=2 if weight == 400 else 0)
                ],
            },
        ],
        macNames=False,
    )
    n.removeUnusedNames(font)
    path = dest / f"{width} percent - {WIDTHS[width]}" / (ps + ".ttf")
    path.parent.mkdir(exist_ok=True)
    font.save(path)
    result = ots.sanitize(str(path), capture_output=True)
    assert not result.returncode, (path, result.stderr)
    check = TTFont(path, checkChecksums=2)
    assert "fvar" not in check and "gvar" not in check
    assert (
        check["OS/2"].usWeightClass == weight
        and check["OS/2"].usWidthClass == list(WIDTHS).index(width) + 3
    )
    assert (
        check["name"].getBestFamilyName() == family
        and check["name"].getBestSubFamilyName() == style
    )
    assert check["name"].getDebugName(6) == ps
    assert check.getBestCmap() == original.getBestCmap()
    frozen = hb.Font(hb.Face(path.read_bytes()))
    variable.set_variations({"wdth": width, "wght": weight})
    for sample in [
        "NavJovid AVATAR Update 1234",
        "Москва́ и подъём",
        "Душанбе Ғғ Ӣӣ Ққ Ӯӯ Ҳҳ Ҷҷ",
    ]:
        for a, b in zip(shape(variable, sample), shape(frozen, sample), strict=True):
            assert a[0] == b[0] and all(
                abs(x - y) <= 1 for x, y in zip(a[1:], b[1:])
            ), (path, sample, a, b)
    print("Pass", ps, flush=True)
    return ps


def package(folder, guide):
    for name in [
        "OFL.txt",
        "AUTHORS.txt",
        "CONTRIBUTORS.txt",
        "documentation/Manrope-OFL.txt",
        "documentation/Onest-OFL.txt",
    ]:
        shutil.copyfile(DIST / name, folder / Path(name).name)
    (folder / "Read me.txt").write_text(guide)
    output = OUT / (folder.name + ".zip")
    with ZipFile(output, "w", ZIP_DEFLATED, compresslevel=9) as z:
        for p in sorted(folder.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(folder.parent))
    with ZipFile(output) as z:
        assert z.testzip() is None
        assert len([f for f in z.namelist() if f.endswith(".ttf")]) == (
            1 if "Variable" in folder.name else 30
        )
    print(output)


original = TTFont(SOURCE)
variable = hb.Font(hb.Face(SOURCE.read_bytes()))
with TemporaryDirectory() as t:
    base = Path(t)
    main = base / ("NavJovid-Variable-" + version)
    main.mkdir()
    shutil.copyfile(SOURCE, main / "NavJovid.ttf")
    package(
        main,
        """NavJovid 1.00   /   NavTech
Variable edition for design apps

Extract this folder. If your editor supports variable font uploads, select only NavJovid.ttf. Both sliders are in that one file. Keep the included notices when sharing the font.

Width    75% to 125%   •   Normal 100%
Weight   300 to 800    •   Regular 400

In Figma Design, select a text layer using NavJovid. Open Type settings in the right sidebar and choose Variable. Use the two sliders or enter exact values. You need edit access. The desktop app can use a local installation. Figma in a browser needs Font Helper to find local fonts.

If the sliders are missing, check for a conflicting static copy with the same family name. In editors without variable controls, use the separate NavJovid Fixed package.

Figma's instructions
https://help.figma.com/hc/en-us/articles/5579502031511-Use-variable-fonts
https://help.figma.com/hc/en-us/articles/4403175325719-Manage-conflicting-fonts
""",
    )
    fixed = base / ("NavJovid-Fixed-" + version)
    fixed.mkdir()
    assert len({freeze(fixed, d, w) for d in WIDTHS for w in WEIGHTS}) == 30
    package(
        fixed,
        """NavJovid Fixed 1.00   /   NavTech
For editors that accept TTF files but do not expose variable sliders.

Choose a width folder and use the weights you need. Each width has six weights from Light (300) to ExtraBold (800). These files have separate family names so the variable font can keep the NavJovid name.

 75%     NavJovid Fixed 75      Condensed
 87.5%   NavJovid Fixed 87.5    SemiCondensed
100%     NavJovid Fixed 100     Normal
112.5%   NavJovid Fixed 112.5   SemiExpanded
125%     NavJovid Fixed 125     Expanded

For continuous adjustment, choose NavJovid.ttf from the variable edition. Keep the license and copyright notices with the files you distribute.
""",
    )
