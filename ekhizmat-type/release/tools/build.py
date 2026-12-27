"""Build NavKhat, one variable font, from the editable quadratic masters.

Writes NavKhat.ttf and the same font as NavKhat.woff2 into the given folder.
"""

import os
import subprocess
import sys
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools.otlLib.builder import buildAnchor, buildStatTable
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import otTables
from fontTools.ttLib.tables.ttProgram import Program
from fontTools.ttLib.tables._g_l_y_f import OVERLAP_COMPOUND, flagOverlapSimple

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from width import WIDTHS
from layout_width import expand_layout

os.environ["SOURCE_DATE_EPOCH"] = "1797379200"
STYLES = dict(
    zip(
        range(300, 801, 100),
        ["Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold"],
    )
)
NO_LINE = " ".join((ROOT / "OFL.txt").read_text().split("\n\n")[0].splitlines())


def names(font):
    style = "Regular"
    family = "NavKhat"
    ps = family + "-" + style
    n = font["name"]
    for k in [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 16, 17, 25]:
        n.removeNames(nameID=k)
    info = {
        0: NO_LINE,
        1: family,
        2: style,
        3: "1.000;NONE;" + ps,
        4: family + " " + style,
        5: "Version 1.000",
        6: ps,
        8: "NavTech",
        9: "NavTech (NavKhat), Dmitri Voloshin, Andrey Kudryavtsev, Mikhail Sharanda (original designs)",
        10: "An upright sans serif for Tajik, Russian and English. Designed for eKhizmat.",
        13: "This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org",
        14: "https://openfontlicense.org",
    }
    info[25] = family
    for k, v in info.items():
        n.setName(v, k, 3, 1, 1033)
    o = font["OS/2"]
    o.fsType = 0
    o.usWeightClass = 400
    o.fsSelection = (1 << 7) | (1 << 8) | 64
    o.usWinAscent = 1212
    o.usWinDescent = 334
    o.yStrikeoutPosition = 250
    o.usMaxContext = 9
    font["head"].macStyle = 0
    font["head"].fontRevision = 1.000
    o.recalcAvgCharWidth(font)


def add_layout(f):
    # Preserve variable pair positioning, anchors, mark attachment and alternates.
    old = f.sfntVersion
    f.importXML(ROOT / "sources/layout.ttx")
    f.sfntVersion = old
    # Smart dropout control for rasterizers that honor TrueType instructions.
    f["prep"] = newTable("prep")
    f["prep"].program = Program()
    f["prep"].program.fromAssembly(
        ["PUSHW[ ]", "511", "SCANCTRL[ ]", "PUSHB[ ]", "4", "SCANTYPE[ ]"]
    )
    f["maxp"].maxStackElements = max(1, f["maxp"].maxStackElements)
    # Extend the existing soft-dot rule to the Cyrillic and accented forms.
    subs = f["GSUB"].table.LookupList.Lookup
    ctx = subs[2].SubTable[0]
    repl = subs[ctx.SubstLookupRecord[0].LookupListIndex].SubTable[0].mapping
    dotted = ("uni0268", "uni0456", "uni0458", "uni1ECB", "iogonek")
    for key in dotted:
        repl[key] = key + ".dotless"
        ctx.InputCoverage[0].glyphs.append(key)
    ctx.InputCoverage[0].glyphs.sort(key=f.getGlyphID)
    ctx.LookAheadCoverage[0].glyphs.append("hookabovecomb")
    ctx.LookAheadCoverage[0].glyphs.sort(key=f.getGlyphID)
    marksets = f["GDEF"].table.MarkGlyphSetsDef.Coverage
    marksets[0].glyphs = list(ctx.LookAheadCoverage[0].glyphs)
    # Correct the inherited top and bottom attachment of combining signs.
    attach = f["GPOS"].table.LookupList.Lookup
    bottom, top = [attach[i].SubTable[0] for i in (2, 4)]
    markdata = {
        k: r
        for st in [bottom, top]
        for k, r in zip(st.MarkCoverage.glyphs, st.MarkArray.MarkRecord)
    }
    for k, x, y in [
        ("dotbelowcomb", 0, 0),
        ("uni0331", 0, 0),
        ("hookabovecomb", 4, 527),
    ]:
        markdata[k].MarkAnchor = buildAnchor(x, y)
    for index, st in enumerate((bottom, top), 1):
        keys = sorted(
            (
                k
                for k in markdata
                if (k in ["uni0326", "uni0327", "dotbelowcomb", "uni0331"])
                == (index == 1)
            ),
            key=f.getGlyphID,
        )
        marksets[index].glyphs = list(keys)
        st.MarkCoverage.glyphs = keys
        st.MarkArray.MarkRecord = [markdata[k] for k in keys]
        st.MarkArray.MarkCount = len(keys)
    bases = f["GDEF"].table.GlyphClassDef.classDefs
    for key in list(repl.values()) + ["uni25CC", "uni0430", "uni0456", "uni0458"]:
        bases[key] = 1
    # The same mark classes drive both variable and static fonts. Attach
    # combining marks to the dotted circle and keep dotless stems centered.
    for lookup in f["GPOS"].table.LookupList.Lookup:
        for st in lookup.SubTable:
            if not hasattr(st, "BaseCoverage"):
                continue
            assert st.ClassCount == 1
            records = dict(zip(st.BaseCoverage.glyphs, st.BaseArray.BaseRecord))
            if "o" not in records:
                continue
            for key in dotted:
                template = {"uni0456": "dotlessi", "uni0458": "uni0237"}.get(
                    key, "dotlessi"
                )
                if template not in records:
                    continue
                r = deepcopy(records[template])
                if key == "uni0456" and r.BaseAnchor[0]:
                    r.BaseAnchor[0].XCoordinate += 7
                records[key + ".dotless"] = r
            if "a" in records:
                records["uni0430"] = deepcopy(records["a"])
            for cyr, latin in (
                ("uni043E", "o"),
                ("uni0443", "y"),
                ("uni0410", "A"),
                ("uni041E", "O"),
                ("uni044B", "o"),
                ("uni0454", "o"),
                ("uni0404", "O"),
                ("uni044A", "o"),
                ("uni042A", "O"),
            ):
                if latin in records and cyr not in records:
                    anchor = deepcopy(records[latin])
                    if anchor.BaseAnchor[0]:
                        anchor.BaseAnchor[0].XCoordinate += round(
                            (f["hmtx"][cyr][0] - f["hmtx"][latin][0]) / 2
                        )
                    records[cyr] = anchor
                    bases[cyr] = 1
            mark = st.MarkCoverage.glyphs
            x, y = (
                (488, 62)
                if "uni0328" in mark
                else (330, 527 if "acutecomb" in mark else 0)
            )
            r = otTables.BaseRecord()
            r.BaseAnchor = [buildAnchor(x, y)]
            records["uni25CC"] = r
            st.BaseCoverage.glyphs = sorted(records, key=f.getGlyphID)
            st.BaseArray.BaseRecord = [records[k] for k in st.BaseCoverage.glyphs]
            st.BaseArray.BaseCount = len(records)
    ids = {
        tag: f["name"].addName(name, platforms=((3, 1, 1033),), minNameID=275)
        for tag, name in [
            ("ss01", "Alternate letterforms"),
            ("ss02", "Alternate a, l, t and y"),
        ]
    }
    for r in f["GSUB"].table.FeatureList.FeatureRecord:
        if r.FeatureTag in ids:
            r.Feature.FeatureParams.UINameID = ids[r.FeatureTag]
    expand_layout(f)
    buildStatTable(
        f,
        [
            {
                "tag": "wdth",
                "name": "Width",
                "values": [
                    {
                        "name": style or "Normal",
                        "value": wd,
                        "flags": 2 if wd == 100 else 0,
                    }
                    for wd, style in WIDTHS.items()
                    if wd in (75, 100, 125)
                ],
            },
            {
                "tag": "wght",
                "name": "Weight",
                "values": [
                    dict(
                        value=w,
                        name=style,
                        **({"flags": 2, "linkedValue": 700} if w == 400 else {}),
                    )
                    for w, style in STYLES.items()
                ],
            },
        ],
        macNames=False,
    )
    f["meta"] = newTable("meta")
    f["meta"].data = {"dlng": "Cyrl, Latn", "slng": "Cyrl, Latn"}
    if "glyf" in f:
        marked = (ROOT / "sources/overlaps.txt").read_text().split()
        for key in f.getGlyphOrder():
            g = f["glyf"][key]
            if g.isComposite():
                c = g.components[0]
                c.flags &= ~OVERLAP_COMPOUND
                if key in marked:
                    c.flags |= OVERLAP_COMPOUND
            elif g.numberOfContours:
                g.flags[0] &= ~flagOverlapSimple
                if key in marked:
                    g.flags[0] |= flagOverlapSimple
    names(f)
    f["name"].removeUnusedNames(f)


def build(out):
    out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temp:
        target = Path(temp) / "master.ttf"
        subprocess.run(
            [
                sys.executable,
                "-I",
                "-m",
                "fontmake",
                "-m",
                str(ROOT / "sources/NavKhat.designspace"),
                "--no-production-names",
                "--keep-overlaps",
                "--no-auto-use-my-metrics",
                "--ttf-curves",
                "keep-quad",
                "-o",
                "variable",
                "--output-path",
                str(target),
            ],
            check=True,
        )
        font = TTFont(target, recalcTimestamp=False)
    add_layout(font)
    font.save(out / "NavKhat.ttf")
    # The web file drops glyph names. Characters, features and axes are the same.
    font = TTFont(out / "NavKhat.ttf", recalcTimestamp=False)
    font["post"].formatType = 3
    font.flavor = "woff2"
    font.save(out / "NavKhat.woff2")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: build.py OUTPUT_FOLDER")
    build(Path(sys.argv[1]))
