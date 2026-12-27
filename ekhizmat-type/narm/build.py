"""Build Narm, one variable font, from the NavKhat masters.

    build.py OUTPUT_FOLDER [NAVKHAT_RELEASE_FOLDER]

draw.py redraws the masters into a temporary folder. NavKhat's own build script
supplies the layout tables. This file changes only what differs in Narm.
"""
import importlib.util
import subprocess
import sys
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from fontTools.otlLib.builder import buildStatTable
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.varLib.builder import buildVarDevTable
from fontTools.varLib.models import VariationModel
from fontTools.varLib.varStore import OnlineVarStoreBuilder, VarStoreInstancer

HERE = Path(__file__).resolve().parent
NAVKHAT = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE.parent / "release"
sys.path[:0] = [str(HERE), str(NAVKHAT / "tools")]
spec = importlib.util.spec_from_file_location("navkhat_build", NAVKHAT / "tools/build.py")
nk = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nk)
import draw
from width import ratio

VERSION = "0.100"
TAJIK = {"uni0492": "uni0413", "uni0493": "uni0433", "uni049A": "uni041A", "uni049B": "uni043A",
         "uni04B2": "uni0425", "uni04B3": "uni0445", "uni04B6": "uni0427", "uni04B7": "uni0447",
         "uni04EE": "uni0423", "uni04EF": "uni0443", "uni04E2": "uni0418", "uni04E3": "uni0438"}
DIGITS = "zero one two three four five six seven eight nine".split()


def kern_tajik(f):
    """Give every Tajik letter the kerning of the Russian letter it is built on."""
    order = f.getGlyphID
    for lookup in f["GPOS"].table.LookupList.Lookup:
        for s in lookup.SubTable:
            if lookup.LookupType != 2:
                continue
            if s.Format == 1:
                sets = dict(zip(s.Coverage.glyphs, s.PairSet))
                for t, b in TAJIK.items():
                    sets.pop(t, None)
                    if b in sets:
                        sets[t] = deepcopy(sets[b])
                for ps in sets.values():
                    rec = {r.SecondGlyph: r for r in ps.PairValueRecord}
                    for t, b in TAJIK.items():
                        rec.pop(t, None)
                        if b in rec:
                            rec[t] = deepcopy(rec[b])
                            rec[t].SecondGlyph = t
                    if ps is sets.get("uni0492") and "uni0451" in rec:
                        rec["uni0451"].Value1.XAdvance += 12     # the bar of Ғ reaches the dots of ё
                    ps.PairValueRecord = sorted(rec.values(), key=lambda r: order(r.SecondGlyph))
                    ps.PairValueCount = len(ps.PairValueRecord)
                s.Coverage.glyphs = sorted(sets, key=order)
                s.PairSet = [sets[k] for k in s.Coverage.glyphs]
                s.PairSetCount = len(s.PairSet)
            else:
                cover = set(s.Coverage.glyphs)
                for t, b in TAJIK.items():
                    for c in (s.ClassDef1.classDefs, s.ClassDef2.classDefs):
                        c.pop(t, None)
                        if b in c:
                            c[t] = c[b]
                    cover.discard(t)
                    if b in cover:
                        cover.add(t)
                s.Coverage.glyphs = sorted(cover, key=order)


def add_feature(f, tag, mapping):
    """Append a one-to-one substitution and offer it in every script and language."""
    t = f["GSUB"].table
    st = ot.SingleSubst()
    st.mapping = mapping
    lk = ot.Lookup()
    lk.LookupType, lk.LookupFlag, lk.SubTable, lk.SubTableCount = 1, 0, [st], 1
    t.LookupList.Lookup.append(lk)
    t.LookupList.LookupCount = len(t.LookupList.Lookup)
    index = t.LookupList.LookupCount - 1
    records = t.FeatureList.FeatureRecord
    old = [r for r in records if r.FeatureTag == tag]
    if old:
        for r in old:
            r.Feature.LookupListIndex.append(index)
            r.Feature.LookupCount = len(r.Feature.LookupListIndex)
        return
    r = ot.FeatureRecord()
    r.FeatureTag, r.Feature = tag, ot.Feature()
    r.Feature.FeatureParams, r.Feature.LookupListIndex, r.Feature.LookupCount = None, [index], 1
    langs = [l for s in t.ScriptList.ScriptRecord
             for l in [s.Script.DefaultLangSys, *(x.LangSys for x in s.Script.LangSysRecord)] if l]
    used = [[records[i] for i in l.FeatureIndex] + [r] for l in langs]
    records.append(r)
    records.sort(key=lambda x: x.FeatureTag)
    t.FeatureList.FeatureCount = len(records)
    where = {id(x): i for i, x in enumerate(records)}
    for l, rs in zip(langs, used):
        l.FeatureIndex = sorted(where[id(x)] for x in rs)
        l.FeatureCount = len(l.FeatureIndex)


def expand_layout(f):
    """NavKhat's layout_width.expand_layout with a third axis. Kerning and anchors
    stay the same at every optical size, because only advances change."""
    kern_tajik(f)
    add_feature(f, "zero", {"zero": "zero.dot", "zero.tf": "zero.tf.dot"})
    add_feature(f, "sups", {"one": "uni00B9", **{d: d + ".superior" for d in DIGITS if d not in ("one", "two", "three")}})
    add_feature(f, "subs", {d: d + ".inferior" for d in DIGITS})
    data = f["GDEF"].table
    for key in f.getGlyphOrder():
        if key.endswith((".dot", ".superior", ".inferior")):
            data.GlyphClassDef.classDefs[key] = 1
    tags = [a.axisTag for a in f["fvar"].axes]
    assert tags == ["wdth", "wght", "opsz"]
    weights = {400: 0, 300: -1, 800: 1}
    wght = [a for a in f["fvar"].axes if a.axisTag == "wght"]
    inst = {w: VarStoreInstancer(data.VarStore, wght, {"wght": v}) for w, v in weights.items()}
    coords = [(d, w) for d in (100, 75, 125) for w in weights]
    store = OnlineVarStoreBuilder(tags)
    store.setModel(VariationModel([dict(wdth=(d - 100) / 25, wght=weights[w]) for d, w in coords], axisOrder=tags))
    advances = {w: f.getGlyphSet(location={"wght": w}) for w in weights}

    def lookup(value, dev):
        if dev is None:
            return dict.fromkeys(weights, value)
        idx = (dev.StartSize << 16) + dev.EndSize
        return {w: value + inst[w][idx] for w in weights}

    def device(values):
        if len(set(values)) == 1:
            return None
        return buildVarDevTable(store.storeMasters(values)[1])

    def horizontal(glyph, x, dev):
        old = lookup(x, dev)
        return device([round(old[w] * ratio(glyph, advances[w][glyph].width, d, w)) for d, w in coords])

    seen = set()

    def anchor(key, a):
        if a is None or id(a) in seen:
            return
        seen.add(id(a))
        xd = horizontal(key, a.XCoordinate, getattr(a, "XDeviceTable", None))
        y = lookup(a.YCoordinate, getattr(a, "YDeviceTable", None))
        yd = device([y[w] for d, w in coords])
        a.Format = 3 if xd or yd else 1
        a.XDeviceTable, a.YDeviceTable = xd, yd

    def kern(r):
        if r is None or id(r) in seen:
            return
        seen.add(id(r))
        old = lookup(r.XAdvance, getattr(r, "XAdvDevice", None))
        r.XAdvDevice = device([round(old[w] * d / 100) for d, w in coords])

    for lk in f["GPOS"].table.LookupList.Lookup:
        for s in lk.SubTable:
            if lk.LookupType == 2:
                s.ValueFormat1 = 68
                rows = [r for ps in s.PairSet for r in ps.PairValueRecord] if s.Format == 1 else \
                       [r for c in s.Class1Record for r in c.Class2Record]
                for r in rows:
                    kern(r.Value1)
            elif lk.LookupType == 4:
                for key, r in zip(s.MarkCoverage.glyphs, s.MarkArray.MarkRecord):
                    anchor(key, r.MarkAnchor)
                for key, r in zip(s.BaseCoverage.glyphs, s.BaseArray.BaseRecord):
                    for a in r.BaseAnchor:
                        anchor(key, a)
            else:
                assert lk.LookupType == 6
                for key, r in zip(s.Mark1Coverage.glyphs, s.Mark1Array.MarkRecord):
                    anchor(key, r.MarkAnchor)
                for key, r in zip(s.Mark2Coverage.glyphs, s.Mark2Array.Mark2Record):
                    for a in r.Mark2Anchor:
                        anchor(key, a)
    for k, lig in zip(data.LigCaretList.Coverage.glyphs, data.LigCaretList.LigGlyph):
        for c in lig.CaretValue:
            c.DeviceTable = horizontal(k, c.Coordinate, getattr(c, "DeviceTable", None))
            c.Format = 3 if c.DeviceTable else 1
    data.VarStore = store.finish()
    regions = f["MVAR"].table.VarStore.VarRegionList
    regions.RegionAxisCount = 3
    for r in regions.Region:
        for at in (0, 2):
            axis = ot.VarRegionAxis()
            axis.StartCoord = axis.PeakCoord = axis.EndCoord = 0.0
            r.VarRegionAxis.insert(at, axis)


def names(f):
    base_names(f)
    n = f["name"]
    for r in list(n.names):
        if r.nameID in (1, 3, 4, 6, 10, 25):
            r.string = str(r).replace("NavKhat", "Narm")
    n.setName("Version " + VERSION, 5, 3, 1, 1033)
    n.setName(f"{VERSION};NONE;Narm-Regular", 3, 3, 1, 1033)
    n.setName(str(n.getName(0, 3, 1, 1033)).replace("(NavKhat modifications)", "(NavKhat and Narm modifications)"), 0, 3, 1, 1033)
    f["head"].fontRevision = float(VERSION)


def stat(f, axes, **kw):
    axes = [*axes, {"tag": "opsz", "name": "Optical size", "values": [
        {"name": "Small", "value": 11}, {"name": "Text", "value": 16, "flags": 2}, {"name": "Display", "value": 48}]}]
    buildStatTable(f, axes, **kw)


base_names = nk.names
nk.names, nk.buildStatTable, nk.expand_layout = names, stat, expand_layout


OPT = {"soft": .24}     # corner radius, as a share of the stem


def build(out, stem="Narm"):
    out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temp:
        temp = Path(temp)
        draw.make(NAVKHAT / "sources", temp, OPT)
        subprocess.run([sys.executable, "-I", "-m", "fontmake", "-m", str(temp / "Narm.designspace"),
                        "--no-production-names", "--keep-overlaps", "--no-auto-use-my-metrics", "--ttf-curves", "keep-quad",
                        "-o", "variable", "--output-path", str(temp / "q.ttf")], check=True)
        font = TTFont(temp / "q.ttf", recalcTimestamp=False)
    nk.add_layout(font)
    font.save(out / f"{stem}.ttf")
    font = TTFont(out / f"{stem}.ttf", recalcTimestamp=False)
    font["post"].formatType = 3
    font.flavor = "woff2"
    font.save(out / f"{stem}.woff2")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
