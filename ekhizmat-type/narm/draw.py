import sys
import unicodedata as ud
from copy import deepcopy
from pathlib import Path

import numpy as np
import ufoLib2
from fontTools.designspaceLib import DesignSpaceDocument
from ufoLib2.objects import Contour, Point

STYLES = ["Regular", "Light", "ExtraBold", "Condensed", "CondensedLight",
          "CondensedExtraBold", "Expanded", "ExpandedLight", "ExpandedExtraBold"]
ICONS = {"map", "tab_1", "logo", "logom", "alt_1"}
SKIP = set("copyright registered uni2116 percent perthousand degree ordmasculine ordfeminine at".split())

# ---------- small geometry helpers ----------
def sub(a, b): return (a[0]-b[0], a[1]-b[1])
def cross(a, b): return a[0]*b[1]-a[1]*b[0]
def dot(a, b): return a[0]*b[0]+a[1]*b[1]
def hyp(a): return (a[0]**2+a[1]**2)**.5
def xy(p): return (p.x, p.y)
def put(p, q): p.x, p.y = round(float(q[0]), 1), round(float(q[1]), 1)
def area(ct):
    v = [xy(p) for p in ct.points]
    return sum(cross(v[i-1], v[i]) for i in range(len(v)))/2
def bbox(ct):
    X = [p.x for p in ct.points]; Y = [p.y for p in ct.points]
    return min(X), min(Y), max(X), max(Y)
def line(x, y): return Point(round(float(x), 1), round(float(y), 1), "line")
def poly(pts):
    c = Contour(); c.points = [line(round(x, 1), round(y, 1)) for x, y in pts]; return c
def isect(p, d, q, e):
    t = cross(sub(q, p), e)/cross(d, e); return (p[0]+t*d[0], p[1]+t*d[1])

class Master:
    def __init__(s, font):
        s.f = font
        s.cm = {u: g.name for g in font for u in g.unicodes}
        n = s.g("н").contours[0].points; s.v = n[1].x-n[0].x; s.xh = n[6].y
        g = s.g("г").contours[0].points; s.h = g[4].y-g[3].y
        s.lcTail = min(p.y for p in s.g("ц").contours[0].points)
        s.ucTail = min(p.y for p in s.g("Ц").contours[0].points)
    def g(s, c): return s.f[s.cm[ord(c)] if len(c) == 1 else c]


# ---------- the design ----------
def swap(f, a, b):
    x, y = f[a], f[b]
    x.contours, y.contours = y.contours, x.contours
    x.components, y.components = y.components, x.components
    x.width, y.width = y.width, x.width

def corners(R):
    """Every outward corner, by point index, found once in Regular."""
    plan = []
    for g in R.f:
        if g.name in ICONS: continue
        for ci, ct in enumerate(g.contours):
            P = ct.points; n = len(P)
            if n < 3: continue
            hits = []
            sg = 1 if winding(g, ci) > 0 else -1
            for i, p in enumerate(P):
                if p.segmentType is None: continue
                a = sub(xy(p), xy(P[i-1])); b = sub(xy(P[(i+1) % n]), xy(p))
                if not hyp(a) or not hyp(b): continue
                turn = sg*cross(a, b)/(hyp(a)*hyp(b)); along = dot(a, b)/(hyp(a)*hyp(b))
                if turn > .42 or (turn > 0 and along < -.5): hits.append(i)
            if hits: plan.append((g.name, ci, hits))
    return plan

def winding(g, ci):
    return area(g.contours[ci])

def soften(M, plan, k):
    """Round each outward corner by a share of the stem. Counters keep their crisp inner corners."""
    for name, ci, hits in plan:
        ct = M.f[name].contours[ci]; P = ct.points; n = len(P); new = {}
        for i in hits:
            p, a, b = P[i], P[i-1], P[(i+1) % n]
            u, v = sub(xy(a), xy(p)), sub(xy(b), xy(p)); lu, lv = hyp(u), hyp(v)
            if not lu or not lv: new[i] = [(xy(p))]*3; continue
            r = k*M.v
            cu = r if a.segmentType is None and lu > 2*r else min(r, .46*lu)
            cv = r if b.segmentType is None and lv > 2*r else min(r, .46*lv)
            r = min(cu, cv)
            new[i] = [(p.x+u[0]/lu*r, p.y+u[1]/lu*r), xy(p), (p.x+v[0]/lv*r, p.y+v[1]/lv*r)]
        out = []
        for i, p in enumerate(P):
            if i not in new: out.append(p); continue
            A, C, B = new[i]; first = Point(round(A[0], 1), round(A[1], 1), p.segmentType)
            out += [first, Point(round(C[0], 1), round(C[1], 1), None), Point(round(B[0], 1), round(B[1], 1), "qcurve")]
        ct.points = out

def sample(on0, offs, on1, m=24):
    out = []; p = on0; n = len(offs)
    for j, c in enumerate(offs):
        e = on1 if j == n-1 else ((c[0]+offs[j+1][0])/2, (c[1]+offs[j+1][1])/2)
        for i in range(m+(j == n-1)):
            t = i/m; out.append((j+t, tuple((1-t)**2*p[k]+2*t*(1-t)*c[k]+t*t*e[k] for k in (0, 1))))
        p = e
    return out

def refit(on0, offs, on1, pts, new0, new1):
    """Least squares for the same number of control points. Level and upright tangents stay exact."""
    n = len(offs); A = np.zeros((len(pts), n)); B = np.zeros((len(pts), 2)); T = np.array([q for _, q in pts])
    for r, (u, _) in enumerate(pts):
        j = min(int(u), n-1); t = u-j; w0, w1, w2 = (1-t)**2, 2*t*(1-t), t*t
        A[r, j] += w1
        if j == 0: B[r] += w0*np.array(new0)
        else: A[r, j-1] += w0/2; A[r, j] += w0/2
        if j == n-1: B[r] += w2*np.array(new1)
        else: A[r, j] += w2/2; A[r, j+1] += w2/2
    res = np.zeros((n, 2))
    for k in (0, 1):
        fixed = {}
        if abs(offs[0][k]-on0[k]) < 1.5: fixed[0] = new0[k]
        if abs(offs[-1][k]-on1[k]) < 1.5: fixed[n-1] = new1[k]
        y = T[:, k]-B[:, k]; free = [i for i in range(n) if i not in fixed]
        for i, v in fixed.items(): y = y-A[:, i]*v; res[i, k] = v
        if free: res[free, k] = np.linalg.lstsq(A[:, free], y, rcond=None)[0]
    return res

def field(rings, n):
    """A smooth map that pushes points near the given ellipses out to superellipses."""
    def f(q):
        for cx, cy, a, b in rings:
            u, v = (q[0]-cx)/a, (q[1]-cy)/b; rho = hyp((u, v))
            d = abs(rho-1); w = 1 if d < .06 else max(0, 1-(d-.06)/.08)
            if w:
                w = w*w*(3-2*w); s = rho/((abs(u)**n+abs(v)**n)**(1/n)); s = 1+(s-1)*w
                return (cx+a*u*s, cy+b*v*s)
        return q
    return f

def bend(ct, f):
    P = ct.points; n = len(P); on = [i for i, p in enumerate(P) if p.segmentType]; jobs = []
    for a, b in zip(on, on[1:]+[on[0]+n]):
        ids = [i % n for i in range(a+1, b)]
        if not ids: continue
        o0, o1 = xy(P[a]), xy(P[b % n]); offs = [xy(P[i]) for i in ids]
        pts = [(u, f(q)) for u, q in sample(o0, offs, o1)]
        jobs.append((ids, refit(o0, offs, o1, pts, f(o0), f(o1))))
    curved = {i for a, b in zip(on, on[1:]+[on[0]+n]) if b-a > 1 for i in (a, b % n)}
    for ids, res in jobs:
        for i, q in zip(ids, res): put(P[i], q)
    for i in curved: put(P[i], f(xy(P[i])))

def full(M, R, n):
    """Fuller bowls, closer to the rounded cards of the interface."""
    for g in R.f:
        name = g.name
        if g.components or name in SKIP or name.endswith(".numr") or name.startswith(("uni00B", "uni21", "uni03")): continue
        m = M.f[name]; rings = []
        for ci, ct in enumerate(g.contours):
            x0, y0, x1, y1 = bbox(ct)
            if len(ct.points) >= 12 and all(p.segmentType != "line" for p in ct.points) and area(ct) < 0 and y1-y0 > .6*R.xh:
                X0, Y0, X1, Y1 = bbox(m.contours[ci]); a, b = (X1-X0)/2, (Y1-Y0)/2; cx, cy = (X0+X1)/2, (Y0+Y1)/2
                v = M.v*(1.04 if y1-y0 > R.xh else 1)
                rings += [(cx, cy, a, b), (cx, cy, a+v, b+M.h*1.02)]
        if name in OPEN:
            ct = max(m.contours, key=lambda c: abs(area(c))); X0, Y0, X1, Y1 = bbox(ct)
            a, b = (X1-X0)/2, (Y1-Y0)/2; cap = b > .6*M.xh; v = M.v*(1.04 if cap else 1); h = M.h*(1.05 if cap else 1)
            if name in ("e", "uni0435"): X1 = X0+2*a
            rings = [((X0+X1)/2, (Y0+Y1)/2, a, b), ((X0+X1)/2, (Y0+Y1)/2, a-v, b-h)]
        if rings:
            f = field(rings, n)
            for ct in m.contours:
                if any(p.segmentType is None for p in ct.points): bend(ct, f)
OPEN = "c uni0441 C uni0421 uni044D uni042D uni0454 uni0404 G Q e uni0435".split()

def flat_r(M):
    P = M.f["r"].contours[0].points
    assert [p.segmentType for p in P[8:12]] == ["line", None, None, "qcurve"]
    P[9:12] = [line(P[11].x, P[11].y)]

def redraw(M, R, plan, o):
    f = M.f
    if o.get("full"): full(M, R, o["full"])
    if o.get("soft"): soften(M, plan, o["soft"])
    if o.get("round_a"):
        for a, b in (("a", "a2_alt"),): swap(f, a, b)
        f["uni0430"].contours = deepcopy(f["a"].contours); f["uni0430"].width = f["a"].width
    swap(f, "l", "l_alt"); f["l"].width += 6

# ---------- characters NavKhat does not have ----------
def shifted(ct, fx, fy):
    c = deepcopy(ct)
    for p in c.points: p.x, p.y = round(fx(p.x), 1), round(fy(p.y), 1)
    return c

def span(cts): b = [bbox(c) for c in cts]; return min(x[0] for x in b), min(x[1] for x in b), max(x[2] for x in b), max(x[3] for x in b)

def add_characters(M):
    f = M.f
    def new(name, width, contours, *codes):
        g = f.newGlyph(name); g.width = round(width); g.contours = contours; g.unicodes = list(codes); return g
    def into(ct, box):
        x0, y0, x1, y1 = bbox(ct)
        return shifted(ct, lambda x: box[0]+(x-x0)*(box[2]-box[0])/(x1-x0), lambda y: box[1]+(y-y0)*(box[3]-box[1])/(y1-y0))
    # A zero with a dot in the middle, for document numbers.
    for n in ("zero", "zero.tf"):
        outer, inner = f[n].contours; x0, y0, x1, y1 = bbox(inner); cx, cy = (x0+x1)/2, (y0+y1)/2
        r = min(.60*M.v, .27*(x1-x0))
        new(n+".dot", f[n].width, [deepcopy(outer), deepcopy(inner), into(outer, (cx-r, cy-1.12*r, cx+r, cy+1.12*r))])
    new("uni2011", f["hyphen"].width, deepcopy(f["hyphen"].contours), 0x2011)
    new("uni2007", f["zero.tf"].width, [], 0x2007)
    # Raised and lowered figures share the drawings of the fraction figures.
    six = f["six.numr"]; a, b, c, d = span(six.contours)
    small = {k: f[w+".numr"].contours for k, w in zip("12345678", "one two three four five six seven eight".split())}
    small["9"] = [shifted(ct, lambda x: a+c-x, lambda y: b+d-y) for ct in six.contours]
    one = f["one.numr"].contours[0].points; sv = one[3].x-one[2].x; sh = .88*sv
    outer, inner = f["zero"].contours
    small["0"] = [into(outer, (a, b, c, d)), into(inner, (a+sv, b+sh, c-sv, d-sh))]
    ref = span(f["uni00B9"].contours); base = span(f["one.numr"].contours); k = (ref[3]-ref[1])/(base[3]-base[1]); side = .45*M.v
    names = dict(zip("0123456789", "zero one two three four five six seven eight nine".split()))
    for q, cts in small.items():
        x0, _, x1, _ = span(cts); w = (x1-x0)*k+2*side
        for low, bottom, code, name in ((0, ref[1], 0x2070, "superior"), (1, -120, 0x2080, "inferior")):
            if not low and q in "123": continue
            new(names[q]+"."+name, w, [shifted(ct, lambda x: side+(x-x0)*k, lambda y: bottom+(y-base[1])*k) for ct in cts], code+int(q))

def spaced(regular, units):
    """An optical-size master: the Regular drawings with looser or tighter spacing."""
    f = deepcopy(regular)
    for g in f:
        if g.width: g.width += units
    return f

OPTICAL = {11: 14, 48: -10}     # px size: units added to every advance; 16 px is neutral

def make(src, dst, opt=None):
    src, dst = Path(src), Path(dst); dst.mkdir(parents=True, exist_ok=True)
    fonts = {s: ufoLib2.Font.open(src/f"NavKhat-{s}.ufo", lazy=False) for s in STYLES}
    for f in fonts.values():
        M = Master(f); flat_r(M); add_characters(M)
    R = Master(deepcopy(fonts["Regular"])); plan = corners(R) if (opt or {}).get("soft") else []
    for s, f in fonts.items():
        redraw(Master(f), R, plan, opt or {})
        f.info.familyName = "Narm"
        f.save(dst/f"Narm-{s}.ufo", overwrite=True)
    ds = DesignSpaceDocument.fromfile(src/"NavKhat.designspace")
    ds.addAxisDescriptor(name="Optical size", tag="opsz", minimum=11, default=16, maximum=48)
    for x in ds.sources+ds.instances:
        x.location["Optical size"] = 16; x.familyName = "Narm"
        if x.name: x.name = x.name.replace("NavKhat", "Narm")
    for x in ds.sources: x.filename = x.filename.replace("NavKhat", "Narm"); x.path = str(dst/x.filename)
    for x in ds.instances: x.postScriptFontName = x.postScriptFontName.replace("NavKhat", "Narm")
    for px, units in OPTICAL.items():
        name = f"Size{px}"; f = spaced(fonts["Regular"], units); f.info.styleName = name
        f.save(dst/f"Narm-{name}.ufo", overwrite=True)
        ds.addSourceDescriptor(filename=f"Narm-{name}.ufo", path=str(dst/f"Narm-{name}.ufo"), name=name, familyName="Narm", styleName=name,
                               location={"Width": 100, "Weight": 400, "Optical size": px})
    for s, place in (("ExtraBold", (100, 800)), ("Condensed", (75, 400)), ("CondensedExtraBold", (75, 800))):
        name = f"{s}48"; f = deepcopy(fonts[s]); f.info.styleName = name; f.save(dst/f"Narm-{name}.ufo", overwrite=True)
        ds.addSourceDescriptor(filename=f"Narm-{name}.ufo", path=str(dst/f"Narm-{name}.ufo"), name=name, familyName="Narm", styleName=name,
                               location={"Width": place[0], "Weight": place[1], "Optical size": 48})
    ds.write(dst/"Narm.designspace")

