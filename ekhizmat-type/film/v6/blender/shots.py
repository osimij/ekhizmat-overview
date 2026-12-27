"""Every shot of the film. A shot builds its own scene and returns its length in seconds."""
import math, numpy as np, bpy
from mathutils import Vector
from lib import *
from device import *
S = {}
def shot(name, dur):
    def d(f): S[name] = (f, dur); return f
    return d
def build(name, w, h, spp): f, dur = S[name]; start(dur, w, h, spp); f(dur); unmirror(); return dur
V = Vector
def cyc(mat, w=40, back=6, r=3.0, front=14, high=16):  # floor that curves up into a wall
    P = [(-front, 0)] + [(back - r + r * math.sin(a), r - r * math.cos(a)) for a in np.linspace(0, math.pi / 2, 40)] + [(back, high)]; me = bpy.data.meshes.new('cyc'); v = [(x, y, z) for y, z in P for x in (-w / 2, w / 2)]
    me.from_pydata(v, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(P) - 1)]); me.shade_smooth(); me.materials.append(mat); return link(bpy.data.objects.new('cyc', me))
def sun(D, frm, look, power, angle=1.2, color=(1, .955, .89), move=None, dim=None, size=None):  # hard, distant key
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = power; L.angle = math.radians(angle); L.color = color; o = link(bpy.data.objects.new('sun', L)); d = lambda t: (V(look) - V(move(t) if move else frm)).to_track_quat('-Z', 'Y').to_euler(); o.rotation_euler = d(0)
    if move: bake(o, 'rotation_euler', d, D)
    if dim: bake(L, 'energy', lambda t: power * dim(t), D)
    return o
# ------------------------------------------------------------------ 01 the line is typed
TYPE = G['type']; BEAT = [8, 12, 14, 18, 22, 26, 28, 32, 34, 38, 42, 44, 48, 52, 54, 58]  # frame each character lands on
def typed(T, mat, beats, depth=.17, rise=.24):
    for i, (c, x) in enumerate(zip(T['glyphs'], T['at'])):
        if not c: continue
        o = solid(c, f'c{i}', depth, .010, mat); t0 = beats[i] / FPS
        bake(o, 'location', lambda t, t0=t0: -rise + (rise + depth * .32) * spring(t - t0 + .02, 3.4, 13), 3.5, 2)
        bake(o, 'rotation_euler', lambda t, t0=t0, s=(-1) ** i: .05 * s * ring(t - t0, 4, 10), 3.5, 1)
def caretx(T, beats, t, gap=.10):
    x = -.06
    for i, b in enumerate(beats): nx = (T['at'][i + 1] if i + 1 < len(T['at']) else T['adv']) + .02; x += (nx - x) * spring(t - b / FPS + .015, 5.5, 26)
    return x + gap
@shot('open', 3.5)
def _(D):
    A = TYPE['adv']; mid = A / 2; cx = lambda t: caretx(TYPE, BEAT, t)
    plane(60, 60, table(rough=.13), (mid, 0, 0)); typed(TYPE, porcelain(rough=.34), BEAT)
    red = lacquer(RED, .3, 1.0); c = bar((-.045, -.17, .045, .86), 'caret', .20, .012, red); c.location = (0, 0, .05); bake(c, 'location', cx, D, 0); bakeglow(red, lambda t: 3.2 * (.0 if t < .06 else 1) * (1 + .5 * sum(ring(t - b / FPS, 2, 14) for b in BEAT)) * (1 + 2.2 * ramp(t, 3.1, 3.5)), D)
    pt = bpy.data.lights.new('spill', 'AREA'); pt.shape = 'RECTANGLE'; pt.size, pt.size_y = .09, 1.0; pt.energy = 16; pt.color = (1, .035, .045); sp = link(bpy.data.objects.new('spill', pt)); sp.visible_camera = False; sp.visible_glossy = False; sp.rotation_euler = (0, math.radians(78), 0); sp.location = (0, .35, .20); bake(sp, 'location', lambda t: cx(t) - .06, D, 0)
    strip((mid, 4.6, 2.6), (mid, 0, 0), 13, .5, 900, dim=lambda t: (.45 + .55 * io_soft(ramp(t, .1, 1.0))) * (1 - .97 * io_soft(ramp(t, 1.65, 2.3)))); strip((-3.6, 1.6, 1.5), (1.5, 0, 0), .5, 3, 260, dim=lambda t: 1 - .9 * ramp(t, 1.5, 2.3)); strip((mid + 9, -2.6, 2.6), (mid, 0, 0), .6, 4, 420, nofloor=True)
    strip((mid - 5, -2.4, 6.5), (mid, .3, 0), 1.6, 5, 2000, nofloor=True, dim=lambda t: .12 + .88 * io_soft(ramp(t, 1.6, 2.5)), move=lambda t: (lerp(mid - 9, mid + 2, ramp(t, 1.5, 3.4)), -2.4, 6.5))
    f = lambda t: lerp(cx(max(0, t - .10)), cx(t), .5) if t < 1.75 else cx(1.75) + (t - 1.75) * 3
    tr = lambda t: V((f(t), 0, 0)) + V(path([(0, (-1.55, -1.10, .50)), (1.75, (-2.35, -1.75, 1.25), bez(.4, .1, .7, 1))])(t)); tl = lambda t: V((f(t) - .42, .30, .10))
    hi, hl = V((mid + .10, .22, 13.6)), V((mid + .10, .335, 0)); k1 = lambda t: bez(.55, 0, .12, 1)(ramp(t, 1.62, 2.72)); k2 = lambda t: bez(.8, 0, .6, .9)(ramp(t, 3.02, 3.5)); end, el = V((A + .125, .34, .56)), V((A + .125, .345, .1))
    p = lambda t: tr(t).lerp(hi - V((0, 0, 1.0 * ramp(t, 2.0, 3.3))), k1(t)).lerp(end, k2(t)); l = lambda t: tl(t).lerp(hl, k1(t)).lerp(el, bez(.45, 0, .5, 1)(ramp(t, 3.0, 3.5)))
    camera(D, p, l, lambda t: lerp(lerp(36, 40, k1(t)), 46, k2(t)), lambda t: lerp(.42, 1.0, k1(t)), lambda t: V((cx(t) - .40, .12, .16)).lerp(V((mid, .3, .2)), k1(t)) if t < 3.02 else l(t).lerp(V((A, .3, .2)), .5), shake=.006, up=lambda t: (0, k1(t), 1.0001 - k1(t)))
    dust(D, ((-1, -1, .05), (A + 1, 2, 1.6)), 160)
# ------------------------------------------------------------------ 02–07 six letters, one line each
def letter(L, mat, linemat, depth=.22, bevel=.012, centre=True):
    d = G['six'][L]; r = d['line']; box = np.array([p[1] for c in d['base'] for p in c]); x = (box[:, 0].min() + box[:, 0].max()) / 2; y = (min(0, r[1]) + max(.707, r[3])) / 2; root = empty(L); off = empty(L + 'o', (-x, -y, 0) if centre else (0, 0, 0), root)
    b = solid(d['base'], L + 'base', depth, bevel, mat, 24, 6, off); mx, my = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2; piv = empty(L + 'piv', (mx, my, 0), off); k = bar((r[0] - mx, r[1] - my, r[2] - mx, r[3] - my), L + 'line', depth * 1.02, bevel, linemat, piv); return root, b, piv, V((mx - x, my - y, 0))
def stand(o, x=0, y=0, z=0, yaw=0): o.rotation_euler = (math.pi / 2, 0, yaw); o.location = (x, y, z)
def flash(mat, D, at, base=.10, peak=5): bakeglow(mat, lambda t: base + (peak * math.exp(-9 * (t - at)) if t >= at else 0), D)
@shot('Q', 2.0)
def _(D):  # porcelain. The line slams in from the right and stops dead.
    red = lacquer(RED, .2, 1.0); hit = 1.0; root, b, piv, m = letter('Қ', porcelain(rough=.26), red, .30, .014); stand(root, 0, 0, .435); flash(red, D, hit, .05, 2.2)
    plane(40, 40, table(rough=.10)); x0 = piv.location.x; u = lambda t: 1 - bez(.7, 0, .9, .6)(ramp(t, hit - .20, hit)); bake(piv, 'location', lambda t: x0 + 5.5 * u(t) + (-.030 * ring(t - hit, 9, 15)), D, 0)
    bake(root, 'location', lambda t: -.020 * ring(t - hit, 9, 13), D, 0); bake(root, 'rotation_euler', lambda t: .016 * ring(t - hit, 7, 9), D, 1)
    strip((-2.4, 1.5, 1.2), (0, 0, .45), .3, 2.6, 420, dim=lambda t: io_soft(ramp(t, -.1, .4))); strip((2.6, 1.2, 1.0), (0, 0, .4), .24, 2.6, 330, dim=lambda t: .18 + .82 * ramp(t, hit, hit + .07))
    strip((-3.4, -1.1, 1.9), (0, 0, .4), .7, 2.6, 470, move=lambda t: (lerp(-3.8, -1.5, io_soft(ramp(t, .1, 1.9))), -1.3, 1.9), dim=lambda t: .30 + .70 * io_soft(ramp(t, .1, .95))); strip((0, .6, 3.6), (0, 0, .4), 2.6, .5, 170)
    p = path([(0, (-.80, -1.30, .20)), (hit, (-.15, -1.75, .24), bez(.3, .1, .6, 1)), (2.0, (.78, -3.25, .52), bez(.14, .62, .62, .94))]); l = path([(0, (-.12, 0, .52)), (hit, (.10, 0, .33), bez(.3, .1, .6, 1)), (2.0, (.06, 0, .42), bez(.14, .62, .5, 1))]); kick = lambda t: .022 * ring(t - hit, 8, 12)
    camera(D, lambda t: V(p(t)) + V((kick(t), 0, kick(t) * .6)), l, path([(0, 55), (hit, 50), (2, 58)]), .32, lambda t: (0, -.15, .4), shake=.004); dust(D, ((-1.5, -1.2, .02), (1.5, 1, 1.5)), 140)
@shot('F', 1.0)
def _(D):  # steel. The line passes the lens and goes through the stem like a bolt.
    red = lacquer(RED, .22, 1.0); hit = 10 / 24; root, b, piv, m = letter('Ғ', steel(), red, .30, .012); stand(root, 0, 0, .354); flash(red, D, hit, .05, 2.4); plane(40, 40, table(rough=.14)); x0 = piv.location.x
    bake(piv, 'location', lambda t: x0 - 6.5 * (1 - ramp(t, hit - .17, hit) ** 1.5) + .05 * ring(t - hit, 8, 13), D, 0); bake(root, 'location', lambda t: .030 * ring(t - hit, 8, 11), D, 0); bake(root, 'rotation_euler', lambda t: .020 * ring(t - hit, 6, 8), D, 1)
    strip((-1.6, 2.2, 1.7), (0, 0, .35), 2.8, .16, 300); strip((3.0, -.2, 1.0), (0, 0, .35), .35, 3.0, 520, nofloor=True, dim=lambda t: .35 + .65 * ramp(t, hit, hit + .06)); strip((-2.2, -1.9, 2.9), (0, 0, .4), 3.2, .3, 900, move=lambda t: (-2.2, -2.2, lerp(.4, 3.6, ramp(t, 0, 1.0))))
    p = path([(0, (-1.72, -1.02, .30)), (hit, (-1.42, -1.16, .33), bez(.3, .2, .6, 1)), (1.0, (-.62, -1.95, .62), bez(.12, .7, .3, 1))]); l = path([(0, (-.1, 0, .45)), (hit, (-.02, 0, .37)), (1.0, (0, 0, .345))])
    camera(D, lambda t: V(p(t)) + V((.03 * ring(t - hit, 9, 12), 0, .02 * ring(t - hit, 7, 10))), l, path([(0, 26), (hit, 27), (1, 40)]), .36, lambda t: (-.12, -.15, .36), roll=lambda t: lerp(.10, 0, io_soft(ramp(t, 0, 1))), shake=.004); dust(D, ((-1.8, -1.2, .05), (1.5, .8, 1.3)), 160, drift=(.35, 0, .05))
@shot('J', 1.0)
def _(D):  # travertine in hard sun. The line rises out of the floor and clicks home.
    red = lacquer(RED, .3, 1.0, coat=.6); flash(red, D, .5, .0, .5); st = stone(); root, b, piv, m = letter('Ҷ', st, red, .34, .010); hit = .46; base = .62; cyc(stone((.66, .615, .55)), back=5)
    bake(root, 'location', lambda t: base + .035 * math.sin(t * 2.2) + .045 * ring(t - hit, 5, 8), D, 2); root.rotation_euler = (math.pi / 2, 0, 0); bake(root, 'rotation_euler', lambda t: lerp(-.42, .20, io_soft(ramp(t, 0, 1.05))), D, 2)
    y0 = piv.location.y; bake(piv, 'location', lambda t: y0 - 1.15 * (1 - bez(.5, 0, .75, .9)(ramp(t, .12, hit))) + .012 * ring(t - hit, 9, 12), D, 1)
    sun(D, (-3, -2, 2.4), (0, 0, 0), 6.2, .8, move=lambda t: (lerp(-4.2, -2.1, t), -2.0, lerp(1.9, 2.7, t))); strip((3, -2, 2.5), (0, 0, .5), 2.5, 2.5, 26, (.86, .92, 1))
    blk = plane(14, 7, Mat('flag').pbr(Base_Color=(.02, .02, .02))); blk.name = 'flag'; blk.visible_camera = blk.visible_glossy = blk.visible_diffuse = False; blk.rotation_euler = (math.pi / 2, .42, 0); bake(blk, 'location', lambda t: (lerp(-9.5, -2.2, bez(.2, .3, .4, 1)(t)), 2.2, 5.2), D)
    p = path([(0, (1.15, -1.75, .10)), (1.0, (.10, -2.35, .34), bez(.2, .45, .35, 1))]); l = path([(0, (.02, 0, .60)), (1.0, (-.02, 0, .67), bez(.2, .45, .35, 1))])
    camera(D, p, l, path([(0, 32), (1, 38)]), .5, lambda t: (0, -.17, .5), shake=.004); dust(D, ((-1.8, -1.2, .05), (1.5, .8, 1.8)), 120)
@shot('U', 1.0)
def _(D):  # raw plaster from above. The line falls past the lens, bounces, stays.
    red = lacquer(RED, .32, 1.0, coat=.5); flash(red, D, .4, 0, .4); pl = plaster(); root, b, piv, m = letter('Ӯ', pl, red, .24, .012); root.location = (0, 0, .12); plane(40, 40, plaster((.30, .280, .250))); hit = .375
    def z(t): return 3.6 * (1 - (max(t, 0) / hit) ** 1.8) if t < hit else .34 * max(0, 1 - ((t - hit - .115) / .115) ** 2) if t < hit + .23 else .05 * max(0, 1 - ((t - hit - .275) / .045) ** 2) if t < hit + .32 else 0
    bake(piv, 'location', z, D, 2); bake(piv, 'rotation_euler', lambda t: .9 * (1 - ramp(t, 0, hit)) + .22 * ring(t - hit, 2.2, 11), D, 0); bake(piv, 'rotation_euler', lambda t: -.5 * (1 - ramp(t, 0, hit)) - .10 * ring(t - hit, 3, 9), D, 1); bake(piv, 'rotation_euler', lambda t: 1.5 * (1 - out_soft(ramp(t, 0, hit + .3))), D, 2)
    sun(D, (-3, 2, 1.7), (0, 0, 0), 6.4, .7, move=lambda t: (-3.2, lerp(2.6, 1.4, t), 1.55)); strip((2, -3, 4), (0, 0, 0), 3, 3, 55, (.86, .92, 1))
    p = path([(0, (.50, -.90, 2.15)), (1.0, (.10, -.44, 2.42), bez(.2, .45, .35, 1))]); l = path([(0, (.02, .02, .1)), (1.0, (.05, .05, .1))]); camera(D, p, l, 42, .55, lambda t: (0, 0, .24), roll=lambda t: lerp(-.34, 0, bez(.2, .45, .35, 1)(t)), shake=.004); dust(D, ((-1.2, -1, .2), (1.2, 1, 1.8)), 90)
@shot('H', .75)
def _(D):  # frosted glass over a red light. The line spins into place.
    red = lacquer(RED, .2, 1.0); hit = .36; root, b, piv, m = letter('Ҳ', frost((.98, .97, .96), .30, .86), red, .34, .022); stand(root, 0, 0, .435); flash(red, D, hit, 2.6, 5.0); plane(40, 40, table(rough=.10)); u = lambda t: bez(.3, 0, .3, 1)(ramp(t, 0, hit)); m0 = piv.location.copy()
    bake(piv, 'location', lambda t: m0.x + 1.3 * (1 - u(t)), D, 0); bake(piv, 'location', lambda t: m0.y + .5 * (1 - u(t)), D, 1); bake(piv, 'location', lambda t: 1.5 * (1 - u(t)), D, 2); bake(piv, 'rotation_euler', lambda t: 7.5 * (1 - u(t)) + .10 * ring(t - hit, 5, 10), D, 2); bake(piv, 'rotation_euler', lambda t: 4 * (1 - u(t)), D, 0)
    strip((-2.0, 1.0, 1.2), (0, 0, .4), .22, 2.6, 300, nofloor=True); strip((2.2, 1.0, 1.0), (0, 0, .4), .22, 2.6, 300, nofloor=True, dim=lambda t: .3 + .7 * ramp(t, hit, hit + .1)); strip((0, .4, 3.0), (0, 0, .4), 1.6, .3, 120, nofloor=True)
    lamp = bpy.data.lights.new('in', 'POINT'); lamp.shadow_soft_size = .16; lamp.color = (1, .02, .035); lo = link(bpy.data.objects.new('in', lamp), piv); lo.location = (-.20, .30, .02); lo.visible_glossy = lo.visible_transmission = False; bake(lamp, 'energy', lambda t: 26 * (t >= hit) * (.45 + 1.2 * math.exp(-7 * max(0, t - hit))), D)
    p = path([(0, (-1.55, -1.75, .34)), (.75, (.42, -2.35, .44), bez(.2, .5, .35, 1))]); camera(D, p, lambda t: (0, 0, .43), 46, .34, lambda t: (0, -.17, .42), shake=.004); dust(D, ((-1.5, -1.2, .02), (1.5, 1, 1.5)), 100)
@shot('I', .75)
def _(D):  # black lacquer in a red room. The line flies over the camera and lands.
    red = lacquer(RED, .2, 1.0); hit = .34; bl = lacquer((.006, .0055, .0055), .12); root, b, piv, m = letter('Ӣ', bl, lacquer(BONE, .25), .32, .022); stand(root, 0, 0, .354); cyc(plaster((.52, .003, .010)), back=4.2, r=2.4); u = lambda t: bez(.35, 0, .55, .9)(ramp(t, 0, hit)); m0 = piv.location.copy()
    bake(piv, 'location', lambda t: m0.y + .85 * math.sin(math.pi * u(t)) * (1 - u(t)) + .5 * (1 - u(t)) - .012 * ring(t - hit, 9, 12), D, 1); bake(piv, 'location', lambda t: 4.2 * (1 - u(t)), D, 2); bake(piv, 'rotation_euler', lambda t: -2.6 * (1 - u(t)), D, 0); bake(root, 'location', lambda t: .354 - .018 * max(0, ring(t - hit, 7, 12)), D, 2)
    strip((-2.2, -2.4, 3.4), (0, 0, .3), 1.4, 1.4, 270); strip((2.4, -.5, 1.2), (0, 0, .4), .35, 2.4, 260); strip((-2.6, .8, 1.0), (0, 0, .4), .3, 2.4, 260); strip((0, 1.6, 5), (0, 3, 1), 5, 2, 150)
    p = path([(0, (.25, -1.60, .22)), (.75, (-.12, -2.75, .46), bez(.2, .5, .35, 1))]); camera(D, p, path([(0, (.05, 0, .52)), (.75, (0, 0, .44))]), path([(0, 30), (.75, 46)]), .42, lambda t: (0, -.16, .4), shake=.004)
@shot('row', 2.0)
def _(D):  # the six together. A light runs along them and wakes each line.
    plane(80, 40, table(rough=.10)); pb = porcelain(rough=.28); x = 0; X = []
    for i, L in enumerate('ҚҒҶӮҲӢ'):
        red = lacquer(RED, .22, 1.0); d = G['six'][L]; root, b, piv, m = letter(L, pb, red, .26, .013, False); stand(root, x, 0, .157); X.append(x + d['adv'] / 2); at = .22 + i * 4 / 24; flash(red, D, at, .10, 2.6); bake(root, 'location', lambda t, at=at: .157 + .040 * max(0, ring(t - at, 3.2, 9)), D, 2); x += d['adv'] + .10
    mid = (X[0] + X[-1]) / 2; sweep = lambda t: lerp(X[0] - 1.2, X[-1] + 1.6, ramp(t, .1, 1.25))
    strip((0, -1.5, 1.7), (0, 0, .4), .5, 1.6, 240, move=lambda t: (sweep(t) - .7, -1.5, 1.7), aim=lambda t: (sweep(t), 0, .4), dur=D); strip((0, 1.6, 1.4), (0, 0, .4), .4, 1.6, 240, move=lambda t: (sweep(t) + .6, 1.6, 1.3), aim=lambda t: (sweep(t), 0, .4), dur=D)
    strip((mid, 2.6, 1.6), (mid, 0, .3), 7, .25, 330, nofloor=True, dim=lambda t: .25 + .75 * io_soft(ramp(t, .5, 1.5))); strip((mid - 3.4, -4.4, 3.2), (mid - .4, 0, .4), 5, 1.6, 1250, nofloor=True, dim=lambda t: io_soft(ramp(t, .85, 1.6)))
    p = path([(0, (X[0] - .9, -1.10, .28)), (.9, (X[2] + .4, -1.75, .36), bez(.3, .2, .7, .8)), (2.0, (mid + .25, -7.7, .80), bez(.16, .5, .62, .94))]); l = path([(0, (X[0] + .25, 0, .42)), (.9, (X[3], 0, .40), bez(.3, .2, .7, .8)), (2.0, (mid, 0, .42), bez(.16, .5, .5, 1))])
    camera(D, p, l, path([(0, 32), (.9, 34), (2.0, 50)]), path([(0, .3), (.9, .36), (2.0, .7)]), lambda t: (l(t)[0], -.13, .4), shake=.005); dust(D, ((X[0] - 1, -1.5, .02), (X[-1] + 1, 1, 1.6)), 200)
# ------------------------------------------------------------------ 09–11 one word, one string: the variable font
def words():  # normalise: list of glyph contour arrays per master
    R = {}
    for k, v in G['var']['m'].items(): g = v['glyphs']; R[k] = ([[np.array(c) for c in gl] for gl in g], np.array(v['at']), v['adv'])
    return R
W9 = words()
def style(i, wg, wd):  # glyph i in a style, at its own origin, plus advance table
    W, D_ = (300, 400, 800), (75, 100, 125); wg, wd = clamp(wg, 285, 835), clamp(wd, 71, 130); a = 0 if wg < 400 else 1; b = 0 if wd < 100 else 1; u = (wg - W[a]) / (W[a + 1] - W[a]); v = (wd - D_[b]) / (D_[b + 1] - D_[b]); out = None; x = 0; adv = 0
    for p, q, w in ((0, 0, (1 - u) * (1 - v)), (1, 0, u * (1 - v)), (0, 1, (1 - u) * v), (1, 1, u * v)):
        g, at, ad = W9[f'{W[a + p]},{D_[b + q]}']; e = list(at) + [ad]; c = [w * (k - np.array([at[i], 0])) for k in g[i]]; out = c if out is None else [m + n for m, n in zip(out, c)]; adv += w * (e[i + 1] - e[i])
    return out, adv
def steps(keys, f=3.6, d=12.0):  # value that springs from one number to the next
    def g(t):
        v = keys[0][1]; r = v
        for (ta, a), (tb, b) in zip(keys, keys[1:]): r += (b - a) * spring(t - tb, f, d)
        return r
    return g
def word(D, wg, wd, mat, depth=.26, bevel=.011, lag=.030, parent=None):  # «хат», each letter a beat behind the last, always centred
    O = []; st = {}
    def layout(t):
        k = round(t * 96)
        if k not in st: a = [style(i, wg(t - lag * i), wd(t - lag * i))[1] for i in range(3)]; X = np.cumsum([0] + a); st[k] = X[:3] - X[3] / 2
        return st[k]
    for i in range(3): O.append(morph(lambda t, i=i: [(c + np.array([layout(t)[i], 0])).tolist() for c in style(i, wg(t - lag * i), wd(t - lag * i))[0]], D, f'w{i}', depth, bevel, mat, parent, ref=[(c + np.array([layout(0)[i], 0])).tolist() for c in style(i, 560, 100)[0]]))
    return O
def thread(D, plucks, y=-.115, z=.10, L=16, r=.0085, amp=.075, mat=None, parent=None, pull=None):  # a plucked string: kink, standing wave, decay
    n = 700; sd = 8; o = tubes(1, n, sd, mat, 'string'); x = np.sign(np.linspace(-1, 1, n)) * np.abs(np.linspace(-1, 1, n)) ** 1.6 * L / 2; A = np.linspace(0, 2 * np.pi, sd, endpoint=False)
    def f(t):
        dy = np.zeros(n); dz = np.zeros(n)
        for tp, xp, a in plucks:
            u = t - tp
            if -.10 < u <= 0: k = (1 + u / .10) ** 2; pl_ = a * amp * k * np.maximum(0, 1 - np.abs(x - xp) / 1.6); dy -= .7 * pl_; dz += 1.3 * pl_
            if u > 0: e = a * amp * np.exp(-5.0 * u); w = np.cos(np.pi * np.clip(x / 5.6, -.5, .5)); dy -= e * w * np.cos(2 * np.pi * 4.6 * u) + e * .45 * np.sin(np.pi * np.clip(x / 2.8, -1, 1)) * np.cos(2 * np.pi * 6.7 * u) * np.exp(-3 * u); dz += e * .5 * w * np.sin(2 * np.pi * 4.3 * u)
        dy = np.where(dy < 0, -.060 * np.tanh(-dy / .060), dy)  # the table is just below; the string never touches it
        P = np.stack([np.repeat(x, sd), np.repeat(y + dy, sd) + r * np.tile(np.cos(A), n), np.repeat(z + dz, sd) + r * np.tile(np.sin(A), n)], 1); return P
    cache(o, f, D, 4); o.parent = parent; o.cycles.use_deform_motion = True; o.cycles.motion_steps = 3; return o
def redwire(g=4.0): return lacquer(RED, .35, g, coat=.3)
@shot('var1', 2.5)
def _(D):  # weight, a pluck at a time
    pl = [(.0, -.5, .9), (.5, .55, 1), (1.0, -.35, 1), (1.5, .4, 1.1), (2.0, 0, 1.3)]; wg = steps([(0, 300), (.0, 400), (.5, 500), (1.0, 600), (1.5, 700), (2.0, 800)]); wd = lambda t: 100; r = empty('r'); r.rotation_euler = (math.pi / 2, 0, 0); r.location = (0, 0, .20)
    word(D, wg, wd, porcelain(rough=.27), parent=r); thread(D, pl, mat=redwire(), parent=r); plane(60, 40, table(rough=.12))
    strip((-2.8, 1.6, 1.3), (0, 0, .4), .3, 2.6, 380, nofloor=True); strip((2.9, 1.5, 1.1), (0, 0, .4), .3, 2.6, 330, nofloor=True); strip((-3, -2.4, 2.6), (0, 0, .4), .6, 2.4, 250, nofloor=True, move=lambda t: (lerp(-4.2, -1.2, ramp(t, 0, 2.5)), -1.9, 1.7)); strip((0, 3.6, 1.3), (0, 0, .1), 7, .05, 26, nofloor=True)
    hit = lambda t: sum(.012 * a * ring(t - q, 7, 12) for q, x, a in pl)
    p = path([(0, (-1.35, -1.75, .30)), (2.5, (.72, -3.35, .52), bez(.35, .1, .3, 1))]); l = path([(0, (-.35, 0, .44)), (2.5, (.02, 0, .47), bez(.35, .1, .3, 1))]); camera(D, lambda t: V(p(t)) + V((0, 0, hit(t))), l, path([(0, 40), (2.5, 46)]), .42, lambda t: (l(t)[0], -.13, .4), shake=.005); dust(D, ((-2, -1.4, .05), (2, 1, 1.6)), 140)
@shot('var2', 1.5)
def _(D):  # close: the string, and the stem behind it taking weight
    pl = [(.0, .1, 1.1), (.5, -.1, 1.2), (1.0, .05, 1.4)]; wg = steps([(0, 800), (.0, 300), (.5, 800), (1.0, 400)], 3.2, 10); r = empty('r'); r.rotation_euler = (math.pi / 2, 0, 0); r.location = (0, 0, .20)
    word(D, wg, lambda t: 100, porcelain(rough=.24), parent=r); thread(D, pl, mat=redwire(3.0), parent=r, amp=.06); plane(60, 40, table(rough=.10))
    strip((-2.4, 1.0, 1.0), (0, 0, .4), .3, 2.6, 360, nofloor=True); strip((2.6, .8, 1.1), (0, 0, .4), .25, 2.6, 380, nofloor=True); strip((-2, -1.6, 2.2), (0, 0, .4), .5, 1.6, 100, nofloor=True, move=lambda t: (lerp(-2.2, 1.6, t / 1.5), -1.6, 1.9))
    p = path([(0, (1.35, -.62, .165)), (1.5, (-.55, -.95, .25), bez(.35, .2, .4, 1))]); l = path([(0, (.05, -.02, .200)), (1.5, (.10, 0, .262), bez(.35, .2, .4, 1))]); camera(D, p, l, path([(0, 38), (1.5, 44)]), .20, path([(0, (.35, -.10, .1)), (.55, (.25, -.10, .1)), (1.05, (.1, -.13, .3)), (1.5, (.1, -.13, .3))]), shake=.004); dust(D, ((-1.4, -.9, .05), (1.6, .6, .9)), 160, (.0004, .0012))
@shot('var3', 2.0)
def _(D):  # width: pulled narrow, let go wide
    pl = [(.0, -.4, 1), (.5, .3, 1), (1.0, 0, 1.6)]; wd = steps([(0, 100), (.0, 75), (.5, 100), (1.0, 125)], 2.6, 8); wg = steps([(0, 400), (.0, 700), (.5, 300), (1.0, 800)], 3.0, 10); r = empty('r'); r.rotation_euler = (math.pi / 2, 0, 0); r.location = (0, 0, .20)
    word(D, wg, wd, porcelain(rough=.27), parent=r); thread(D, pl, mat=redwire(), parent=r); plane(60, 40, table(rough=.12)); strip((-2.8, 1.6, 1.3), (0, 0, .4), .3, 2.6, 420, nofloor=True); strip((2.9, 1.5, 1.1), (0, 0, .4), .3, 2.6, 420, nofloor=True); strip((0, 3.6, 1.3), (0, 0, .1), 7, .05, 26, nofloor=True)
    strip((2, -2.6, 2.4), (0, 0, .4), .7, 2.4, 260, nofloor=True, move=lambda t: (lerp(4.0, 1.0, ramp(t, 0, 2)), -1.9, 1.7)); hit = lambda t: sum(.014 * a * ring(t - q, 7, 12) for q, x, a in pl)
    p = path([(0, (.95, -3.0, .24)), (1.0, (.30, -2.75, .30), bez(.4, .2, .6, 1)), (1.55, (-.32, -3.0, .44), bez(.1, .5, .7, .8)), (2.0, (0, -.42, .115), bez(.8, 0, .7, .8))]); l = path([(0, (0, 0, .50)), (1.55, (0, 0, .47)), (2.0, (0, -.10, .088), bez(.5, 0, .6, 1))]); camera(D, lambda t: V(p(t)) + V((0, 0, hit(t))), l, path([(0, 42), (1.55, 44), (2, 50)]), .42, lambda t: V((0, -.13, .4)).lerp(V((0, -.1, .09)), ramp(t, 1.5, 1.9)), shake=.004); dust(D, ((-2, -1.4, .05), (2, 1, 1.6)), 140)
# ------------------------------------------------------------------ 12 one string becomes hundreds
@shot('threads', 1.5)
def _(D):  # a standing sheet of strings; each beat doubles it, a wave runs through, the camera swings round to look down the line
    n, seg, sd = 193, 260, 8; R = np.random.default_rng(7); i = np.arange(n) - n // 2; X = np.sign(np.linspace(-1, 1, seg)) * np.abs(np.linspace(-1, 1, seg)) ** 1.7 * 11; A = np.linspace(0, 2 * np.pi, sd, endpoint=False); r = R.uniform(.0062, .0090, n); ph = R.uniform(0, 6.28, n)
    m = Mat('silk'); tid = m('ShaderNodeAttribute', 2, dict(attribute_name='tid')); rnd = m('ShaderNodeTexWhiteNoise', 0, dict(noise_dimensions='1D'), W=m.math('MULTIPLY', tid, 917.3)); tw = m('ShaderNodeTexWave', 1, dict(wave_type='BANDS', bands_direction='DIAGONAL'), Vector=m.obj(), Scale=26, Distortion=0)
    mat = m.pbr(Base_Color=m.mix(rnd, (.34, .002, .006), (.62, .004, .012)), Roughness=.34, Specular_IOR_Level=.40, Specular_Tint=(1, .50, .46, 1), Coat_Weight=.10, Coat_Roughness=.2, Normal=m.bump(tw, .002, .5), Emission_Color=(1, .01, .02), Emission_Strength=.05); o = tubes(n, seg, sd, mat, 'threads'); lev = np.array([0 if k == 0 else 7 - int(math.log2(k & -k)) for k in np.abs(i)])  # which doubling brings each string in
    born = lev * .115; par = np.array([0 if k == 0 else (k - (k & -k) if k > 0 else 0) for k in np.abs(i)]) * np.sign(i); dz = .062
    def f(t):
        g = np.array([spring(t - b, 2.4, 8) if b > 0 else 1.0 for b in born]); z = (par + (i - par) * g) * dz * min(1, .35 + 1.0 * t) ; u = X[None]; am = .55 * io_soft(ramp(t, .15, 1.2)); fz = z[:, None]
        y = am * (np.sin(u * .55 - t * 5.2 + fz * .55) * .55 + np.sin(u * 1.25 + t * 6.5 - fz * .9) * .22) + .035 * np.exp(-3 * np.maximum(0, t - born))[:, None] * np.sin(u * 2 + ph[:, None]) * np.cos(t * 62 + ph[:, None]); zz = fz + .06 * am * np.sin(u * .8 - t * 7 + fz)
        P = np.stack([np.repeat(u, n, 0), y, zz], -1)[:, :, None]; O = np.stack([A * 0, np.cos(A), np.sin(A)], -1)[None, None] * r[:, None, None, None]; return (P + O).reshape(-1, 3)
    cache(o, f, D, 2); strip((-3, -4.5, 3.5), (1, 0, 0), 1.0, 4, 420, move=lambda t: (lerp(-7, 7, t / 1.5), -3.5, 3.2)); strip((6, 3.0, 1.0), (2, 0, 0), .5, 4, 300); strip((9, -2, -2), (4, 0, 0), 3, .4, 200)
    p = path([(0, (0, -.42, 0)), (.55, (-.6, -1.9, .10), bez(.3, .1, .6, 1)), (1.5, (-4.2, -.95, .34), bez(.4, 0, .5, .9))]); l = path([(0, (0, 0, 0)), (.55, (.1, 0, 0), bez(.3, .1, .6, 1)), (1.5, (1.2, .15, .02), bez(.4, 0, .5, .9))]); camera(D, p, l, path([(0, 50), (.55, 36), (1.5, 26)]), path([(0, .3), (1.5, .30)]), lambda t: V((0, 0, 0)).lerp(V((-1.6, 0, .1)), ramp(t, .5, 1.3)), roll=lambda t: lerp(0, .30, io_soft(ramp(t, .4, 1.5))), shake=.004)
# ------------------------------------------------------------------ 13 the letter swings over its own edge: 1, 2, 4 … 256
TILE = 'Ҳ'
def cell(): d = G['six'][TILE]; P = np.array([p[1] for c in d['base'] for p in c]); g = .036; return P[:, 0].min() - g, d['line'][2] + g, d['line'][1] - g, .707 + g
FOLD = [.40, .36, .32, .27, .23, .20, .17, .15]
def folds():
    ext = list(cell()); T = .18; hist = [(0, *ext)]; plan = []
    for k, dt in enumerate(FOLD):
        side = 'rtlb'[k % 4]; ax = {'r': ext[1], 'l': ext[0], 't': ext[3], 'b': ext[2]}[side]; plan.append((side, ax, T, dt)); j = {'r': 1, 'l': 0, 't': 3, 'b': 2}[side]; ext[j] = 2 * ax - ext[j ^ 1]; T += dt; hist.append((T, *ext))
    cx = path([(0, ((hist[0][1] + hist[0][2]) / 2, (hist[0][3] + hist[0][4]) / 2))] + [(h[0], ((h[1] + h[2]) / 2, (h[3] + h[4]) / 2), bez(.3, .3, .5, 1)) for h in hist[1:]]); size = path([(0, math.log(1.15))] + [(h[0], math.log(max((h[2] - h[1]) / 16 * 9, h[4] - h[3]) * (1.32 if i < 5 else 1.12 if i < 7 else .54)), bez(.3, .3, .5, 1)) for i, h in enumerate(hist[1:])]); return plan, cx, lambda t: math.exp(size(t))
@shot('unfold', 2.5)
def _(D):
    d = G['six'][TILE]; H = .20; col = lambda n: bpy.data.collections.new(n); C = C0 = col('C0'); pb, rd = porcelain(rough=.3), lacquer(RED, .22, .25); plan, cx, size = folds()
    one = [solid(d['base'], 'tb', H, .011, pb, 10, 3), bar(d['line'], 'tl', H * 1.02, .011, rd)]; [bpy.context.collection.objects.unlink(o) for o in one]
    def inst(c, coll, name):
        e = bpy.data.objects.new(name, None); coll.objects.link(e)
        if c is C0:
            for o in one: q = bpy.data.objects.new(name + o.name, o.data); q.parent = e; coll.objects.link(q)
        else: e.instance_type = 'COLLECTION'; e.instance_collection = c
        return e
    for k, (side, ax, T, dt) in enumerate(plan):  # a whole block swings over its edge; a half turn about that edge is the mirror
        N = col(f'C{k + 1}'); inst(C, N, f'keep{k}'); piv = bpy.data.objects.new(f'piv{k}', None); N.objects.link(piv); q = inst(C, N, f'copy{k}'); q.parent = piv; X = side in 'rl'; piv.location = (ax, 0, 0) if X else (0, ax, 0); q.location = (-ax, 0, 0) if X else (0, -ax, 0); sg = {'r': 1, 'l': -1, 't': -1, 'b': 1}[side]
        bake(piv, 'rotation_euler', lambda t, T=T, dt=dt, sg=sg: sg * math.pi * bez(.45, 0, .35, 1)(ramp(t, T, T + dt * 1.08)), D, 1 if X else 0); [show(w, T, 99, D) for w in ([q] if C is not C0 else list(q.children))]; C = N
    bpy.context.scene.collection.children.link(C); fl = plane(200, 200, table(rough=.20)); fl.location = (0, 0, -H / 2 - .002)
    ht = lambda t: size(t) / (24 / 45) * 1.0; tilt = lambda t: lerp(.62, .0, io_soft(ramp(t, .3, D - .05)))
    p = lambda t: (cx(t)[0] + ht(t) * .25 * tilt(t), cx(t)[1] - ht(t) * math.sin(tilt(t)), ht(t) * math.cos(tilt(t))); l = lambda t: (cx(t)[0], cx(t)[1], 0)
    sc = lambda t: max(1.5, size(t)); K = empty('rig')
    for lo, sz, pw, cl in (((-1.5, .9, .75), (.35, 2.0), 175, (1, .97, .93)), ((1.4, -1.0, .8), (1.6, .3), 80, (1, .97, .93)), ((.1, 1.6, 1.3), (2.2, .35), 105, (1, .97, .93))): q = strip(lo, (0, 0, 0), *sz, pw, cl); q.parent = K; bake(q.data, 'energy', lambda t, pw=pw: pw * sc(t) ** 2, D); q['nofloor'] = 1
    bake(K, 'location', lambda t: V((*cx(t), 0)), D); bake(K, 'scale', lambda t: V((1, 1, 1)) * sc(t), D); camera(D, p, l, 45, lambda t: .45 * max(.6, size(t) ** .3), lambda t: (*cx(t), .1), up=lambda t: (0, 1, .0001))
# ------------------------------------------------------------------ 14–17 the pattern becomes silk
def silk(size, origin=(0, 0), slip=.017, thread=0.0, rough=.30, dye=None):
    """Woven from distance fields of the letter: bone letter, red line, red rings that grow out of both. size and origin in letter units."""
    m = Mat('silk'); C = json.load(open(os.path.join(DATA, 'sdf.json'))); W, H = C['x1'] - C['x0'], C['y1'] - C['y0']; M = m.math; uv = m('ShaderNodeSeparateXYZ', None, Vector=m('ShaderNodeTexCoord', 2)); X = M('MULTIPLY_ADD', uv.outputs[0], size[0], origin[0]); Y = M('MULTIPLY_ADD', uv.outputs[1], size[1], origin[1]); cm = lambda x, y=0.0: m('ShaderNodeCombineXYZ', X=x, Y=y)
    g = m('ShaderNodeValue', None); g.name = 'grow'; g.outputs[0].default_value = 1.0; sl = m('ShaderNodeValue', None); sl.name = 'slip'; sl.outputs[0].default_value = slip
    tid = M('FLOOR', M('DIVIDE', X, .0095)); a = M('SUBTRACT', m('ShaderNodeTexWhiteNoise', 0, dict(noise_dimensions='1D'), W=tid), .5); b = M('SUBTRACT', m('ShaderNodeTexNoise', 0, dict(noise_dimensions='1D'), W=X, Scale=9.0, Detail=2.0), .5); c = M('SUBTRACT', m('ShaderNodeTexNoise', 0, dict(noise_dimensions='2D'), Vector=cm(M('MULTIPLY', X, 1.4), M('MULTIPLY', Y, .5)), Scale=1.0, Detail=1.0), .5)
    dy = M('MULTIPLY', M('ADD', M('ADD', M('MULTIPLY', a, 1.5), M('MULTIPLY', b, 3.0)), M('MULTIPLY', c, 2.2)), sl.outputs[0]); im = bpy.data.images.load(os.path.join(DATA, 'sdf.png'), check_existing=True); im.colorspace_settings.name = 'Non-Color'
    tx = m('ShaderNodeTexImage', None, dict(image=im, interpolation='Cubic', extension='REPEAT'), Vector=cm(M('DIVIDE', M('SUBTRACT', X, C['x0']), 2 * W), M('DIVIDE', M('SUBTRACT', M('ADD', Y, dy), C['y0']), 2 * H))); ch = m('ShaderNodeSeparateColor', None, Color=tx.outputs[0]); d = lambda i: M('MULTIPLY_ADD', ch.outputs[i], .5, -.25); L, B = d(0), d(1); N = M('MINIMUM', L, B)
    r = m('ShaderNodeVectorMath', 1, dict(operation='LENGTH'), i0=cm(M('SUBTRACT', uv.outputs[0], .5), M('MULTIPLY', M('SUBTRACT', uv.outputs[1], .5), size[1] / size[0]))); reach = M('MULTIPLY', m.map(M('SUBTRACT', M('MULTIPLY', g.outputs[0], 1.9), M('MULTIPLY', r, 1.5)), 0, 1, 0, 1, 'SMOOTHSTEP'), .26); e = .0022
    st = lambda v, x: m.map(v, x - e, x + e); band = lambda lo, hi: M('MULTIPLY', M('MULTIPLY', st(N, lo), M('SUBTRACT', 1.0, st(N, hi))), M('GREATER_THAN', reach, N)); ring = M('MAXIMUM', band(.040, .082), M('MULTIPLY', st(N, .142), M('GREATER_THAN', reach, N)))
    tone = m.map(m('ShaderNodeTexWhiteNoise', 0, dict(noise_dimensions='1D'), W=M('ADD', tid, 71.0)), 0, 1, .82, 1.0); red, bone, ink = (.36, .0022, .007), (.66, .605, .52), (.006, .005, .005); col = m.mix(ring, ink, red); col = m.mix(M('SUBTRACT', 1.0, st(B, 0)), col, red); col = m.mix(M('SUBTRACT', 1.0, st(L, 0)), col, bone); col = m('ShaderNodeVectorMath', 0, dict(operation='SCALE'), i0=col, Scale=tone)
    warp = M('PINGPONG', M('DIVIDE', X, .0095), .5); weft = M('PINGPONG', M('DIVIDE', M('ADD', Y, M('MULTIPLY', M('MODULO', tid, 5.0), .0023)), .0115), .5); hgt = M('ADD', M('POWER', M('MULTIPLY', warp, 2.0), .5), M('MULTIPLY', M('POWER', M('MULTIPLY', weft, 2.0), .35), .55)); tan = m('ShaderNodeTangent', 0, dict(direction_type='UV_MAP'))
    k = dict(Normal=m.bump(hgt, .0040, thread)) if thread else {}; mat = m.pbr(Base_Color=col, Roughness=rough, Specular_IOR_Level=.24, Anisotropic=.65, Tangent=tan, Sheen_Weight=.0, **k); return mat
def val(mat, name, fn, D):
    s_ = mat.node_tree.nodes[name].outputs[0]
    for k in range(-1, int(D * FPS) + 2): s_.default_value = fn(k / FPS); s_.keyframe_insert('default_value', frame=k)
def cloth(D, name, nx, ny, mat, t0=0.0, speed=1.0, sub=1):
    o = grid(1, 1, nx, ny, mat, 'cloth'); m = pc2(o, os.path.join(DATA, f'cloth_{name}.pc2'), 1, 1); m.play_mode = 'CUSTOM'; m.time_mode = 'FRAME'; m.frame_start = 0; m.frame_scale = 1
    for k in (-24, 24 * 9): m.eval_frame = 1 + t0 * FPS + k * speed; m.keyframe_insert('eval_frame', frame=k)
    q = o.modifiers.new('sub', 'SUBSURF'); q.levels = q.render_levels = sub; return o
@shot('weave', 1.5)
def _(D):  # same picture as the last fold, now printed. Rings run out from every letter and the ground starts to breathe.
    _, cx, size = folds(); c = cx(9); h0 = size(9); W, H = 34, 24; mat = silk((W, H), (c[0] - W / 2, c[1] - H / 2)); val(mat, 'grow', lambda t: 1.05 * bez(.3, .1, .4, 1)(ramp(t, .04, .80)), D); val(mat, 'slip', lambda t: .017 * io_soft(ramp(t, .15, .9)), D); o = grid(W, H, 420, 300, mat, 'cloth'); P = np.empty(420 * 300 * 3, 'f4'); o.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); r = np.hypot(P[:, 0], P[:, 1]); X, Y = P[:, 0], P[:, 1]
    def f(t):
        a = io_soft(ramp(t, .10, 1.4)); fr = np.clip((t * 17 - r) / 5, 0, 1); z = a * fr * (.75 * np.sin(r * .95 - t * 9.5) * np.exp(-r * .05) + .55 * np.sin(X * .42 + Y * .23 - t * 5) + .22 * np.sin(X * 1.15 - Y * .8 + t * 7) + .10 * np.sin(X * 2.4 + Y * 1.9 - t * 9)); Q = P.copy(); Q[:, 2] = z; Q[:, 0] -= .18 * z * np.cos(X * .4); return Q
    cache(o, f, D, 1); k = h0 / 7
    strip((-7 * k, 5 * k, 3.6 * k), (0, 0, 0), 1.6, 11, 2500, dim=lambda t: .02 + .98 * io_soft(ramp(t, .05, .40)), move=lambda t: (lerp(-9, 4, t / 1.5) * k, 5 * k, 3.4 * k)); strip((8 * k, -3 * k, 3 * k), (0, 0, 0), 2, 9, 1300, dim=lambda t: .02 + .98 * io_soft(ramp(t, .15, .6))); strip((0, 9 * k, 9 * k), (0, 0, 0), 9, 5, 5200, dim=lambda t: 1 - .82 * io_soft(ramp(t, .05, .8)))
    ht = h0 / (24 / 45); p = path([(0, (0, 0, ht)), (1.5, (-5.2, -4.4, 1.75), bez(.5, 0, .35, 1))]); l = path([(0, (0, 0, 0)), (1.5, (1.2, 1.6, .1), bez(.4, 0, .4, 1))]); camera(D, p, l, path([(0, 45), (1.5, 32)]), path([(0, 1.0), (1.5, .5)]), lambda t: l(t), up=lambda t: (0, 1 - .999 * io_soft(ramp(t, .1, 1.3)), .0001 + io_soft(ramp(t, .1, 1.3))), shake=.004)
@shot('silk1', 1.5)
def _(D):  # snapped like a cloth being shaken out; the wave rolls over the camera
    S_ = 4.4; mat = silk((2.6 * S_, 1.7 * S_), (.3, .2), thread=.35); o = cloth(D, 'whip', 235, 155, mat, .12, 1.05); strip((-2.0, 1.4, .95), (-.3, 0, 0), .22, 2.8, 190); strip((1.5, 1.4, .8), (-.2, 0, 0), .16, 2.4, 95); strip((.9, -1.9, 1.3), (-.4, 0, 0), 1.2, .16, 13); strip((-.4, -.3, -1.6), (-.5, 0, 0), 1.8, .5, 9)
    p = path([(0, (.20, -.86, .34)), (1.5, (-.52, -.86, .10), bez(.3, .2, .5, 1))]); l = path([(0, (-.62, .06, .02)), (1.5, (-.60, .10, .0), bez(.3, .2, .5, 1))]); camera(D, p, l, path([(0, 30), (1.5, 26)]), 1.0, lambda t: V(l(t)) + V((.05, -.25, .02)), shake=.003)
@shot('silk2', 1.25)
def _(D):  # close on a ridge; the light runs down the threads
    S_ = 4.4; mat = silk((2.6 * S_, 1.7 * S_), (.3, .2), thread=.8, rough=.24); o = cloth(D, 'whip', 235, 155, mat, .62, .22, 2); strip((-1.6, .8, .9), (-.6, 0, .1), .10, 2.0, 60, move=lambda t: (lerp(-2.2, -.1, io_soft(ramp(t, 0, 1.25))), .7, .85)); strip((.9, .9, .6), (-.6, 0, .1), .10, 1.6, 26); strip((-.4, -1.2, 1.1), (-.6, 0, .1), 1.4, .14, 7)
    p = path([(0, (-.42, -.50, .32)), (1.25, (-.70, -.44, .30), bez(.2, .2, .5, 1))]); l = path([(0, (-.60, .0, .06)), (1.25, (-.80, .02, .08), bez(.2, .2, .5, 1))]); camera(D, p, l, 52, 2.4, lambda t: V(l(t)) + V((0, -.10, .02)), shake=.0012)
# ------------------------------------------------------------------ 18–20 the phone
FPSCREEN = lambda n: dict(frames=n)
def screens(sub):  # a captured sequence if it exists, else the still
    d = os.path.join(DATA, 'screens', sub); fs = sorted(os.listdir(d)) if os.path.isdir(d) else []; return (f'{sub}/{fs[0]}', len(fs) if len(fs) > 1 else None) if fs else ('phone.png', None)
def pose(o, D, loc, rot):  # loc(t), rot(t) in degrees: pitch, yaw, roll about the phone's own centre
    bake(o, 'location', lambda t: V(loc(t)), D); o.rotation_mode = 'QUATERNION'; bake(o, 'rotation_quaternion', lambda t: (Matrix.Rotation(math.radians(rot(t)[1]), 4, 'Z') @ Matrix.Rotation(math.pi / 2 + math.radians(rot(t)[0]), 4, 'X') @ Matrix.Rotation(math.radians(rot(t)[2]), 4, 'Z')).to_quaternion(), D)
@shot('phone1', 1.75)
def _(D):  # the silk clears the lens and leaves the phone behind it, edge on. Light runs the length of the rail.
    im, n = screens('p1'); ph = iphone(display(im, 1.3, n)); ph.rotation_mode = 'QUATERNION'; bake(ph, 'rotation_quaternion', lambda t: (Matrix.Rotation(math.radians(lerp(-24, 7, bez(.2, .3, .4, 1)(t / 1.75))), 4, 'X') @ Matrix.Rotation(math.pi / 2, 4, 'Z')).to_quaternion(), D)
    S_ = 4.4; mat = silk((2.6 * S_, 1.7 * S_), (.3, .2), thread=.35); o = cloth(D, 'whip', 235, 155, mat, .55, 1.1); o.rotation_mode = 'XYZ'; o.scale = (1.0, 1.0, 1.0); bake(o, 'rotation_euler', lambda t: V((1.25 - .5 * t, .25, .35 + .5 * t)), D); bake(o, 'location', lambda t: V((path([(0, .55), (.20, .85), (.95, 3.9, bez(.45, 0, .8, .7))])(t), -.95 - .15 * t, .10 + .8 * ramp(t, .1, .9) ** 2)), D); show(o, 0, 1.05, D); strip((-.6, -2.6, 1.2), (.5, -.95, .1), 1.2, 1.2, 60, dim=lambda t: 1 - ramp(t, .06, .27))
    strip((0, -.9, 1.2), (0, 0, 0), .28, .10, 9, move=lambda t: (lerp(-1.9, 1.5, bez(.3, .1, .4, 1)(ramp(t, .35, 1.7))), -.55, .9)); strip((-.4, .9, .9), (0, 0, 0), 2.4, .10, 16); strip((.9, -1.5, -.7), (0, 0, 0), 1.6, .08, 7); strip((-1.6, -1.6, 1.0), (.3, -.9, 0), .8, .8, 34, dim=lambda t: (1 - ramp(t, .06, .27)) + .75 * io_soft(ramp(t, .40, .70)) * (1 - .86 * io_soft(ramp(t, .85, 1.3))))
    p = path([(0, (.62, -1.95, .20)), (1.75, (-.52, -1.02, .13), bez(.25, .3, .45, .95))]); l = path([(0, (.05, 0, 0)), (1.75, (-.27, -.2, .0), bez(.25, .3, .45, .95))]); camera(D, p, l, path([(0, 40), (1.75, 52)]), 1.1, lambda t: (l(t)[0] + .02, -.36, 0), shake=.0015)
@shot('phone2', 1.5)
def _(D):  # along the glass: clock, camera, signal
    im, n = screens('p2'); ph = iphone(display(im, 1.45, n)); ph.rotation_euler = (0, 0, 0)
    strip((-.9, 1.5, .55), (0, .6, 0), .05, 1.2, .9, move=lambda t: (lerp(-1.0, .7, bez(.3, .1, .5, 1)(t / 1.5)), 1.45, .5)); strip((.8, 1.0, .5), (0, .6, 0), .06, .9, 3); strip((0, 1.9, .12), (0, .7, 0), 1.2, .05, 1.2)
    mv = bez(.62, 0, .16, 1); g = lambda t: .05 * t / 1.5 + .95 * mv(ramp(t, .38, 1.12)); p = lambda t: V((-.36, .37, .19)).lerp(V((.27, .40, .235)), g(t)); l = lambda t: V((-.165, .668, .045)).lerp(V((.185, .668, .045)), g(t)); f = lambda t: V((-.199, .665, .045)).lerp(V((.215, .665, .045)), g(t)); camera(D, p, l, path([(0, 50), (1.5, 54)]), 1.5, f, shake=.0008)
@shot('phone3', 3.0)
def _(D):  # it turns to face us, and the page runs
    im, n = screens('p3'); ph = iphone(display(im, 1.5, n)); pose(ph, D, lambda t: (0, 0, .015 * math.sin(t * 1.9)), path([(0, (-14, 58, -16)), (1.45, (-3, 13, -3), bez(.3, .05, .2, 1)), (3.0, (0, -4, 0), bez(.3, 0, .5, 1))]))
    strip((-1.8, -.5, .9), (0, 0, 0), .16, 2.4, 20); strip((1.9, .3, .3), (0, 0, 0), .16, 2.4, 13); strip((-.6, -2.2, 2.4), (0, 0, 0), 1.6, .3, 24, move=lambda t: (lerp(-2.4, 1.6, t / 3), -1.9, 1.9)); strip((0, 1.0, -1.6), (0, 0, 0), 2, .2, 14)
    p = path([(0, (.18, -1.55, .04)), (1.5, (.06, -2.98, .08), bez(.3, .1, .42, .93)), (3.0, (0, -3.26, .10), bez(.33, .40, .6, .9))]); camera(D, p, path([(0, (.05, 0, .30)), (1.5, (.02, 0, .135), bez(.3, .1, .42, .93)), (3.0, (0, 0, .125), bez(.33, .4, .6, .9))]), path([(0, 52), (3, 50)]), .9, lambda t: (0, -.06, .1), shake=.0025)
# ------------------------------------------------------------------ 21–22 the Mac
@shot('mac1', 1.5)
def _(D):  # shut, a single line of light; then it opens
    im, n = screens('m1'); plane(60, 60, table(rough=.07)).location = (0, 0, -.116); mac, hin = macbook(display(im, 1.35, n), D, path([(0, 0), (.14, .15), (.42, 3.4, bez(.5, 0, .6, .9)), (1.5, 104, bez(.36, .06, .22, 1))])); glowp = None
    strip((0, 3.4, 1.1), (0, 0, 0), 6, .12, 130, nofloor=True, dim=lambda t: .5 + .5 * ramp(t, .1, .9)); strip((-3.6, -.6, 1.4), (0, 0, 0), .2, 3.4, 120, nofloor=True); strip((3.6, .4, 1.2), (0, 0, 0), .2, 3.0, 90, nofloor=True)
    p = path([(0, (-.85, -3.3, .16)), (1.5, (-.75, -5.3, 1.28), bez(.45, .05, .35, .96))]); l = path([(0, (-.25, -1.1, -.02)), (1.5, (-.08, .5, .82), bez(.45, .05, .35, .96))]); camera(D, p, l, path([(0, 58), (1.5, 45)]), path([(0, .7), (1.5, 2.2)]), lambda t: V((-.25, -1.1, 0)).lerp(V((0, .9, .9)), io_soft(ramp(t, .4, 1.2))), shake=.004)
@shot('mac2', 2.5)
def _(D):  # and in, to the word
    im, n = screens('m2'); plane(60, 60, table(rough=.13)).location = (0, 0, -.116); mac, hin = macbook(display(im, 1.45, n), D, lambda t: 104); a = math.radians(14); c = V((0, 1.076 + math.sin(a) * 1.1, .012 + math.cos(a) * 1.1)); nrm = V((0, -math.cos(a), math.sin(a)))
    strip((0, 3.4, 1.1), (0, 0, 0), 6, .12, 130, nofloor=True); strip((-3.6, -.6, 1.4), (0, 0, 0), .2, 3.4, 120, nofloor=True); strip((3.6, .4, 1.2), (0, 0, 0), .2, 3.0, 90, nofloor=True)
    up = V((0, math.sin(a), math.cos(a))); at = lambda px, py: c + V(((px / 1512 - .5) * 3.024, 0, 0)) + up * ((.5 - py / 982) * 1.964); wide = lambda t: c + nrm * (5.45 - .06 * t) + V((-.02, 0, .02)); k = lambda t: bez(.55, 0, .16, 1)(ramp(t, 1.02, 2.05))
    fx = path([(0, 190), (.26, 205), (.60, 660, bez(.35, 0, .2, 1)), (.76, 640), (1.02, 370, bez(.4, 0, .25, 1)), (2.0, 760, bez(.5, 0, .3, 1))]); near = lambda t: at(fx(t) + 40, 575); cam = lambda t: near(t) + nrm * (1.22 + .10 * t) + V((-.62, 0, 0)) - up * .30
    camera(D, lambda t: cam(t).lerp(wide(t), k(t)), lambda t: near(t).lerp(c, k(t)), lambda t: lerp(42, 50, k(t)), lambda t: lerp(.75, 2.6, k(t)), lambda t: at(fx(t), 640).lerp(c, k(t)), roll=lambda t: lerp(-.05, 0, k(t)), shake=.003)
# ------------------------------------------------------------------ 23 the name
def logo(mat, h, loc):  # NavTech's own mark and wordmark, flattened from its SVG
    before = set(bpy.data.objects); bpy.ops.import_curve.svg(filepath=os.path.join(DATA, 'navtech.svg')); new = [o for o in bpy.data.objects if o not in before and o.type == 'CURVE']; dg = bpy.context.evaluated_depsgraph_get(); root = empty('logo'); bb = np.array([o.matrix_world @ V(c) for o in new for c in o.bound_box]); lo, hi = bb.min(0), bb.max(0); k = h / (hi[1] - lo[1])
    for o in new: o.data.materials.clear(); o.data.materials.append(mat); o.data.extrude = .006 / k; o.data.bevel_depth = .0008 / k; o.parent = root; o.matrix_parent_inverse = Matrix.Identity(4)
    root.scale = (k, k, k); root.location = (loc[0] - (lo[0] + hi[0]) / 2 * k, loc[1] - (lo[1] + hi[1]) / 2 * k, loc[2]); return root
ENDB = [8, 12, 16, 20, 24, 28, 32]
@shot('end', 4.5)
def _(D):
    N = G['name']; A = N['adv']; mid = A / 2 + .04; plane(60, 60, table(rough=.13), (mid, 0, 0)); typed(N, porcelain(rough=.34), ENDB); cx = lambda t: caretx(N, ENDB, t); on = lambda t: 0 if t < .06 else 1 if t < 1.75 or 2.25 <= t < 2.75 or 3.25 <= t < 4.12 else .0
    red = lacquer(RED, .3, 1.0); c = bar((-.045, -.17, .045, .86), 'caret', .20, .012, red); c.location = (0, 0, .012); bake(c, 'location', cx, D, 0); bakeglow(red, lambda t: 2.6 * on(t), D, 4); show(c, .06, 4.12, D)
    pt = bpy.data.lights.new('spill', 'AREA'); pt.shape = 'RECTANGLE'; pt.size, pt.size_y = .09, 1.0; pt.color = (1, .035, .045); sp = link(bpy.data.objects.new('spill', pt)); sp.visible_camera = False; sp.visible_glossy = False; sp.rotation_euler = (0, math.radians(78), 0); sp.location = (0, .35, .20); bake(sp, 'location', lambda t: cx(t) - .06, D, 0); bake(pt, 'energy', lambda t: 16 * on(t), D, sub=4)
    out = lambda t: 1 - io_soft(ramp(t, 3.42, 3.95)); lg = porcelain((.62, .585, .53), .4); logo(lg, .155, (mid, -1.02, .006))
    strip((mid, 4.6, 2.4), (mid, 0, 0), 9, .45, 420, dim=lambda t: (.45 + .55 * io_soft(ramp(t, .1, 1.0))) * (1 - .97 * io_soft(ramp(t, .9, 1.9)))); strip((mid - 4, -2.4, 5), (mid, .3, 0), 1.4, 4, 760, nofloor=True, dim=lambda t: (.10 + .90 * io_soft(ramp(t, .5, 1.6))) * out(t), move=lambda t: (lerp(mid - 6, mid - 1.5, ramp(t, 0, 3.6)), -2.4, 5)); strip((mid + 3.5, 2.6, 1.6), (mid, 0, 0), .4, 3, 170, nofloor=True, dim=out)
    pp = plane(.1, .1, table(), (50, 50, 0)); hi = lambda t: V((mid, -.55 - .15 * t * .3, 7.9 - .16 * t)); q1 = lambda t: bez(.5, 0, .2, 1)(ramp(t, .45, 1.75)); p = lambda t: V((cx(t) - 1.7, -1.9, .95)).lerp(hi(t), q1(t)); l = lambda t: V((cx(t) - .3, .28, .08)).lerp(V((mid, .02, 0)), q1(t)); camera(D, p, l, lambda t: lerp(38, 50, q1(t)), lambda t: lerp(.45, 1.1, q1(t)), lambda t: V((cx(t) - .35, .1, .16)).lerp(V((mid, 0, .15)), q1(t)), shake=.005, up=lambda t: (0, q1(t), 1.0001 - q1(t)))
