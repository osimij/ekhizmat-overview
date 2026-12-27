"""Qasri Millat at night. The model is the user's own (3d-istiqlol); the lights copy the night look of the eKhizmat site's hero."""
import os, math, bpy, numpy as np
import lib, shots, film, device
from lib import *
from shots import shot, sun
from film import verts, setattr_
from device import iphone, display, PT, anodized, DATA
V = Vector; BLEND = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'palace', 'qasri-millat.blend'))
if not os.path.exists(BLEND): BLEND = os.path.expanduser('~/Desktop/3d-istiqlol/qasri-millat/qasri-millat.blend')  # on the Mac the model is read where it lives
AMBER, WARM, MOON = (1, .60, .27), (1, .66, .34), (.42, .55, 1)
def keyed(sock, fn, D, sub=2):
    for k in range(-sub, int(math.ceil(D * FPS)) * sub + sub + 1): sock.default_value = fn(k / sub / FPS); sock.keyframe_insert('default_value', frame=k / sub)
def strike(x):  # a lamp coming on: it catches, dips, then burns up
    return 0.0 if x <= 0 else .7 * x / .05 if x < .05 else lerp(.7, .32, (x - .05) / .06) if x < .11 else lerp(.32, 1, 1 - (1 - clamp((x - .11) / .40)) ** 2.4)
def rise(x, d=.62): x = clamp(x / d); return (x * x * (3 - 2 * x)) ** 2  # a dimmer being turned up: no flash, no dip
def box(o): P = [o.matrix_world @ V(c) for c in o.bound_box]; return V([min(p[i] for p in P) for i in range(3)]), V([max(p[i] for p in P) for i in range(3)])
def spot(p, to, power, half, D, on=None, color=AMBER, r=.12, blend=.7):
    l = bpy.data.lights.new('up', 'SPOT'); l.energy = power; l.spot_size = 2 * half; l.spot_blend = blend; l.shadow_soft_size = r; l.color = color; o = link(bpy.data.objects.new('up', l)); o.location = p; o.rotation_euler = (V(to) - V(p)).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = False
    if on: bake(l, 'energy', lambda t: power * on(t), D)
    return o
def lamp(p, power, D, on=None, color=AMBER, r=.08): l = bpy.data.lights.new('lamp', 'POINT'); l.energy = power; l.color = color; l.shadow_soft_size = r; o = link(bpy.data.objects.new('lamp', l)); o.location = p; on and bake(l, 'energy', lambda t: power * on(t), D); return o
def here(m): q = m('ShaderNodeNewGeometry', 0); return m('ShaderNodeMapping', Vector=q, Location=tuple(-v for v in G['at'])) if any(G['at']) else q  # a point in the palace's own metres, wherever it stands
def glazing(D, front, drum=False, power=1.5, wave=None):  # rooms with the lights on behind thin curtains; one window at a time
    m = Mat('room'); g = m('ShaderNodeSeparateXYZ', None, Vector=m('ShaderNodeTexCoord', 0)); p = m('ShaderNodeSeparateXYZ', None, Vector=here(m)); M = m.math
    if drum: a = M('FLOOR', M('MULTIPLY', M('ARCTAN2', p.outputs[0], M('MULTIPLY', p.outputs[1], -1.0)), 40 / (2 * math.pi))); rnd = m('ShaderNodeTexWhiteNoise', 0, dict(noise_dimensions='1D'), W=a); turn = M('MULTIPLY', M('ABSOLUTE', a), 1 / 20.0); when = M('ADD', M('MULTIPLY', turn, .8), M('MULTIPLY', rnd, .12)); lit = m.map(rnd, 0, 1, G['drum'], 1.0); x = M('FRACT', M('MULTIPLY', M('ARCTAN2', p.outputs[0], p.outputs[1]), 40 / (2 * math.pi))); z = m.map(p.outputs[2], 26.6, 29.2)
    else: rnd = m('ShaderNodeObjectInfo', 5); when = m('ShaderNodeTexWhiteNoise', 0, dict(noise_dimensions='1D'), W=M('MULTIPLY', rnd, 91.7)); lit = M('MULTIPLY', M('GREATER_THAN', rnd, G['dark']), m.map(rnd, .2, 1, G['lo'], 1.0)); x, z = g.outputs[0], g.outputs[2]; when = M('MULTIPLY', when, .88) if wave is None else M('ADD', M('ADD', p.outputs[0], 52.0), M('MULTIPLY', when, 5.0))
    f = m('ShaderNodeValue', None); keyed(f.outputs[0], front, D); on = m.map(M('SUBTRACT', f.outputs[0], when), 0.0, G['drumfade'] if drum else G['fade'], kind='LINEAR' if G['wave'] is None else 'SMOOTHSTEP')
    fold = m('ShaderNodeTexNoise', Vector=m('ShaderNodeCombineXYZ', X=M('MULTIPLY', x, 26.0 if not drum else 9.0), Y=M('MULTIPLY', z, .7), Z=M('MULTIPLY', rnd, 40.0)), Scale=1.0, Detail=3); edge = m.map(M('ABSOLUTE', M('SUBTRACT', x, .5)), .12, .5, 1.0, .42); fall = m.map(z, 0.0, 1.0, .40, 1.15, 'SMOOTHSTEP')
    e = M('MULTIPLY', M('MULTIPLY', M('MULTIPLY', m.map(fold, .3, .7, .62, 1.12), edge), fall), M('MULTIPLY', lit, on)); col = m.mix(fall, (1, .47, .16), (1, .66, .33))
    return m.pbr(Base_Color=(.012, .016, .024), Roughness=.06, Specular_IOR_Level=.6, Emission_Color=col, Emission_Strength=M('MULTIPLY', e, power))
def lines(D, run, power=9.0, along=False):  # the hidden strips under the cornices: the light runs out from the middle, round every corner
    m = Mat('strip'); p = m('ShaderNodeSeparateXYZ', None, Vector=here(m)); M = m.math; al = M('ADD', p.outputs[0], 52.0) if along else M('ADD', M('ABSOLUTE', p.outputs[0]), M('MAXIMUM', 0.0, M('ADD', p.outputs[1], 25.9))); f = m('ShaderNodeValue', None); keyed(f.outputs[0], run, D); k = m.map(M('SUBTRACT', f.outputs[0], al), 0.0, G['edge'], kind='LINEAR' if G['wave'] is None else 'SMOOTHSTEP')
    if G['low']: k = M('MAXIMUM', k, M('LESS_THAN', p.outputs[2], 27.0)); power = M('MULTIPLY', power, m.map(m('ShaderNodeCameraData', 2), 14.0, 60.0, .22, 1.0, 'SMOOTHSTEP'))  # the front is already lit; and a strip that passes close by must not dazzle
    return m.pbr(Base_Color=(.8, .7, .5), Roughness=.6, Emission_Color=AMBER, Emission_Strength=M('MULTIPLY', k, power))
def star8(m, x, y): M = m.math; ax, ay = M('ABSOLUTE', x), M('ABSOLUTE', y); return M('MINIMUM', M('MAXIMUM', ax, ay), M('MULTIPLY', M('ADD', ax, ay), .70711))  # two squares laid across each other
def marble(m, v, s=1.0, lo=(.50, .45, .37), hi=(.64, .59, .50), vein=(.25, .19, .13), amt=.55):
    M = m.math; a, b, c = m.noise(v, 1.1 * s, 9, .60), m.noise(v, 3.3 * s, 8, .6), m.noise(v, 2.3 * s, 10, .66); k = M('MULTIPLY', m.map(M('ABSOLUTE', M('SUBTRACT', a, .5)), 0, .030, 1, 0), m.map(b, .42, .68)); f = M('MULTIPLY', m.map(M('ABSOLUTE', M('SUBTRACT', c, .47)), 0, .012, 1, 0), m.map(a, .40, .62)); return m.mix(M('MULTIPLY', M('MAXIMUM', k, M('MULTIPLY', f, .7)), amt), m.mix(m.map(b, .3, .7), lo, hi), vein)
VERD, RUBY, BRASS = (.012, .040, .032), (.150, .010, .014), (.80, .52, .22)
def court(U=12.0, P=1.2):  # the forecourt: polished ivory marble, bands of dark green stone, an eight-pointed star where they cross and another in every field
    m = Mat('court'); M = m.math; v = m.obj(); q = m('ShaderNodeSeparateXYZ', None, Vector=v); X, Y = q.outputs[0], q.outputs[1]; lt = lambda a, b: M('LESS_THAN', a, b); fr = lambda a, d, o=0.0: M('MULTIPLY', M('SUBTRACT', M('FRACT', M('ADD', M('DIVIDE', a, d), o)), .5), d); AND, OR = (lambda a, b: M('MULTIPLY', a, b)), (lambda a, b: M('MAXIMUM', a, b)); NOT = lambda a: M('SUBTRACT', 1.0, a)
    cx, cy = fr(X, U, .5), fr(Y, U, .5); fx, fy = fr(X, U), fr(Y, U); D1, D2 = star8(m, cx, cy), star8(m, fx, fy); ln = M('MINIMUM', M('ABSOLUTE', cx), M('ABSOLUTE', cy)); tone = m('ShaderNodeTexWhiteNoise', 0, dict(noise_dimensions='2D'), Vector=m('ShaderNodeCombineXYZ', X=M('FLOOR', M('DIVIDE', X, P)), Y=M('FLOOR', M('DIVIDE', Y, P)))); jx, jy = M('SUBTRACT', P / 2, M('ABSOLUTE', fr(X, P))), M('SUBTRACT', P / 2, M('ABSOLUTE', fr(Y, P))); joint = lt(M('MINIMUM', jx, jy), .0022)
    band = AND(lt(ln, .30), NOT(lt(D1, 1.62))); green = OR(OR(band, AND(lt(D1, 1.50), NOT(lt(D1, .84)))), OR(AND(lt(D2, 3.10), NOT(lt(D2, 2.72))), lt(D2, .92))); ruby = lt(D1, .40); ring_ = lambda d, r, w=.028: lt(M('ABSOLUTE', M('SUBTRACT', d, r)), w); gold = OR(OR(OR(ring_(D1, 1.56), ring_(D1, .80)), OR(ring_(D2, 3.16), ring_(D2, 2.66))), OR(ring_(D2, .98), AND(ring_(ln, .33, .020), NOT(lt(D1, 1.60)))))
    c = m.mix(M('MULTIPLY', tone, .22), marble(m, v), (.40, .34, .27)); c = m.mix(green, c, marble(m, v, 1.6, VERD, (.022, .066, .052), (.16, .22, .19), .35)); c = m.mix(ruby, c, RUBY); c = m.mix(joint, c, (.10, .085, .07)); c = m.mix(gold, c, BRASS)
    soft = m.noise(v, .8, 4, .5); return m.pbr(Base_Color=c, Metallic=gold, Roughness=M('ADD', m.map(soft, .3, .7, .17, .27), M('MULTIPLY', joint, .3)), Specular_IOR_Level=.42)
def posts(D, P, on=None, h=2.7, power=0.0, r=.21, glow=14.0):  # the lamps of the court: a slim bronze stem, an opal globe
    br = Mat('stem').pbr(Base_Color=(.10, .065, .035), Roughness=.35, Metallic=1.0); op = Mat('opal'); op.pbr(Base_Color=(.9, .85, .75), Roughness=.4, Emission_Color=(1, .62, .30), Emission_Strength=glow); on and keyed(op.p.inputs['Emission Strength'], lambda t: glow * on(t), D)
    for i, (x, y) in enumerate(P):
        solid_rod((x, y, -.02), .16, .34, br); solid_rod((x, y, .3), .055, h - .3, br); solid_rod((x, y, h), .13, .06, br); bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=(x, y, h + .04 + r)); g = bpy.context.object; g.data.materials.append(op.m); g.data.shade_smooth()
        if power: lamp((x, y, h + .25), power, D, on, (1, .70, .40), .21).visible_glossy = False
def heaven(stars=1.0, dim=.30):
    W = bpy.context.scene.world; t = W.node_tree; N = t.nodes; bg = N['Background']; L = t.links; tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs[0], sp.inputs[0]); r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (.030 * dim, .046 * dim, .100 * dim, 1); r.color_ramp.elements[1].color = (.004 * dim, .007 * dim, .020 * dim, 1); r.color_ramp.elements[1].position = .5; L.new(sp.outputs[2], r.inputs[0])
    vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 95; L.new(tc.outputs[0], vo.inputs['Vector']); s1 = N.new('ShaderNodeMapRange'); s1.inputs[1].default_value = .055; s1.inputs[2].default_value = .015; L.new(vo.outputs['Distance'], s1.inputs[0]); se = N.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'], se.inputs[0]); br = N.new('ShaderNodeMapRange'); br.inputs[1].default_value = .72; br.inputs[2].default_value = 1.0; br.inputs[4].default_value = 1.6 * stars; L.new(se.outputs[0], br.inputs[0]); mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; L.new(s1.outputs[0], mu.inputs[0]); L.new(br.outputs[0], mu.inputs[1]); lp = N.new('ShaderNodeLightPath'); mc = N.new('ShaderNodeMath'); mc.operation = 'MULTIPLY'; L.new(mu.outputs[0], mc.inputs[0]); L.new(lp.outputs[0], mc.inputs[1])
    ad = N.new('ShaderNodeEmission'); ad = N.new('ShaderNodeMix'); ad.data_type = 'RGBA'; ad.blend_type = 'ADD'; ad.inputs[0].default_value = 1; L.new(r.outputs[0], ad.inputs[6]); co = N.new('ShaderNodeCombineColor'); [L.new(mc.outputs[0], co.inputs[i]) for i in range(3)]; L.new(co.outputs[0], ad.inputs[7]); L.new(ad.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = 1.0
G = dict(gain=1.0, dark=.20, lo=.45, drum=.55, win=None, room=None, wave=None, fade=.10, drumfade=.10, edge=3.5, spill=None, at=(0, 0, 0), low=False)  # how strongly the building is lit; the NavTech cut turns everything up (see bright)
PARTS = ('Terrace', 'Palace walls', 'Great colonnade', 'Windows and pilasters', 'Pavilion bows', 'Dome and drum', 'Ivory Elevation • terrace gardens')
def palace(D, col=None, run=None, win=None, dome=None, flag=None, beds=None, garden=True, along=False, wave=True, sky_=.30, stars=1.0, spill=5200):
    """col(t, x): each column's lamp; run(t): metres of cornice lit; win(t) 0..1; dome(t, a): lamps round the drum by angle 0..1; flag(t)"""
    one = lambda t, *a: 1.0; col, dome, flag, beds = col or one, dome or one, flag or one, beds or one; run = run or (lambda t: 200.0); win = G['win'] or win or (lambda t: 1.2); g = G['gain']; spill = spill * g
    with bpy.data.libraries.load(BLEND) as (src, dst): dst.collections = [c for c in PARTS if garden or 'gardens' not in c]; dst.objects = ['Amber lines on cornices • illustrative evening state']
    for c in dst.collections: bpy.context.scene.collection.children.link(c)
    st = dst.objects[0]; bpy.context.scene.collection.objects.link(st); st.parent = None; st.hide_render = False; st.data.materials.clear(); st.data.materials.append(lines(D, run, 9.0 * g, along=along)); [st.data.polygons.foreach_set('material_index', np.zeros(len(st.data.polygons), 'i4'))]
    bpy.context.view_layer.update(); room, ring = glazing(D, G['room'] or win, power=1.5 * g, wave=G['room']), glazing(D, win, True, 1.9 * g); O = [o for c in dst.collections for o in c.all_objects if o.type == 'MESH']
    for o in O:
        o.hide_render = False
        for s in o.material_slots:
            if s.material and s.material.name.startswith(('Blue-grey glazing', 'Fanlight glass')): s.link = 'OBJECT'; s.material = ring if o.name.startswith('Drum') else room
    ct = plane(480, 420, court()); ct.location = (0, -210, -.02); ct.name = 'court'
    C = sorted((box(o) for o in O if o.name.startswith('Great column')), key=lambda b: b[0].x)
    for a, b in C: x = (a.x + b.x) / 2; y = a.y; spot((x, y - .55, 2.62), (x, y + .75, 20), 2600 * g, math.radians(13), D, lambda t, x=x: col(t, x))
    X = [(a.x + b.x) / 2 for a, b in C]
    for x in [(p + q) / 2 for p, q in zip(X, X[1:])] + [-34.5, 34.5]: spot((x, -17.5, 2.6), (x, -16.3, 14), 900 * g, math.radians(38), D, lambda t, x=x: col(t, x), WARM, .2)
    for o in O:
        if o.name.startswith('Panelled giant'):
            a, b = box(o); x = (a.x + b.x) / 2
            if a.y < -18: spot((x, a.y - .55, 2.62), (x, a.y + .5, 20), 1500 * g, math.radians(16), D, lambda t, x=x: col(t, x))
    for s in (-1, 1): spot((s * 43.9, -20.0, 2.6), (s * 43.9, -18.8, 14), 900 * g, math.radians(38), D, lambda t, s=s: col(t, s * 43.9), WARM, .2)
    for i in range(24): a = (i + .5) / 24 * 2 * math.pi; ang = abs((a + math.pi) % (2 * math.pi) - math.pi) / math.pi; p = V((math.sin(a), -math.cos(a), 0)); spot(p * 11.2 + V((0, 0, 29.62)), p * 3.5 + V((0, 0, 34.5)), 420 * g, math.radians(48), D, lambda t, ang=ang: dome(t, ang), WARM, .22, 1.0)
    for s in (-1, 1): floods = spot((s * 15, -11, 25.6), (s * 2, -2, 33.0), 2600 * g, math.radians(26), D, lambda t: dome(t, .3), WARM, .4, 1.0); floods.name = 'flood'
    gold = bpy.data.collections.new('gold'); [gold.objects.link(o) for o in O if o.name.startswith(('Gilded', 'Dome •', 'Finial'))]
    if G['low']: [setattr(o.light_linking, 'receiver_collection', gold) for o in bpy.data.objects if o.name.startswith('flood')]  # the two floods are for the gold only: on the drum they left a smudge
    for p, w, h, e in (((0, -4, 50), 26, 26, 3900), ((-24, -26, 38), 14, 14, 1500), ((24, -26, 38), 14, 14, 2100)):  # what the gold sees: a lit haze over the roof, on the dome alone
        e *= g; l = bpy.data.lights.new('haze', 'AREA'); l.shape = 'ELLIPSE'; l.size, l.size_y = w, h; l.energy = e; l.color = (1, .57, .22); q = link(bpy.data.objects.new('haze', l)); q.location = p; q.rotation_euler = (V((0, 0, 32)) - V(p)).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = False; q.light_linking.receiver_collection = gold; bake(l, 'energy', lambda t, e=e: e * sum(dome(t, a) for a in (.05, .35, .65, .95)) / 4, D)
    spot((-4.5, -9.5, 28.0), (-2, .3, 40.8), 1500 * g, math.radians(15), D, flag, (1, .86, .66), .15, .8)
    brass = Mat('post').pbr(Base_Color=(.05, .04, .032), Roughness=.35, Metallic=1.0)
    for i, (x, y, z) in enumerate([(s * x, -31.15, .02) for x in (19.05, 27.55, 36.3, 44.9, 51.8) for s in (-1, 1)] + [(s * 12.6, -32.6, .0) for s in (-1, 1)] + [(s * 11.75, -25.75, 2.4) for s in (-1, 1)]):
        on = lambda t, x=x: beds(t, x); h = Mat('head'); e = h.pbr(Base_Color=(.8, .6, .4), Emission_Color=AMBER, Emission_Strength=0.0); keyed(h.p.inputs['Emission Strength'], lambda t: 26 * g * on(t), D); q = solid_rod((x, y, z), .07, .82, brass); q2 = solid_rod((x, y, z + .84), .095, .13, e); solid_rod((x, y, z + .98), .13, .035, brass); lamp((x, y, z + .92), 46 * g, D, on, AMBER, .10)
    for x in (-30, 0, 30):  # the lit front thrown back on to the court
        l = bpy.data.lights.new('spill', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = 30, 9; l.energy = spill; l.color = (1, .70, .40); q = link(bpy.data.objects.new('spill', l)); q.location = (x, -27.5, 13); q.rotation_euler = (V((x, -52, 0)) - V((x, -27.5, 13))).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = q.visible_glossy = False; bake(l, 'energy', lambda t, x=x: spill * (G['spill'] or col)(t, x), D)
    sun(D, (-46, -58, 66), (0, 0, 0), .17, 3.0, MOON); heaven(stars=stars, dim=sky_); wave and [flutter(o, D) for o in O if 'national flag' in o.name]; return O
def solid_rod(p, r, h, mat):
    n = 24; a = np.linspace(0, 2 * math.pi, n, endpoint=False); v = [(r * math.cos(k), r * math.sin(k), z) for z in (0, h) for k in a]; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]; me = bpy.data.meshes.new('rod'); me.from_pydata(v, [], f); me.materials.append(mat); o = link(bpy.data.objects.new('rod', me)); o.location = p; return o
def flutter(o, D):  # a light wind in the flag: long folds that travel from the staff to the free edge
    co = verts(o); M_ = o.matrix_world.copy(); w = np.array([(M_ @ V(c))[:] for c in co]); g = film.Geo(o, 'wind'); setattr_(o, 'away', np.clip(-.07 - w[:, 0], 0, 4)); a = g.attr('away'); T = g.value('time', lambda t: t, D); M = g.math; k = M('MULTIPLY', M('POWER', M('DIVIDE', a, 3.9), .8), 1.0)
    ph = M('SUBTRACT', M('MULTIPLY', a, 1.75), M('MULTIPLY', T, 5.2)); d = M('MULTIPLY', k, M('ADD', M('MULTIPLY', M('SINE', ph), .24), M('MULTIPLY', M('SINE', M('ADD', M('MULTIPLY', ph, 1.7), 1.1)), .09))); up = M('MULTIPLY', k, M('MULTIPLY', M('SINE', M('ADD', ph, .9)), .07)); L = M_.to_3x3().inverted() @ V((0, 1, 0)); g.move(Offset=g.xyz(M('MULTIPLY', d, L.x), M('MULTIPLY', d, L.y), M('ADD', M('MULTIPLY', d, L.z), up))).done()
@shot('qmt', 6.0)
def _(D):  # test views, everything lit; frame 0 1 2 3 4 5 s
    palace(D); P = [((-36, -42, 1.35), (4, -20, 12.5), 24), ((-15, -36, 27.6), (.6, 0, 33.6), 40), ((-3, -66, 1.5), (0, -15, 17), 24), ((-30, -31.5, 3.6), (4, -20, 15), 20), ((-8, -30, 26.6), (-1, 0, 33.2), 32), ((0, -150, 10), (0, 0, 19.5), 50)]; i = lambda t: min(5, int(t + 1e-4)); camera(D, lambda t: P[i(t)][0], lambda t: P[i(t)][1], lambda t: P[i(t)][2], None); bpy.context.scene.render.use_motion_blur = False

E8 = 1 / 12  # a sixteenth of the film's bar
@shot('qm1', 3.0)
def _(D):  # before the lights: stars and a dark front. Then column after column takes the light, away from us, one to a stroke, and the marble at our feet gives it back
    on = lambda x: 1 / 3 - .02 + round((x + 44) / 88 * 13) / 6; col = lambda t, x: strike(t - on(x)); beds = lambda t, x: strike(t - .04 - (x + 52) / 104 * 1.0)
    posts(D, [(x, -54) for x in range(-18, 90, 12)] + [(x, -78) for x in range(-6, 100, 12)], lambda t: strike(t - .5), power=420); palace(D, col, path([(0, -6), (.75, -6), (2.35, 112, bez(.35, .1, .55, 1)), (3, 116)]), path([(0, 0), (.9, 0), (2.7, 1.1, bez(.3, .1, .6, 1))]), None, None, beds, along=True, wave=False); e = bez(.25, .1, .45, 1)
    camera(D, lambda t: V((-42.5, -45.0, 1.25)).lerp(V((-31.5, -40.0, 1.55)), e(t / 3)), lambda t: V((-2, -22, 8.6)).lerp(V((6, -21, 10.6)), e(t / 3)), 24, None, shake=.004)
@shot('qm2', 2.0)
def _(D):  # up on the roof: the drum lights window by window from the front, the ribs take it up, and last the flag
    dome = lambda t, a: strike(t - .17 - a * .75); palace(D, None, path([(0, 10), (.08, 14), (1.0, 60, bez(.3, .1, .6, 1)), (2, 64)]), path([(0, 0), (.05, 0), (1.05, 1.1), (2, 1.1)]), dome, lambda t: strike(t - 1.0), None, garden=False); e = bez(.2, .1, .4, 1)
    camera(D, lambda t: V((-17.0, -36.5, 26.7)).lerp(V((-9.5, -36.0, 28.6)), e(t / 2)), lambda t: V((.2, 0, 32.6)).lerp(V((.2, 0, 34.6)), e(t / 2)), lambda t: lerp(40, 37, e(t / 2)), None, shake=.004)

def ledge():  # the balustrade of the court, a hand's breadth away: ivory marble polished to a mirror, a row of small stars let into it between two brass lines
    m = Mat('ledge'); M = m.math; v = m.obj(); q = m('ShaderNodeSeparateXYZ', None, Vector=v); X, Y = q.outputs[0], M('SUBTRACT', q.outputs[1], BAND); lt = lambda a, b: M('LESS_THAN', a, b); OR = lambda a, b: M('MAXIMUM', a, b); AND = lambda a, b: M('MULTIPLY', a, b); NOT = lambda a: M('SUBTRACT', 1.0, a); fr = lambda a, d, o=0.0: M('MULTIPLY', M('SUBTRACT', M('FRACT', M('ADD', M('DIVIDE', a, d), o)), .5), d); U = .072
    top = M('GREATER_THAN', m('ShaderNodeSeparateXYZ', None, Vector=m('ShaderNodeNewGeometry', 1)).outputs[2], .9); d = star8(m, fr(X, U), Y); e = star8(m, fr(X, U, .5), Y); ins = lt(M('ABSOLUTE', Y), .038); gold = OR(lt(M('ABSOLUTE', M('SUBTRACT', M('ABSOLUTE', Y), .0390)), .0009), AND(ins, OR(lt(M('ABSOLUTE', M('SUBTRACT', d, .0255)), .0006), lt(M('ABSOLUTE', M('SUBTRACT', e, .0070)), .0005)))); star = lt(d, .0255); ruby = OR(lt(e, .0070), lt(d, .0085)); field = AND(ins, NOT(star))
    c = marble(m, v, 7.0, (.56, .51, .43), (.70, .65, .56), (.30, .23, .16), .5); c = m.mix(AND(top, field), c, marble(m, v, 14, VERD, (.022, .066, .052), (.16, .22, .19), .3)); c = m.mix(AND(top, AND(ins, ruby)), c, RUBY); c = m.mix(AND(top, gold), c, BRASS)
    return m.pbr(Base_Color=c, Metallic=AND(top, gold), Roughness=m.map(m.noise(v, 14, 4, .5), .3, .7, .045, .085), Specular_IOR_Level=.55, Subsurface_Weight=.08, Subsurface_Radius=(.004, .003, .002), Subsurface_Scale=1.0, Coat_Weight=.6, Coat_Roughness=.02)
BAND = .086
def phone(D, page, spot, power, fly=None):  # the dome again, but this one is on glass: we draw back from the picture and the palace itself is standing behind the phone
    fly['palace'](D) if fly else palace(D, None, lambda t: 999.0, None, None, None, None, wave=False, sky_=.42); posts(D, [(x, y) for x in (-12, 12, 36) for y in range(-256, -40, 12)], h=.62, r=.13, glow=9, power=170); S_ = .15 / 1.4925; Z = .15 / 2 + .0004; P0 = V((0, 0, Z)); bpy.context.view_layer.update(); T_ = Matrix.Translation(V((-57, 282, -1.12)))
    for o in [o for o in bpy.context.scene.objects if o.parent is None]: o.matrix_world = T_ @ o.matrix_world  # the phone stays at the centre of the world, where numbers are finest; the palace moves
    yaw = math.radians(-7); seq = os.path.join(DATA, 'screens', page); n = len(os.listdir(seq))
    rt = empty('phone', P0); rt.scale = (S_,) * 3; rt.rotation_euler = (math.pi / 2 - math.radians(2.2), 0, yaw); dm = display(page + '/0001.png', power, n, begin=fly['start'] if fly else 0); iphone(dm, parent=rt); bpy.context.view_layer.update(); W_ = lambda px, py, z=.0445: rt.matrix_world @ V(((px - 201) * PT, (437 - py) * PT, z)); nrm = (rt.matrix_world.to_3x3() @ V((0, 0, 1))).normalized(); up_ = (rt.matrix_world.to_3x3() @ V((0, 1, 0))).normalized(); side = up_.cross(nrm)
    st = ledge(); [setattr(bar(r, 'cap', d, b, st), 'location', (0, 0, z)) for r, d, b, z in (((-2.4, -.62, 2.4, .205), .060, .010, -.030), ((-2.4, -.60, 2.4, .185), .030, .008, -.074), ((-2.4, -.55, 2.4, .13), 1.0, .004, -.58))]
    ph = bpy.data.collections.new('phone'); [ph.objects.link(o) for o in bpy.context.scene.objects if o.type == 'MESH' and (o.parent is rt or (o.parent and o.parent.parent is rt))]; print('phone parts', len(ph.objects))
    def soft(p, look, w, h, e, c, only=False): l = bpy.data.lights.new('soft', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = w, h; l.energy = e; l.color = c; q = link(bpy.data.objects.new('soft', l)); q.location = p; q.rotation_euler = (V(look) - V(p)).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = False; only and setattr(q.light_linking, 'receiver_collection', ph); return q
    soft(P0 + V((-.30, .16, .10)), P0, .05, .30, .22, (1, .66, .34), True); soft(P0 + V((.34, .10, .16)), P0, .06, .34, .16, (.50, .64, 1), True); soft(P0 + V((0, .10, .42)), P0, .40, .10, .12, (1, .78, .52)); soft((-.9, .55, .62), (-.05, .06, 0), .5, .25, 4.2, (1, .70, .40)); cg = bpy.data.collections.new('court'); cg.objects.link(bpy.data.objects['court']); q = soft((-57, 140, 48), (-57, 140.01, 0), 130, 230, 36000, (1, .68, .40)); q.visible_glossy = False; q.light_linking.receiver_collection = cg
    c0 = W_(*spot); a0 = c0 + nrm * .050; g = bez(.62, .0, .14, 1); k = lambda t: g(ramp(t, .25, 2.75)); far = lambda t: P0 + V((lerp(-.012, .034, bez(.35, .1, .5, 1)(ramp(t, .8, 5.5))), lerp(-.424, -.388, bez(.4, 0, .5, 1)(ramp(t, 1.8, 5.5))), .030)); lk = lambda t: P0 + V((lerp(-.044, -.050, ramp(t, 1, 5.5)), 0, .0015)); bpy.context.scene.render.motion_blur_shutter = .22
    if fly: return fly['go'](D, P0, far, lk, dm, W_)
    camera(D, lambda t: (a0 + nrm * .0022 * t).lerp(far(t), k(t)), lambda t: c0.lerp(lk(t), k(t)), lambda t: lerp(50, 46, k(t)), lambda t: lerp(8, 5.2, k(t)), lambda t: c0.lerp(W_(201, 380), k(t)), shake=0, up=lambda t: up_.lerp(V((0, 0, 1)), k(t)))
shot('qp', 5.0)(lambda D: phone(D, 'h1', (201, 602), 1.55))
shot('qpn', 5.0)(lambda D: phone(D, 'n1', (201, 742), float(os.environ.get('SCREEN', .85))))  # NavTech's own first screen: the ice instead of the dome
# ---- the NavTech cut: every window lit, all the lights at 90% of the model's own maximum (its sliders end at 2), and one smooth wave of light
FULL = dict(gain=float(os.environ.get('GAIN', 1.8)), dark=-1.0, lo=.88, drum=.88, wave=True, fade=22.0, drumfade=.34, edge=14.0, spill=None, at=(0, 0, 0), low=False)
@shot('qm1n', 3.0)
def _(D):  # the light walks along the front, away from us: columns, windows and cornice together, a column to a stroke
    at = lambda x: 1 / 3 - .06 + (x + 44) / 88 * 13 / 6; col = lambda t, x: rise(t - at(x)); w = lambda t: 8.0 + (t - 1 / 3 + .06) * 88 * 6 / 13; beds = lambda t, x: rise(t - .02 - (x + 52) / 104 * 1.0, .5)
    G.update(FULL, room=lambda t: w(t) + 2, spill=lambda t, x: sum(col(t, x + d) for d in range(-22, 23, 4)) / 12)
    posts(D, [(x, -54) for x in range(-18, 90, 12)] + [(x, -78) for x in range(-6, 100, 12)], lambda t: rise(t - .35, .7), power=420); palace(D, col, lambda t: w(t) - 3, None, None, None, beds, along=True, wave=False); e = bez(.25, .1, .45, 1)
    camera(D, lambda t: V((-42.5, -45.0, 1.25)).lerp(V((-31.5, -40.0, 1.55)), e(t / 3)), lambda t: V((-2, -22, 8.6)).lerp(V((6, -21, 10.6)), e(t / 3)), 24, None)
TAKE = 2.0  # seconds on the roof before the phone's own five
PAGE, WAKE = 1.0, 1.87  # when the page's own clock starts, and when the screen comes on
def take(D):  # one shot: the dome lights up, we glide back over the court, and the last light to come on is the phone in front of us
    T_ = V((-57, 282, -1.12)); ez = bez(.2, .1, .4, 1); dome = lambda t, a: rise(t - .06 - a * .62, .62)
    def scene(D): palace(D, None, path([(0, 6), (1.05, 64, bez(.3, .1, .6, 1)), (1.6, 999)]), path([(0, 0), (1.05, 1.36, bez(.3, .1, .6, 1)), (2, 1.36)]), dome, lambda t: rise(t - .82, .5), None, sky_=.42)
    G.update(FULL, room=lambda t: 400.0, at=(-57, 282, -1.12), low=True)
    def go(D, P0, far, lk, dm, W_):
        t0 = 1.16; ez2 = lambda x: x * x * (3 - 2 * x); roof = lambda t: V((-17.0, -36.5, 26.7)).lerp(V((-9.5, -36.0, 28.6)), ez(min(t, 2.6) / 2.6)) + T_; aim = lambda t: V((.2, 0, 32.6)).lerp(V((.2, 0, 34.6)), ez(min(t, 2.6) / 2.6)) + T_
        pace = path([(t0, 0.0), (1.56, 9.0), (1.67, 25.0), (1.785, 25.0), (1.86, 11.0), (2.02, 8.0), (9, 6.0)], ez2); X = np.linspace(0, 8, 8001); Y = np.array([pace(x) for x in X]); Y = np.r_[0, np.cumsum((Y[1:] + Y[:-1]) / 2 * .001)]
        back = lambda t: math.exp(-float(np.interp(t, X, Y)))  # how much of the way is still ahead: from rest, a whip across the court, and a soft landing on the stroke
        end = lambda t: far(t - TAKE); pos = lambda t: end(t).lerp(roof(t), back(t))
        def look(t):
            p = pos(t); w = 1 - bez(.45, 0, .30, 1)(ramp(t, t0 + .1, 2.15)); a = (aim(t).lerp(V((-46, 282, 15)), bez(.4, 0, .5, 1)(ramp(t, t0, 1.62))) - p).normalized(); b = (lk(t - TAKE) - end(t)).normalized(); return p + b.lerp(a, w).normalized()
        q = lambda t: bez(.45, 0, .25, 1)(ramp(t, 1.72, 2.00)); near = lambda t: (W_(201, 380) - pos(t)).length
        focus = lambda t: 1 / lerp(1 / 200.0, 1 / max(.2, near(t)), q(t)); e = dm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; on = float(os.environ.get('SCREEN', .85)); keyed(e, lambda t: on * ez2(ramp(t, WAKE, WAKE + .30)), D)
        cam = camera(D, pos, look, lambda t: lerp(lerp(40, 37, ez(min(t, 2) / 2)), 46, bez(.4, 0, .4, 1)(ramp(t, t0, 2.1))), 5.2, focus, sub=8); cam.cycles.motion_steps = 5; r = bpy.context.scene.render
        for k in range(int(D * FPS) + 1): r.motion_blur_shutter = lerp(.22, .95, ez2(ramp(k / FPS, 1.18, 1.50)) * (1 - ez2(ramp(k / FPS, 1.86, 2.10)))); r.keyframe_insert('motion_blur_shutter', frame=k)
    phone(D, 'n1', (201, 742), .85, dict(palace=scene, go=go, start=int(PAGE * FPS)))
shot('taken', 7.0)(take)
