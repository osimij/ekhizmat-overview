"""Version 6: Tajik crafts in cinema light, letters that become atlas silk, and eKhizmat itself on the phone and the Mac."""
from shots import *; import shots
from crafts import *; import crafts
Y_UP = lambda t: (0, 1, .0001)
def land(D, o, at, frm, rot=None, dur=.16, rest=.028):  # the line flies in, hits at `at`, settles
    e = bez(.55, 0, .9, .55); f = V(frm); r = rot or (0, 0, 0)
    def p(t): k = e(ramp(t, at - dur, at)); z = rest + .03 * ring(t - at, 9, 16) * (t > at); return f.lerp(V((0, 0, rest)), k) if t < at else V((0, 0, max(rest * .9, z)))
    bake(o, 'location', p, D); bake(o, 'rotation_euler', lambda t: V(r) * (1 - e(ramp(t, at - dur, at))), D); o.rotation_mode = 'XYZ'; show(o, at - dur - .02, 99, D)
def jolt(t, at, a=.012): return a * ring(t - at, 8, 11)
@shot('paper', 2.0)
def _(D):  # low over stamped cotton paper at sunrise, then up, and the line drops into the sheet
    carved('paper', paper, 1.25); ln = line('Қ', D, .07); at = 1.0; land(D, ln, at, (.35, -.5, 1.5), (.6, .5, .4))
    sun(D, (-3, 1.2, .8), (0, 0, 0), 7.4, 1.0, (1, .88, .72), move=lambda t: (-3, lerp(.4, 1.8, t / 2), lerp(.95, 1.55, t / 2))); sky((.95, .78, .58), (.80, .86, .95), .34, 2.2)
    p = path([(0, (.95, -1.30, .46)), (.80, (.40, -1.10, .78), bez(.3, .1, .5, 1)), (2.0, (-.10, -.55, 4.15), bez(.55, 0, .15, 1))]); l = path([(0, (.20, -.25, 0)), (.80, (0, -.05, .02), bez(.3, .1, .5, 1)), (2.0, (-.11, .13, 0), bez(.55, 0, .15, 1))])
    camera(D, lambda t: V(p(t)) + V((0, 0, jolt(t, at))), l, path([(0, 40), (2, 44)]), path([(0, .9), (2, 2.2)]), lambda t: V((.0, -.25, .02)).lerp(V((0, 0, .03)), ramp(t, .3, .9)), up=lambda t: (0, lerp(.35, 1, ramp(t, .8, 1.6)), lerp(1, .0001, ramp(t, .8, 1.6))), shake=.002)
@shot('lamp', 1.5)
def _(D):  # the lantern wakes; the line slides across the light
    o, b, g = lantern(); w, h = mark('Ғ'); red = Mat('redglass'); e = red('ShaderNodeEmission', 0, Color=(1, .012, .02), Strength=2.6); red.t.links.new(e, red.out.inputs[0]); ln = bar((-w / 2, -h / 2, w / 2, h / 2), 'line', .05, .004, red.m); at = .5; k = bez(.5, 0, .1, 1); bake(ln, 'location', lambda t: V((lerp(2.6, 0, k(ramp(t, at - .34, at))) + .05 * ring(t - at, 8, 14), 0, -.045)), D)
    on = lambda t: .12 if t < .08 else .75 if t < .125 else .2 if t < .21 else .35 + .65 * io_soft(ramp(t, .21, .6)) + .5 * math.exp(-10 * max(0, t - at)) * (t > at); val(g, 'glow', lambda t: 3.4 * on(t), D)
    strip((-3.2, 2.2, 1.6), (0, 0, 0), .5, 2.6, 60, (1, .80, .55)); strip((3.4, -1.0, 1.2), (0, 0, 0), .4, 3, 26, (.50, .64, 1)); strip((0, -2.8, 1.0), (0, 0, 0), 3, .2, 18, (1, .7, .45))
    p = path([(0, (1.55, -1.30, .75)), (1.5, (.45, -.45, 4.25), bez(.45, 0, .2, 1))]); l = path([(0, (.20, .05, 0)), (1.5, (.02, .03, 0), bez(.45, 0, .2, 1))]); sky((.10, .05, .02), (.02, .03, .09), .5); camera(D, p, l, path([(0, 38), (1.5, 44)]), path([(0, .7), (1.5, 1.8)]), lambda t: (0, 0, 0), up=lambda t: (0, 1, .25 * (1 - t / 1.5)), shake=.003)
def leaves(D, src, n=90, seed=3, box=1.6, size=(.10, .2), sway=.03):  # a branch between the sun and the wall
    r = np.random.default_rng(seed); m = Mat('leaf').pbr(Base_Color=(.02, .05, .01), Roughness=.6); root = empty('branch', src)
    for _ in range(n): s = r.uniform(*size); a = np.linspace(0, 2 * math.pi, 14, endpoint=False); q = face(np.stack([s * np.cos(a), s * .42 * np.sin(a) * (1 - .35 * np.cos(a))], 1), 0, 'leaf', m, (1, 1), root); q.location = r.normal(0, box * .5, 3) * (1, .8, .35); q.rotation_euler = r.uniform(-1.2, 1.2, 3) + (0, 0, r.uniform(0, 6))
    bake(root, 'rotation_euler', lambda t: V((sway * math.sin(t * 2.1), sway * .6 * math.sin(t * 3.1 + 1), sway * 1.4 * math.sin(t * 1.7 + 2))), D); return root
@shot('ganch', 1.5)
def _(D):  # carved ganch on turquoise, leaf shadow over it; the line clicks up into the frame
    carved('plaster', ganch, 1.0); ln = line('Ҷ', D, .13); at = .5; k = bez(.5, 0, .2, 1); bake(ln, 'location', lambda t: V((0, lerp(-1.5, 0, k(ramp(t, at - .24, at))) + .035 * ring(t - at, 9, 14), .065 + .16 * (1 - ramp(t, at - .1, at)))), D)
    S0 = V((-3.0, 2.4, 3.4)); sun(D, S0, (0, 0, 0), 7.6, .8, (1, .90, .76)); leaves(D, S0 * .62 + V((.35, .35, 0)), 46, 3, 1.7, (.12, .24), .05); sky((.90, .82, .70), (.45, .66, .95), .42, 1.8)
    p = path([(0, (.85, -1.05, .80)), (1.5, (.18, -.70, 4.0), bez(.4, 0, .2, 1))]); l = path([(0, (0, -.12, .05)), (1.5, (-.10, .13, 0), bez(.4, 0, .2, 1))]); camera(D, p, l, path([(0, 36), (1.5, 42)]), path([(0, .9), (1.5, 2.4)]), lambda t: (0, 0, .1), up=lambda t: (0, 1, .35 * (1 - t / 1.5)), shake=.003)
@shot('chakan', 1.5)
def _(D):  # chakan: the flowers sew themselves out from the letter, the red line is the last thread
    bpy.context.scene.cycles.transparent_max_bounces = 256; o, c, mat = embroidery(); val(mat, 'sewn', path([(0, .10), (.95, .85, bez(.35, .1, .4, 1)), (1.12, 1.01, bez(.4, 0, .5, 1)), (1.5, 1.01)]), D)
    strip((-2.8, 1.6, 1.1), (0, 0, 0), .8, 2.2, 150, (1, .93, .82), move=lambda t: (-2.8, lerp(.6, 2.2, t / 1.5), 1.05)); strip((2.6, -1.0, 1.8), (0, 0, 0), 1.6, 2, 34, (.75, .84, 1)); sky((.8, .72, .62), (.7, .8, 1), .30); strip((.4, 2.6, 1.0), (0, 0, 0), 2.6, .3, 20)
    p = path([(0, (.42, -.66, .40)), (1.5, (.10, -.75, 3.75), bez(.5, 0, .25, 1))]); l = path([(0, (.02, -.10, .01)), (1.5, (0, -.19, 0), bez(.5, 0, .25, 1))]); camera(D, p, l, path([(0, 42), (1.5, 40)]), path([(0, .8), (1.5, 1.9)]), lambda t: (0, -.05, .01), up=lambda t: (0, 1, .3 * (1 - t / 1.5)), shake=.0015)
@shot('copper', 1.5)
def _(D):  # an engraved tray turning under one long light; the enamel line spins down into it
    P = carved('metal', copper, 1.6); R = empty('tray'); [setattr(o, 'parent', R) for o in P]; ln = line('Ҳ', D, .06, lacquer((.58, .003, .010), .62, .16, coat=0)); ln.parent = R; at = .50; land(D, ln, at, (.0, .0, 1.7), (2.2, 1.0, 3.0), .20, .036); sky((.55, .30, .14), (.25, .30, .42), .45, 1.3); bake(R, 'rotation_euler', lambda t: V((0, 0, lerp(-.75, 0, bez(.2, .5, .2, 1)(ramp(t, 0, 1.35))))), D)
    strip((-1.6, 1.8, 1.5), (0, 0, 0), .30, 4.5, 90, (1, .90, .76), move=lambda t: (lerp(-2.6, .4, t / 1.5), 1.7, 1.5)); strip((2.8, .2, 1.1), (0, 0, 0), .35, 3.5, 46, (.62, .76, 1)); strip((0, -2.8, 1.4), (0, 0, 0), 3.5, .35, 34, (1, .8, .6))
    p = path([(0, (-.75, -1.05, .85)), (1.5, (-.10, -.90, 3.95), bez(.4, 0, .2, 1))]); l = path([(0, (0, -.12, 0)), (1.5, (-.10, .14, 0), bez(.4, 0, .2, 1))]); camera(D, lambda t: V(p(t)) + V((0, 0, jolt(t, at))), l, path([(0, 38), (1.5, 42)]), path([(0, .8), (1.5, 2.0)]), lambda t: (0, 0, .02), up=lambda t: (0, 1, .3 * (1 - t / 1.5)), shake=.002)
@shot('wood', 1.5)
def _(D):  # a carved door in late sun; the line slides home like a bolt
    carved('wood', walnut, 1.1); ln = line('Ӣ', D, .09); at = .5; k = bez(.5, 0, .2, 1); bake(ln, 'location', lambda t: V((lerp(-1.9, 0, k(ramp(t, at - .26, at))) + .03 * ring(t - at, 9, 14), 0, .046)), D)
    sun(D, (3, 1.6, 1.1), (0, 0, 0), 8.6, 1.0, (1, .78, .52), move=lambda t: (3, lerp(1.0, 2.0, t / 1.5), lerp(1.6, 2.1, t / 1.5))); sky((.95, .62, .34), (.70, .72, .80), .40, 1.6)
    p = path([(0, (-.85, -1.20, .80)), (1.5, (-.18, -.95, 3.75), bez(.4, 0, .2, 1))]); l = path([(0, (0, -.22, .02)), (1.5, (0, -.20, 0), bez(.4, 0, .2, 1))]); camera(D, p, l, path([(0, 36), (1.5, 42)]), path([(0, .8), (1.5, 2.2)]), lambda t: (0, 0, .06), up=lambda t: (0, 1, .3 * (1 - t / 1.5)), shake=.002)

# ------------------------------------------------------------------ letters become atlas
def dyed(name, power=.5, air=None):
    def f(D):
        keep = shots.silk, shots.table, shots.strip; shots.silk = lambda size, origin=(0, 0), slip=.017, thread=0.0, rough=.30, dye=None: atlas(size, origin, slip, thread, rough); shots.table = lambda *a, **k: lacquer((.010, .012, .070), .30); shots.strip = lambda l, a, w, h, p, *q, **k: keep[2](l, a, w, h, p * power, *q, **k)
        try: shots.S[name][0](D)
        finally: shots.silk, shots.table, shots.strip = keep
        if air == 'dawn': sky((1.0, .80, .58), (.10, .40, .58), .85, 1.0, 2, -.02, .34); sun(D, (-1.5, 3.4, 1.55), (0, 0, 0), 7.5, .8, (1, .80, .56)); sun(D, (2.4, -2.6, 2.6), (0, 0, 0), 1.3, 12, (.86, .91, 1))
        elif air: sky(*air)
    return f
for _n, _p, _a in (('unfold', .9, ((.5, .4, .3), (.4, .5, .7), .15)), ('weave', .16, 'dawn'), ('silk1', .10, 'dawn'), ('silk2', .12, 'dawn'), ('phone1', .6, None)): shots.S[_n + '6'] = (dyed(_n, _p, _a), shots.S[_n][1])
# ------------------------------------------------------------------ eKhizmat
def on(px, py, z=.0445): return V(((px - 201) * PT, (437 - py) * PT, z))  # a point of the phone's screen
@shot('app', 3.0)
def _(D):  # the website at phone width, dark. Night, a walnut table, lantern light and tea: from one line of type to the whole table
    im, n = screens('e2'); T = -.0445; tb = plane(14, 14, plank(rough=.34)); tb.location = (0, 0, T); tb.rotation_euler = (0, 0, .5); R = empty('p'); R.rotation_euler = (0, 0, math.radians(-14)); iphone(display(im, 1.95, n), parent=R); M_ = R.rotation_euler.to_matrix(); W_ = lambda px, py: M_ @ on(px, py)
    runner(5.2, 1.5, (.4, 1.62, T), .10); lampstand((-1.55, 1.45, T + .012), .74, 8); piala((1.28, .62, T), .86); starlight((-1.55, 1.40, 1.05), (.2, -.2, 0), 950, 140, .62, D=D)
    pt = bpy.data.lights.new('warm', 'POINT'); pt.energy = 26; pt.color = (1, .56, .24); pt.shadow_soft_size = .4; link(bpy.data.objects.new('warm', pt)).location = (-1.55, .55, .85); q = strip((2.8, -1.4, 2.6), (0, 0, 0), 2.4, 2.4, 95, (.42, .56, 1), nofloor=True); q.visible_glossy = False; q = strip((-.4, 3.4, 2.6), (0, .4, 0), 3.5, .5, 60, (.55, .66, 1), nofloor=True); q.visible_glossy = False; sky((.02, .03, .07), (.03, .045, .11), .35)
    e = bez(.55, 0, .15, 1); g = lambda t: e(ramp(t, .55, 1.95)); near = lambda t: W_(lerp(92, 170, t / 1.2), 192); p = lambda t: (near(t) + V((-.10 + .05 * t, -.62, .27))).lerp(V((.06, -2.30 - .05 * t, 3.10)), g(t)); l = lambda t: near(t).lerp(V((.03, .16, 0)), g(t)); camera(D, p, l, lambda t: lerp(44, 46, g(t)), lambda t: lerp(1.3, 2.8, g(t)), lambda t: near(t).lerp(V((0, -.05, .04)), g(t)), shake=.003)
@shot('app2', 1.5)
def _(D):  # closer: the page moves on under the lantern's stars
    im, n = screens('e3'); T = -.0445; tb = plane(14, 14, plank(rough=.34)); tb.location = (0, 0, T); tb.rotation_euler = (0, 0, .5); R = empty('p'); R.rotation_euler = (0, 0, math.radians(9)); iphone(display(im, 1.95, n), parent=R); M_ = R.rotation_euler.to_matrix(); W_ = lambda px, py: M_ @ on(px, py)
    runner(5.2, 1.5, (-.3, 1.55, T), -.12); piala((-1.12, .80, T), .92); lampstand((1.5, 1.5, T + .012), .74, 8); starlight((1.5, 1.45, 1.05), (-.2, -.2, 0), 950, 140, .62, D=D, turn=-.16); pt = bpy.data.lights.new('warm', 'POINT'); pt.energy = 22; pt.color = (1, .56, .24); pt.shadow_soft_size = .4; link(bpy.data.objects.new('warm', pt)).location = (1.5, .55, .85); q = strip((-2.8, -1.4, 2.6), (0, 0, 0), 2.4, 2.4, 95, (.42, .56, 1), nofloor=True); q.visible_glossy = False; sky((.02, .03, .07), (.03, .045, .11), .35)
    e = bez(.3, .1, .3, 1); g = lambda t: e(t / 1.5); p = lambda t: V((.95, -1.35, .78)).lerp(V((.55, -1.75, 1.55)), g(t)); l = lambda t: W_(185, 330).lerp(W_(201, 430), g(t)); camera(D, p, l, 46, 1.8, lambda t: W_(190, lerp(300, 400, g(t))), shake=.003)
@shot('portal', 3.0)
def _(D):  # a morning table by a ganch wall: the search is typed, then the room opens
    im, n = screens('m2'); T = -.116; tb = plane(24, 24, plank((.30, .135, .05), .40, .8)); tb.location = (0, 0, T); mac, hin = macbook(display(im, 2.2, n), D, lambda t: 104); a = math.radians(14); c = V((0, 1.076 + math.sin(a) * 1.1, .012 + math.cos(a) * 1.1)); nrm = V((0, -math.cos(a), math.sin(a))); up = V((0, math.sin(a), math.cos(a))); at = lambda px, py: c + V(((px / 1512 - .5) * 3.024, 0, 0)) + up * ((.5 - py / 982) * 1.964)
    w = surface('plaster', 'wide', ganch, 2, .8); w.rotation_euler = (math.pi / 2, 0, 0); w.scale = (2.7,) * 3; w.location = (.2, 4.1, 2.6); runner(7.5, 1.9, (.6, 1.9, T), .06, .03, 5, .8); teapot((2.62, .95, T), .86, math.radians(205)); piala((2.12, -.38, T), .92)
    S0 = V((-4.6, -1.6, 4.4)); sun(D, S0, (.3, 1.2, .3), 5.6, .7, (1, .87, .68)); leaves(D, S0 * .72 + V((.3, .5, .2)), 60, 8, 3.0, (.16, .34), .05); sky((.95, .84, .70), (.62, .76, 1), .62, 1.5); strip((3.6, -2.2, 3.2), (0, .6, .6), 3, 3, 90, (.80, .89, 1), nofloor=True)
    dark((0, -9, 3.0), (0, 1, 1), 16, 9); tx = path([(0, 215), (.33, 215), (1.75, 330, bez(.3, .2, .6, 1))]); g = lambda t: bez(.55, 0, .15, 1)(ramp(t, 1.30, 2.55)); near = lambda t: at(tx(t), 300); p = lambda t: (near(t) + nrm * (1.02 + .06 * t) + V((-.42, 0, 0)) - up * .20).lerp(V((.55 + .06 * t, -6.5, 2.15)), g(t)); l = lambda t: near(t).lerp(V((.35, .9, .72)), g(t)); camera(D, p, l, lambda t: lerp(42, 46, g(t)), lambda t: lerp(1.0, 2.6, g(t)), lambda t: near(t).lerp(c, g(t)), roll=lambda t: lerp(-.05, 0, g(t)), shake=.003)
# ------------------------------------------------------------------ the name
@shot('stamp', 2.5)
def _(D):  # NavKhat pressed into cotton paper; the sun crosses it
    s = surface('seal', '', paper, 2, 1.3); sun(D, (-3, 1.4, 1), (0, 0, 0), 7.0, 1.0, (1, .88, .72), move=lambda t: (lerp(-3.4, -1.4, t / 2.5), 2.0, lerp(.55, 1.5, t / 2.5))); sky((.95, .80, .62), (.80, .86, .95), .34, 2.0)
    p = path([(0, (-1.1, -1.15, .55)), (2.5, (0, -.35, 4.3), bez(.45, 0, .12, 1))]); l = path([(0, (-.55, 0, 0)), (2.5, (0, 0, 0), bez(.45, 0, .12, 1))]); camera(D, p, l, path([(0, 40), (2.5, 46)]), path([(0, .9), (2.5, 2.4)]), lambda t: V(l(t)), up=lambda t: (0, 1, .4 * (1 - t / 2.5)), shake=.002)
