"""iPhone 18 Pro and MacBook Pro 14, built from Apple's published sizes. One unit is 100 mm; the front faces +Z, the top is +Y."""
import math, os, bpy, numpy as np
from mathutils import Vector as V
from lib import *
PT = .001642  # one iOS point on this phone, in units
def ccorner(r):  # Apple's continuous corner, from the top edge round to the right edge, corner at the origin
    e, a, b, c1, c2, d1, d2 = 1.528665, 1.08849296, .86840694, .63149379, .07491139, .37282383, .16905956
    return [((-e, 0), (-a, 0), (-b, 0), (-c1, c2)), ((-c1, c2), (-d1, d2), (-d2, d1), (-c2, c1)), ((-c2, c1), (0, b), (0, a), (0, e))]
def outline(w, h, r, m=12, square_bottom=0):  # closed loop of points, same count for any size
    q = []
    for p in ccorner(r):
        t = np.linspace(0, 1, m, endpoint=False)[:, None]; p = [np.array(k) * r for k in p]; q.append((1 - t) ** 3 * p[0] + 3 * t * (1 - t) ** 2 * p[1] + 3 * t * t * (1 - t) * p[2] + t ** 3 * p[3])
    q.append(np.array([[0, 1.528665 * r]])); c = np.concatenate(q); tr = np.stack([w / 2 + c[:, 0], h / 2 - c[:, 1]], 1); br = np.stack([tr[::-1, 0], -tr[::-1, 1]], 1)
    if square_bottom: k = np.linspace(0, 1, len(br))[:, None]; s = square_bottom; br = np.stack([w / 2 - s * (1 - np.cos(k[:, 0] * math.pi / 2)), -h / 2 + s * (1 - np.sin(k[:, 0] * math.pi / 2))], 1)
    bl = br[::-1] * [-1, 1]; tl = tr[::-1] * [-1, 1]; return np.concatenate([tr, br, bl, tl])[::-1]  # counter-clockwise from the front
def loft(rings, name, mat, parent=None, caps=(False, True), angle=35):  # rings: (loop xy, z)
    n = len(rings[0][0]); v = np.concatenate([np.column_stack([l, np.full(n, z)]) for l, z in rings]); f = []; i = np.arange(n)
    for k in range(len(rings) - 1): a = k * n; f += np.stack([a + i, a + (i + 1) % n, a + n + (i + 1) % n, a + n + i], 1).tolist()
    if caps[0]: f.append(list(range(n))[::-1])
    if caps[1]: f.append([(len(rings) - 1) * n + k for k in range(n)])
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f); me.update(); smooth(me, angle); me.materials.append(mat); return link(bpy.data.objects.new(name, me), parent)
def face(loop, z, name, mat, size, parent=None):  # flat sheet with uv over size (w, h), centred
    n = len(loop); me = bpy.data.meshes.new(name); me.from_pydata(np.column_stack([loop, np.full(n, z)]).tolist(), [], [list(range(n))]); uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', (loop / np.array(size) + .5).ravel()); me.materials.append(mat); return link(bpy.data.objects.new(name, me), parent)
def stadium(L, W):  # long axis X
    r = W / 2; k = r * .5523; a = L / 2 - r
    return [[[(a - 1e-4, -r), (a, -r), (a + k, -r)], [(a + r, -k), (a + r, 0), (a + r, k)], [(a + k, r), (a, r), (a - 1e-4, r)], [(-a + 1e-4, r), (-a, r), (-a - k, r)], [(-a - r, k), (-a - r, 0), (-a - r, -k)], [(-a - k, -r), (-a, -r), (-a + 1e-4, -r)]]]
def anodized(tone=(.56, .545, .525), rough=.30): m = Mat('anodized'); v = m.obj(); f = m.noise(v, 900, 3, .7); g = m.noise(v, 40, 4); return m.pbr(Base_Color=tone, Metallic=1.0, Roughness=m.map(m('ShaderNodeMath', 0, dict(operation='ADD'), i0=m.math('MULTIPLY', f, .7), i1=m.math('MULTIPLY', g, .3)), .3, .7, rough - .06, rough + .07), Normal=m.bump(f, .00012, .5))
def blackglass(rough=.025): m = Mat('glass'); v = m.obj(); s = m.noise(v, 3.0, 5, .6, .4); return m.pbr(Base_Color=(.0022, .0022, .0024), Roughness=m.map(s, .4, .75, rough, rough + .025), Specular_IOR_Level=.5, IOR=1.5)
def display(src, power=1.25, frames=None, start=0, alpha=None, begin=0):  # what the page looks like, under the same glass
    m = Mat('display'); im = bpy.data.images.load(os.path.join(DATA, 'screens', src), check_existing=True); n = m('ShaderNodeTexImage', None, dict(image=im, interpolation='Cubic', extension='EXTEND'), Vector=m('ShaderNodeTexCoord', 2))
    if frames: im.source = 'SEQUENCE'; u = n.image_user; u.frame_duration = frames; u.frame_start = begin; u.frame_offset = start; u.use_auto_refresh = True
    mt = m.pbr(Base_Color=(.0022, .0022, .0024), Roughness=.028, IOR=1.5, Emission_Color=n.outputs[0], Emission_Strength=power); return mt
def iphone(screen, rail=None, parent=None):
    root = empty('iphone', parent=parent); w, h, d = .719, 1.4925, .0875; R = 80 * PT; rail = rail or anodized(); L = lambda i, r=None: outline(w - 2 * i, h - 2 * i, max(.004, (r or R) - i)); f, b = .0125, .0165; rg = [(L(.0112), d / 2 - .0022), (L(.0112), d / 2 - .0006), (L(.0104), d / 2)]
    rg += [(L(f * (1 - math.sin(a))), d / 2 - f * (1 - math.cos(a))) for a in np.linspace(.12, math.pi / 2, 9)]; rg += [(L(b * (1 - math.cos(a))), -d / 2 + b * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2 - .1, 9)]; loft(rg[::-1], 'rail', rail, root, (True, False), 50)
    gasket = Mat('gasket').pbr(Base_Color=(.004, .004, .004), Roughness=.6); face(L(.0108), d / 2 - .0020, 'gasket', gasket, (w, h), root); gl = blackglass(); e = .0050; t = d / 2 + .0006; loft([(L(.0126 + e * (1 - math.cos(a))), t - e * .72 * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, 8)], 'glass', gl, root, (False, True), 60)
    face(outline(402 * PT, 874 * PT, 62 * PT), t + .00003, 'screen', screen, (402 * PT, 874 * PT), root)
    # island and camera
    iw, ih, iy = 126 * PT, 37.33 * PT, (437 - 11 - 37.33 / 2) * PT; isl = solid(stadium(iw, ih), 'island', .00006, .00001, blackglass(.03), 24, 1, root); isl.location = (0, iy, t + .00006); lx = iw / 2 - ih / 2; ring = lambda r: np.array([(r * math.cos(a), r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 64, endpoint=False)])
    lens = Mat('lens'); fr = lens('ShaderNodeLayerWeight', 1, Blend=.35); lens.pbr(Base_Color=lens.mix(fr, (.004, .006, .022), (.030, .010, .050)), Roughness=.04, Coat_Weight=1.0, Coat_Roughness=.01, Specular_Tint=(.55, .6, 1, 1)); dark = Mat('barrel').pbr(Base_Color=(.0010, .0010, .0012), Roughness=.32)
    for r0, z, mt in ((.0165, .00012, dark), (.0112, .00016, lens.m), (.0046, .00020, Mat('pupil').pbr(Base_Color=(.0005, .0005, .0007), Roughness=.015))): q = face(ring(r0), t + z, 'cam', mt, (1, 1), root); q.location = (lx, iy, 0)
    for side, top, ln in ((-1, 160, 34), (-1, 221, 64), (-1, 300, 64), (1, 262, 101)):  # buttons with their gap
        y = h / 2 - (top + ln / 2) * PT; rot = (math.pi / 2, 0, side * math.pi / 2)
        for wd, dep, mt, nm in ((.0305, .0016, gasket, 'gap'), (.0270, .0110, rail, 'button')): o = solid(stadium(ln * PT + (wd - .027), wd), nm, dep, .0004 if nm == 'gap' else .0032, mt, 10, 5, root); o.rotation_mode = 'XYZ'; o.matrix_local = Matrix.Translation((side * w / 2, y, 0)) @ Matrix.Rotation(side * math.pi / 2, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'Z')
    return root

def macbook(screen, D, open_deg, parent=None):  # y up is away from the viewer, z up; the hinge is the back edge. open_deg(t)
    root = empty('mac', parent=parent); W, H, r = 3.126, 2.212, .115; al = anodized((.052, .052, .055), .34); O = lambda i, rr=None: outline(W - 2 * i, H - 2 * i, max(.02, (rr or r) - i)); T = .115; e = .018; key = Mat('key').pbr(Base_Color=(.008, .008, .0085), Roughness=.52); well = Mat('well').pbr(Base_Color=(.004, .004, .0042), Roughness=.6)
    rg = [(O(.055), -T), (O(.022), -T + .012), (O(.004), -T + .040), (O(0), -T + .058)] + [(O(e * (1 - math.cos(a))), -e * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, 7)]; loft(rg, 'base', al, root, (True, True), 40)
    ky = .37; kw, kh, u = 2.79, 1.115, .1905; face(outline(kw, kh, .035, 6), .0004, 'well', well, (kw, kh), root).location = (0, ky, 0)
    rows = [[1.5] + [1] * 13, [1] * 13 + [1.5], [1.5] + [1] * 13, [1.75] + [1] * 11 + [1.75], [2.25] + [1] * 10 + [2.25], [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1]]; x0, y0 = -14.5 * u / 2, ky + 3 * u * .955; vy = u * .955
    for j, row in enumerate(rows):
        x = x0
        for w in row: cx, cy = x + w * u / 2, y0 - (j + .5) * vy; x += w * u; k = outline(w * u - .024, vy - .024, .016, 5); q = loft([(k, .0004), (k, .0085), (outline(w * u - .030, vy - .030, .014, 5), .0110)], 'key', key, root, (False, True), 40); q.location = (cx, cy, 0)
    lg = Mat('legend'); im = bpy.data.images.load(os.path.join(DATA, 'screens', 'keys.png'), check_existing=True); tx = lg('ShaderNodeTexImage', None, dict(image=im), Vector=lg('ShaderNodeTexCoord', 2)); tr = lg('ShaderNodeBsdfTransparent', 0); em = lg('ShaderNodeEmission', 0, Color=(1, .97, .93), Strength=.50); mx = lg('ShaderNodeMixShader', None); lg.t.links.new(tx.outputs[0], mx.inputs[0]); lg.t.links.new(tr, mx.inputs[1]); lg.t.links.new(em, mx.inputs[2]); lg.t.links.new(mx.outputs[0], lg.out.inputs[0])
    q = face(np.array([(-14.5 * u / 2, -3 * vy), (14.5 * u / 2, -3 * vy), (14.5 * u / 2, 3 * vy), (-14.5 * u / 2, 3 * vy)]), .0114, 'legends', lg.m, (14.5 * u, 6 * vy), root); q.location = (0, ky, 0); q.visible_shadow = False
    tp = loft([(outline(1.30, .81, .035, 6), .0003), (outline(1.296, .806, .033, 6), .0012)], 'pad', anodized((.056, .056, .059), .30), root, (False, True)); tp.location = (0, -.62, 0); face(outline(1.306, .816, .038, 6), .0002, 'padgap', well, (1, 1), root).location = (0, -.62, 0)
    hy = H / 2 - .035; hin = empty('hinge', (0, hy, .012), root); lid = empty('lid', (0, -hy, 0), hin); bake(hin, 'rotation_euler', lambda t: -math.radians(open_deg(t)), D, 0); TL = .040  # the lid's inner face looks down when shut
    n = 7; loft([(O(e * .8 * (1 - math.cos(a))), .0015 + e * .3 * (1 - math.sin(a))) for a in np.linspace(math.pi / 2, 0, 4)] + [(O(e * (1 - math.cos(a))), TL - e * (1 - math.sin(a))) for a in np.linspace(0, math.pi / 2, n)], 'lid', al, lid, (True, True), 40)
    gl = blackglass(.03); g = face(outline(W - .030, H - .030, r - .012), 0, 'bezel', gl, (W, H)); g.parent = lid; g.matrix_local = Matrix.Translation((0, 0, .0010)) @ Matrix.Rotation(math.pi, 4, 'X') @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(math.pi, 4, 'Z')
    sw, sh = 3.024, 1.964; sc = face(outline(sw, sh, .062, 12, .004), 0, 'display', screen, (sw, sh)); sc.parent = lid; cy = -(H / 2 - .046 - sh / 2); sc.matrix_local = Matrix.Translation((0, cy, .0006)) @ Matrix.Rotation(math.pi, 4, 'X')
    pt = sw / 1512; nt = loft([(outline(185 * pt, 64 * pt, 9 * pt), 0), (outline(185 * pt, 64 * pt, 9 * pt), .00002)], 'notch', blackglass(.03), lid, (False, True)); nt.matrix_local = Matrix.Translation((0, cy - sh / 2, .0002)) @ Matrix.Rotation(math.pi, 4, 'X'); cam = face(np.array([(.011 * math.cos(a), .011 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]), 0, 'cam', Mat('c').pbr(Base_Color=(.004, .006, .02), Roughness=.04, Coat_Weight=1.0), (1, 1), lid); cam.matrix_local = Matrix.Translation((0, cy - sh / 2 + 15 * pt, .0001)) @ Matrix.Rotation(math.pi, 4, 'X')
    return root, hin
