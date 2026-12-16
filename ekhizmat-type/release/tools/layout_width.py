"""Rebuild the inherited one-axis positioning data on the two-axis designspace."""

from fontTools.varLib.builder import buildVarDevTable
from fontTools.varLib.varStore import OnlineVarStoreBuilder, VarStoreInstancer
from fontTools.varLib.models import VariationModel
from fontTools.ttLib.tables import otTables
from width import ratio


def expand_layout(f):
    data = f["GDEF"].table
    axes = f["fvar"].axes
    assert [a.axisTag for a in axes] == ["wdth", "wght"]
    # The source TTX stores weight-only regions. Read their values at each
    # original weight before replacing the store. Keep y positioning unchanged.
    weights = {400: 0, 300: -1, 800: 1}
    inst = {
        w: VarStoreInstancer(data.VarStore, axes[1:], {"wght": v})
        for w, v in weights.items()
    }
    coords = [(d, w) for d in (100, 75, 125) for w in weights]
    model = VariationModel(
        [dict(wdth=(d - 100) / 25, wght=weights[w]) for d, w in coords],
        axisOrder=["wdth", "wght"],
    )
    store = OnlineVarStoreBuilder(["wdth", "wght"])
    store.setModel(model)
    advances = {w: f.getGlyphSet(location={"wght": w}) for w in weights}

    def lookup(value, dev):
        if dev is None:
            return {w: value for w in weights}
        assert dev.DeltaFormat == 0x8000
        idx = (dev.StartSize << 16) + dev.EndSize
        return {w: value + inst[w][idx] for w in weights}

    def device(values):
        if len(set(values)) == 1:
            return None
        _, idx = store.storeMasters(values)
        return buildVarDevTable(idx)

    def horizontal(glyph, x, dev):
        old = lookup(x, dev)
        return device(
            [
                round(old[w] * ratio(glyph, advances[w][glyph].width, d, w))
                for d, w in coords
            ]
        )

    seen = set()

    def anchor(key, a):
        if a is None or id(a) in seen:
            return
        seen.add(id(a))
        xd = horizontal(key, a.XCoordinate, getattr(a, "XDeviceTable", None))
        oldy = lookup(a.YCoordinate, getattr(a, "YDeviceTable", None))
        yd = device([oldy[w] for d, w in coords])
        a.Format = 3 if xd or yd else 1
        a.XDeviceTable, a.YDeviceTable = xd, yd

    def kern(record):
        if record is None or id(record) in seen:
            return
        seen.add(id(record))
        old = lookup(record.XAdvance, getattr(record, "XAdvDevice", None))
        record.XAdvDevice = device([round(old[w] * d / 100) for d, w in coords])

    for lookup_table in f["GPOS"].table.LookupList.Lookup:
        for sub in lookup_table.SubTable:
            kind = lookup_table.LookupType
            if kind == 2:
                assert sub.ValueFormat2 == 0 and sub.ValueFormat1 in (4, 68)
                sub.ValueFormat1 = 68
                if sub.Format == 1:
                    for ps in sub.PairSet:
                        for r in ps.PairValueRecord:
                            kern(r.Value1)
                else:
                    for row in sub.Class1Record:
                        for r in row.Class2Record:
                            kern(r.Value1)
            elif kind == 4:
                for key, r in zip(sub.MarkCoverage.glyphs, sub.MarkArray.MarkRecord):
                    anchor(key, r.MarkAnchor)
                for key, r in zip(sub.BaseCoverage.glyphs, sub.BaseArray.BaseRecord):
                    for a in r.BaseAnchor:
                        anchor(key, a)
            else:
                assert kind == 6
                for key, r in zip(sub.Mark1Coverage.glyphs, sub.Mark1Array.MarkRecord):
                    anchor(key, r.MarkAnchor)
                for key, r in zip(sub.Mark2Coverage.glyphs, sub.Mark2Array.Mark2Record):
                    for a in r.Mark2Anchor:
                        anchor(key, a)
    carets = data.LigCaretList
    for k, lig in zip(carets.Coverage.glyphs, carets.LigGlyph):
        for c in lig.CaretValue:
            c.DeviceTable = horizontal(k, c.Coordinate, getattr(c, "DeviceTable", None))
            c.Format = 3 if c.DeviceTable else 1
    data.VarStore = store.finish()
    regions = f["MVAR"].table.VarStore.VarRegionList
    regions.RegionAxisCount = 2
    for r in regions.Region:
        axis = otTables.VarRegionAxis()
        axis.StartCoord = axis.PeakCoord = axis.EndCoord = 0.0
        r.VarRegionAxis.insert(0, axis)
