"""Build desktop, app and web editions from the editable quadratic masters."""

import os
import subprocess
import sys
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools import subset
from fontTools.otlLib.builder import buildAnchor, buildStatTable
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables import otTables
from fontTools.ttLib.tables._g_l_y_f import OVERLAP_COMPOUND, flagOverlapSimple
from fontTools.varLib.instancer import OverlapMode, instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
from width import WIDTHS
from layout_width import expand_layout

FONTS = ROOT / "fonts"
os.environ["SOURCE_DATE_EPOCH"] = "1797379200"
STYLES = dict(
    zip(
        range(300, 801, 100),
        ["Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold"],
    )
)
NO_LINE = " ".join((ROOT / "OFL.txt").read_text().split("\n\n")[0].splitlines())


def names(font, weight=None):
    style = STYLES[weight or 400]
    family = "NavJovid"
    ps = family + "-" + style
    group = family if style in ("Regular", "Bold") else family + " " + style
    n = font["name"]
    for k in [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 16, 17, 25]:
        n.removeNames(nameID=k)
    info = {
        0: NO_LINE,
        1: group,
        2: "Bold" if style == "Bold" else "Regular",
        3: "1.000;NONE;" + ps,
        4: family + " " + style,
        5: "Version 1.000",
        6: ps,
        8: "NavTech",
        9: "NavTech (NavJovid), Dmitri Voloshin, Andrey Kudryavtsev, Mikhail Sharanda (original designs)",
        10: "An upright sans serif for Tajik, Russian and English. Designed for eKhizmat.",
        13: "This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org",
        14: "https://openfontlicense.org",
    }
    if group != family:
        info.update({16: family, 17: style})
    if not weight:
        info[25] = family
    for k, v in info.items():
        n.setName(v, k, 3, 1, 1033)
    o = font["OS/2"]
    o.fsType = 0
    o.usWeightClass = weight or 400
    o.fsSelection = (1 << 7) | (1 << 8) | (32 if weight == 700 else 64)
    o.usWinAscent = 1212
    o.usWinDescent = 334
    o.yStrikeoutPosition = 250
    o.usMaxContext = 9
    font["head"].macStyle = 1 if weight == 700 else 0
    font["head"].fontRevision = 1.000
    o.recalcAvgCharWidth(font)
    if "CFF " in font:
        cff = font["CFF "].cff
        cff.fontNames = [ps]
        top = cff.topDictIndex[0]
        top.FamilyName = family
        top.FullName = info[4]
        top.Weight = style
        top.version = "1.000"
        top.Notice = NO_LINE


def add_layout(f):
    # Preserve variable pair positioning, anchors, mark attachment and alternates.
    old = f.sfntVersion
    f.importXML(ROOT / "sources/layout.ttx")
    f.sfntVersion = old
    if "CFF2" in f:
        for k in ("prep", "gasp"):
            if k in f:
                del f[k]
    else:
        # Smart dropout control for rasterizers that honor TrueType instructions.
        from fontTools.ttLib.tables.ttProgram import Program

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


def save(font, filename, flavor=None):
    target = FONTS / filename
    target.parent.mkdir(parents=True, exist_ok=True)
    font.recalcTimestamp = False
    font.flavor = flavor
    font.save(target)
    font.flavor = None
    return target


def desktop(temp):
    for fmt, kind in [("ttf", "variable"), ("otf", "variable-cff2")]:
        target = Path(temp) / ("master." + fmt)
        subprocess.run(
            [
                sys.executable,
                "-I",
                "-m",
                "fontmake",
                "-m",
                str(ROOT / "sources/NavJovid.designspace"),
                "--no-production-names",
                "--keep-overlaps",
                "--no-auto-use-my-metrics",
                "--ttf-curves",
                "keep-quad",
                "-o",
                kind,
                "--output-path",
                str(target),
            ],
            check=True,
        )
        f = TTFont(target, recalcTimestamp=False)
        add_layout(f)
        var = save(
            f, ("variable" if fmt == "ttf" else "cff2") + "/NavJovid[wdth,wght]." + fmt
        )
        if fmt != "ttf":
            continue
        for w, style in STYLES.items():
            inst = instantiateVariableFont(
                TTFont(var, recalcTimestamp=False),
                {"wdth": 100, "wght": w},
                inplace=True,
                overlap=OverlapMode.REMOVE,
                static=True,
            )
            buildStatTable(
                inst,
                [
                    {
                        "tag": "wght",
                        "name": "Weight",
                        "values": [
                            {"value": w, "name": style, "flags": 2 if w == 400 else 0}
                        ],
                    }
                ],
                macNames=False,
            )
            names(inst, w)
            inst["name"].removeUnusedNames(inst)
            ttf = save(inst, "ttf/NavJovid-" + style + ".ttf")
            save(to_cff(ttf, w), "otf/NavJovid-" + style + ".otf")


def to_cff(ttf, weight):
    # Build name-keyed CFF from the final overlap-free static outlines.
    import cffsubr
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.t2CharStringPen import T2CharStringPen

    f = TTFont(ttf, recalcTimestamp=False)
    glyphs = f.getGlyphSet()
    chars = {}
    for name in f.getGlyphOrder():
        pen = T2CharStringPen(f["hmtx"][name][0], glyphs)
        glyphs[name].draw(pen)
        chars[name] = pen.getCharString()
    for table in ("glyf", "loca", "prep", "gasp", "cvt ", "fpgm"):
        if table in f:
            del f[table]
    f.sfntVersion = "OTTO"
    f["post"].formatType = 3.0
    f["head"].glyphDataFormat = 0
    fb = FontBuilder(font=f)
    fb.isTTF = False
    fb.setupCFF("NavJovid-" + STYLES[weight], {}, chars, {})
    fb.setupMaxp()
    names(f, weight)
    # Standalone component parts are redundant after CFF decomposition.
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.drop_tables = []
    opts.no_subset_tables += ["meta"]
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=list(f.getBestCmap()))
    sub.subset(f)
    cffsubr.subroutinize(f, inplace=True)
    return f


def web():
    for name in ["variable/NavJovid[wdth,wght]"] + [
        "ttf/NavJovid-" + style for style in STYLES.values()
    ]:
        f = TTFont(FONTS / (name + ".ttf"), recalcTimestamp=False)
        f["post"].formatType = 3
        for fmt in ["woff2", "woff"]:
            save(f, "web/" + Path(name).name + "." + fmt, fmt)
    f = TTFont(FONTS / "variable/NavJovid[wdth,wght].ttf", recalcTimestamp=False)
    o = subset.Options()
    o.layout_features = ["*"]
    o.name_IDs = ["*"]
    o.notdef_outline = True
    o.recalc_timestamp = False
    o.hinting = True
    o.drop_tables = []
    o.no_subset_tables += ["meta"]
    sub = subset.Subsetter(options=o)
    sub.populate(
        unicodes=[
            cp
            for cp in f.getBestCmap()
            if cp <= 0xFF
            or 0x300 <= cp <= 0x36F
            or 0x400 <= cp <= 0x52F
            or 0x2000 <= cp <= 0x206F
            or 0x20A0 <= cp <= 0x20CF
            or cp in (0x02BC, 0x2116, 0x2122, 0x2212, 0x25CC, 0x2713)
        ]
    )
    sub.subset(f)
    save(f, "web/NavJovid-UI.woff2", "woff2")


def stylesheet(suffix, faces):
    css = "/* NavJovid by NavTech. Include OFL.txt when distributing this font. */\n"
    for stem, weight in faces:
        sources = [f'url("./{stem}.woff2") format("woff2")']
        if stem != "NavJovid-UI":
            sources.append(f'url("./{stem}.woff") format("woff")')
        urls = ",\n       ".join(sources)
        css += f"""
@font-face {{
  font-family: "NavJovid";
  font-style: normal;
  font-weight: {weight};
  font-stretch: {"normal" if suffix == "-static" else "75% 125%"};
  font-display: swap;
  src: {urls};
}}
"""
    (FONTS / "web" / ("navjovid" + suffix + ".css")).write_text(css)


if __name__ == "__main__":
    with TemporaryDirectory() as temp:
        desktop(temp)
    web()
    stylesheet("", [("NavJovid[wdth,wght]", "300 800")])
    stylesheet("-ui", [("NavJovid-UI", "300 800")])
    stylesheet("-static", [("NavJovid-" + s, w) for w, s in STYLES.items()])
