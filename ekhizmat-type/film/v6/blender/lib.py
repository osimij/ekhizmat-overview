"""Camera, light, material and motion tools for the NavKhat film. Runs inside Blender 5.x."""
import bpy, json, math, os, struct
import numpy as np
from mathutils import Vector, Matrix, Euler
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.environ.get('NK_DATA', os.path.join(HERE, '..', 'data')); FPS = 24
G = json.load(open(os.path.join(DATA, 'glyphs.json')))
V3 = Vector
# ---------- time
clamp = lambda v, a=0.0, b=1.0: a if v < a else b if v > b else v
lerp = lambda a, b, t: a + (b - a) * t
ramp = lambda t, a, b: clamp((t - a) / (b - a)) if b != a else float(t >= a)
def bez(x1, y1, x2, y2):
    f = lambda a, b, t: 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
    def e(x):
        x = clamp(x); lo, hi = 0.0, 1.0
        for _ in range(26):
            m = (lo + hi) / 2
            if f(x1, x2, m) < x: lo = m
            else: hi = m
        return f(y1, y2, (lo + hi) / 2)
    return e
out_expo, io_soft, io_hard, in_fast, out_soft = bez(.16, 1, .3, 1), bez(.45, 0, .2, 1), bez(.76, 0, .18, 1), bez(.6, 0, .95, .5), bez(.22, .8, .36, 1)
def spring(t, f=3.2, d=9.0): return 0.0 if t <= 0 else 1 - math.exp(-d * t) * (math.cos(2 * math.pi * f * t) + d / (2 * math.pi * f) * math.sin(2 * math.pi * f * t))
def ring(t, f=7.0, d=9.0): return 0.0 if t <= 0 else math.exp(-d * t) * math.sin(2 * math.pi * f * t)
def hand(t, seed=0, a=1.0):  # a camera operator breathing
    return a * (math.sin(t * 1.7 + seed) * .5 + math.sin(t * 2.9 + seed * 2.3) * .3 + math.sin(t * 5.3 + seed * 4.1) * .12)
def path(keys, ease=io_soft):  # [(t, value), ...] with one ease between neighbours; value: number or tuple
    def f(t):
        if t <= keys[0][0]: return keys[0][1]
        for (a, u, *_), (b, v, *e) in zip(keys, keys[1:]):
            if t <= b: k = (e[0] if e else ease)(ramp(t, a, b)); return tuple(lerp(p, q, k) for p, q in zip(u, v)) if isinstance(u, tuple) else lerp(u, v, k)
        return keys[-1][1]
    return f
# ---------- scene
def start(dur, w=1920, h=1080, spp=128, lens=50, world=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; s.render.fps = FPS; s.frame_start = 0; s.frame_end = int(round(dur * FPS)) - 1
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.008; c.adaptive_min_samples = 32
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'ACCURATE'; c.denoising_use_gpu = True
    c.max_bounces = 10; c.diffuse_bounces = 3; c.glossy_bounces = 6; c.transmission_bounces = 8; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 6; c.blur_glossy = 0.3; c.caustics_reflective = False; c.caustics_refractive = False; c.seed = 3; c.use_animated_seed = True
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = 0.5; s.render.use_persistent_data = True; s.view_settings.view_transform = 'Raw'
    i = s.render.image_settings; i.file_format = 'OPEN_EXR'; i.color_depth = '16'; i.exr_codec = 'DWAB'; i.color_mode = 'RGB'
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; bg = W.node_tree.nodes.get('Background') or W.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (1, .95, .9, 1); bg.inputs[1].default_value = world
    if not W.node_tree.nodes.get('World Output'): o = W.node_tree.nodes.new('ShaderNodeOutputWorld'); W.node_tree.links.new(bg.outputs[0], o.inputs[0])
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
    return s
def link(o, parent=None): bpy.context.collection.objects.link(o); o.parent = parent; return o
def empty(name='e', loc=(0, 0, 0), parent=None): o = bpy.data.objects.new(name, None); o.location = loc; return link(o, parent)
def bake(o, prop, fn, dur, idx=-1, sub=2, pre=1):  # sample fn(t) onto keyframes, `sub` per frame, a little before and after the shot
    for k in range(-pre * sub, int(math.ceil(dur * FPS)) * sub + pre * sub + 1):
        f = k / sub; v = fn(f / FPS)
        if idx >= 0: getattr(o, prop)[idx] = v
        else: setattr(o, prop, v)
        o.keyframe_insert(prop, index=idx, frame=f)
def show(o, a, b, dur):  # visible only from second a to b
    for t, h in ((-1, True), (a, False), (b, True)): o.hide_render = h; o.keyframe_insert('hide_render', frame=round(t * FPS))
def camera(dur, pos, look, lens=50, fstop=2.8, focus=None, roll=None, shake=0.0, sub=2, up=None):
    """pos(t), look(t) -> points; focus(t) -> point or distance; lens may be a function"""
    cd = bpy.data.cameras.new('cam'); o = link(bpy.data.objects.new('cam', cd)); bpy.context.scene.camera = o; cd.dof.use_dof = fstop is not None; cd.clip_start = .005; cd.clip_end = 400; cd.sensor_width = 36
    fs = fstop if callable(fstop) else (lambda t: fstop); ln = lens if callable(lens) else (lambda t: lens); o.rotation_mode = 'QUATERNION'; last = None
    if fstop is not None: cd.dof.aperture_blades = 9; cd.dof.aperture_rotation = .3
    for k in range(-sub, int(math.ceil(dur * FPS)) * sub + sub + 1):
        f = k / sub; t = f / FPS; p, l = Vector(pos(t)), Vector(look(t))
        if shake: p += Vector((hand(t, 1, shake), hand(t, 5, shake * .5), hand(t, 9, shake))); l += Vector((hand(t, 13, shake), 0, hand(t, 21, shake)))
        d = l - p; q = d.to_track_quat('-Z', 'Y')
        if up: z = -d.normalized(); x = V3(up(t)).cross(z).normalized(); q = Matrix((x, z.cross(x), z)).transposed().to_quaternion()
        if roll: q = q @ Euler((0, 0, roll(t))).to_quaternion()
        if last and last.dot(q) < 0: q.negate()
        last = q.copy(); o.location = p; o.rotation_quaternion = q; o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f); cd.lens = ln(t); cd.keyframe_insert('lens', frame=f)
        if fstop is not None:
            z = focus(t) if focus else l; cd.dof.focus_distance = z if isinstance(z, (int, float)) else max(.01, (Vector(z) - p).dot(d.normalized())); cd.dof.keyframe_insert('focus_distance', frame=f); cd.dof.aperture_fstop = fs(t); cd.dof.keyframe_insert('aperture_fstop', frame=f)
    return o
def strip(loc, look, w, h, power, color=(1, .97, .93), dur=0, move=None, dim=None, aim=None, spread=180, hide=True, nofloor=False):
    """A studio strip light. move(t) -> location, dim(t) -> 0..1, aim(t) -> look point"""
    L = bpy.data.lights.new('strip', 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y = w, h; L.energy = power; L.color = color; dur = dur or (bpy.context.scene.frame_end + 1) / FPS; L.spread = math.radians(spread); o = link(bpy.data.objects.new('strip', L)); o.location = loc; o.visible_camera = not hide
    at = lambda p, l: (Vector(l) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    o.rotation_euler = at(loc, look)
    if move or aim: mv, am = move or (lambda t: loc), aim or (lambda t: look); bake(o, 'location', mv, dur); bake(o, 'rotation_euler', lambda t: at(mv(t), am(t)), dur)
    if dim: bake(L, 'energy', lambda t: power * dim(t), dur)
    if nofloor: o['nofloor'] = 1
    return o
def unmirror():  # keep flagged lights off the floor so no white slab shows in it
    fl = [o for o in bpy.data.objects if o.name.startswith('plane')]
    if not fl: return
    c = bpy.data.collections.new('nofloor'); [c.objects.link(o) for o in fl]
    for q in c.collection_objects: q.light_linking.link_state = 'EXCLUDE'
    for o in bpy.data.objects:
        if o.get('nofloor'): o.light_linking.receiver_collection = c
# ---------- geometry
def smooth(me, angle=None):
    me.shade_smooth()
    if angle is not None:  # flat caps stay flat: no shading creeps in from the rounded edge
        me.set_sharp_from_angle(angle=math.radians(angle)); n = np.empty(len(me.polygons) * 3, 'f4'); me.polygons.foreach_get('normal', n); me.polygons.foreach_set('use_smooth', np.abs(n.reshape(-1, 3)[:, 2]) < .9995)
def bezier(contours, name='g', depth=.1, bevel=.008, res=20, bres=5):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.resolution_u = res; c.render_resolution_u = res; c.extrude = max(0, depth / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = bres; c.offset = -bevel
    for pts in contours:
        s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = True
        for b, (l, p, r) in zip(s.bezier_points, pts): b.handle_left_type = b.handle_right_type = 'FREE'; b.co = (*p, 0); b.handle_left = (*l, 0); b.handle_right = (*r, 0)
    return c
def solid(contours, name='g', depth=.1, bevel=.008, mat=None, res=20, bres=5, parent=None, remesh=False):
    """A letter as a real object: rounded edge, flat face. Lies in local XY, thickness along Z."""
    c = bezier(contours, name, depth, bevel, res, bres); tmp = bpy.data.objects.new(name, c); link(tmp); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg)); bpy.data.objects.remove(tmp)
    o = bpy.data.objects.new(name, me); smooth(me, 40); me.materials.clear(); mat and me.materials.append(mat); return link(o, parent)
def rect(x0, y0, x1, y1):
    P = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; return [[[p, p, p] for p in P]]
def bar(r, name='line', depth=.1, bevel=.008, mat=None, parent=None): return solid(rect(*r), name, depth, bevel, mat, 6, 5, parent)
def grid(w, h, nx, ny, mat=None, name='grid', parent=None, both=False):  # nx*ny vertices, uv 0..1
    x = np.linspace(-w / 2, w / 2, nx); y = np.linspace(-h / 2, h / 2, ny); X, Y = np.meshgrid(x, y); V = np.stack([X, Y, X * 0], -1).reshape(-1, 3); i = np.arange((nx - 1) * (ny - 1)); a = i // (nx - 1) * nx + i % (nx - 1); F = np.stack([a, a + 1, a + nx + 1, a + nx], 1)
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F)) * 4); me.update(calc_edges=True); uv = me.uv_layers.new(name='uv'); u = np.stack([V[:, 0] / w + .5, V[:, 1] / h + .5], 1)[F.ravel()]; uv.data.foreach_set('uv', u.ravel()); me.validate(); me.shade_smooth(); mat and me.materials.append(mat); return link(bpy.data.objects.new(name, me), parent)
def plane(w, h, mat, loc=(0, 0, 0), rot=(0, 0, 0)): o = grid(w, h, 2, 2, mat, 'plane'); o.location = loc; o.rotation_euler = rot; return o
def tubes(n, seg, sides, mat, name='tubes'):  # n tubes of `seg` rings; positions come from a cache
    F = []; S = np.arange(sides); I = np.arange(seg - 1)
    a = (I[:, None] * sides + S[None]).ravel(); b = (I[:, None] * sides + (S[None] + 1) % sides).ravel(); q = np.stack([a, b, b + sides, a + sides], 1); F = (q[None] + (np.arange(n) * seg * sides)[:, None, None]).reshape(-1, 4); nv = n * seg * sides
    me = bpy.data.meshes.new(name); me.vertices.add(nv); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F)) * 4); me.update(calc_edges=True); me.shade_smooth(); me.materials.append(mat); at = me.attributes.new('tid', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.repeat(np.arange(n) / max(1, n - 1), seg * sides).astype('f')); return link(bpy.data.objects.new(name, me))
def cache(o, fn, dur, sub=2, pre=1, tag=None):  # vertex animation: fn(t) -> (nv,3), stored as PC2 and read back with motion blur
    n = len(o.data.vertices); fs = [k / sub for k in range(-pre * sub, int(math.ceil(dur * FPS)) * sub + pre * sub + 1)]; p = os.path.join(bpy.app.tempdir, (tag or o.name) + '.pc2')
    with open(p, 'wb') as f:
        f.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, n, float(fs[0]), 1.0 / sub, len(fs)))
        for q in fs: f.write(np.asarray(fn(q / FPS), dtype='<f4').reshape(n, 3).tobytes())
    pc2(o, p, sub, pre)
def pc2(o, p, sub=2, pre=1): m = o.modifiers.new('cache', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = p; m.interpolation = 'LINEAR'; m.play_mode = 'SCENE'; m.frame_start = -pre * sub; m.frame_scale = sub; m.forward_axis = 'POS_Y'; m.up_axis = 'POS_Z'; return m
def morph(fn, dur, name='m', depth=.2, bevel=.01, mat=None, parent=None, sub=2, res=14, bres=4, ref=None):
    """A letter whose outline changes: fn(t) -> contours. One topology, cached vertices, true motion blur."""
    def mesh(C): c = bezier(C, name, depth, bevel, res, bres); tmp = link(bpy.data.objects.new('tmp', c)); me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(tmp); bpy.data.curves.remove(c); return me
    def co(me): v = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', v); return v.reshape(-1, 3)
    root = empty(name, parent=parent); C = {}; N = [0]
    def at(t):
        k = round(t * FPS * sub)
        if k not in C: me = mesh(fn(t)); v = co(me); bpy.data.meshes.remove(me); N[0] = N[0] or len(v); assert len(v) == N[0], f'{name}: {len(v)} vertices, expected {N[0]}'; C[k] = v
        return C[k]
    first = None
    for f in range(int(round(dur * FPS))):  # faces are cut fresh every frame, vertices all come from one cache
        me = mesh(fn(f / FPS)); at(f / FPS); assert len(me.vertices) == N[0]; o = link(bpy.data.objects.new(f'{name}_{f}', me), root); smooth(me, 40); me.materials.clear(); mat and me.materials.append(mat)
        if first is None: cache(o, at, dur, sub, tag=name); first = o.modifiers[0].filepath
        else: pc2(o, first, sub)
        for q, h in ((-24, True), (f - .4, False), (f + .6, True)): o.hide_render = h; o.keyframe_insert('hide_render', frame=q)
    return root
# ---------- materials
class Mat:
    """Small node builder: m('ShaderNodeTexNoise', Scale=4, Vector=sock).outputs"""
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.t.nodes.new('ShaderNodeOutputMaterial')
    def __call__(s, kind, _out=0, _set=None, **inp):
        n = s.t.nodes.new(kind)
        for k, v in (_set or {}).items(): setattr(n, k, v)
        for k, v in inp.items(): s.put(n, k, v)
        return n if _out is None else n.outputs[_out]
    def put(s, n, k, v):
        i = n.inputs[int(k[1:])] if k[0] == 'i' and k[1:].isdigit() else n.inputs[k.replace('_', ' ')]
        if hasattr(v, 'is_output'): s.t.links.new(v, i)
        else: i.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and i.type == 'RGBA' else v
    def math(s, op, a, b=0.0, c=None, clampit=False): n = s('ShaderNodeMath', None, dict(operation=op, use_clamp=clampit), i0=a, i1=b); c is not None and s.put(n, 'i2', c); return n.outputs[0]
    def map(s, v, a, b, c=0.0, d=1.0, kind='LINEAR'): n = s('ShaderNodeMapRange', None, dict(clamp=True, interpolation_type=kind), i0=v, i1=a, i2=b, i3=c, i4=d); return n.outputs[0]
    def mix(s, f, a, b): n = s.t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; s.put(n, 'i0', f); s.t.links.new(a, n.inputs[6]) if hasattr(a, 'is_output') else setattr(n.inputs[6], 'default_value', (*a, 1)); s.t.links.new(b, n.inputs[7]) if hasattr(b, 'is_output') else setattr(n.inputs[7], 'default_value', (*b, 1)); return n.outputs[2]
    def obj(s, scale=(1, 1, 1)): return s('ShaderNodeMapping', Vector=s('ShaderNodeTexCoord', 3), Scale=scale)
    def uv(s, scale=(1, 1, 1)): return s('ShaderNodeMapping', Vector=s('ShaderNodeTexCoord', 2), Scale=scale)
    def noise(s, v, scale, detail=6, rough=.55, dist=0.0): return s('ShaderNodeTexNoise', Vector=v, Scale=scale, Detail=detail, Roughness=rough, Distortion=dist)
    def bump(s, h, dist, strength=1.0, normal=None): n = s('ShaderNodeBump', None, Height=h, Distance=dist, Strength=strength); normal and s.put(n, 'Normal', normal); return n.outputs[0]
    def pbr(s, **k): p = s('ShaderNodeBsdfPrincipled', None, **k); s.t.links.new(p.outputs[0], s.out.inputs[0]); s.p = p; return s.m
BONE, RED, INK = (.80, .755, .68), (.56, .003, .010), (.012, .011, .011)
def porcelain(tone=BONE, rough=.3, scale=1.0):  # fired, glazed, handled: soft bumps, tiny pits, uneven gloss
    m = Mat('porcelain'); v = m.obj(); a = m.noise(v, 2.2 * scale, 3); b = m.noise(v, 26 * scale, 6, .6); c = m.noise(v, 190 * scale, 4, .65); pit = m.map(m.noise(v, 60 * scale, 2, .4), .27, .31)
    col = m.mix(m.map(b, .35, .72), tuple(x * .93 for x in tone), tone); r = m.map(m.math('ADD', m.math('MULTIPLY', a, .5), m.math('MULTIPLY', c, .5)), .35, .65, rough - .07, rough + .12)
    n = m.bump(m.math('ADD', m.math('MULTIPLY', c, .5), m.math('MULTIPLY', pit, .6)), .0011 / scale, .55, m.bump(a, .010 / scale, .5)); return m.pbr(Base_Color=col, Roughness=r, Normal=n, Coat_Weight=.35, Coat_Roughness=.12, Subsurface_Weight=.12, Subsurface_Radius=(.03, .018, .010), Subsurface_Scale=.6)
def lacquer(tone=RED, rough=.22, glow=0.0, scale=1.0, coat=1.0):  # deep sprayed lacquer
    m = Mat('lacquer'); v = m.obj(); a = m.noise(v, 5 * scale, 3); c = m.noise(v, 240 * scale, 3); mat = m.pbr(Base_Color=tone, Roughness=m.map(c, .3, .7, rough - .05, rough + .06), Normal=m.bump(c, .0004 / scale, .5, m.bump(a, .004 / scale, .35)), Coat_Weight=coat, Coat_Roughness=.05, Coat_IOR=1.55)
    if glow: m.put(m.p, 'Emission Color', (1.0, .010, .022)); m.put(m.p, 'Emission Strength', glow)
    mat['p'] = m.p.name; return mat
def glow(mat): return mat.node_tree.nodes[mat['p']].inputs['Emission Strength']
def bakeglow(mat, fn, dur, sub=2):
    s = glow(mat)
    for k in range(-sub, int(math.ceil(dur * FPS)) * sub + sub + 1): s.default_value = fn(k / sub / FPS); s.keyframe_insert('default_value', frame=k / sub)
def table(tone=(.0045, .0042, .0042), rough=.16, scale=1.0):  # a black lacquer table: depth, dust, hairline scratches
    m = Mat('table'); v = m.obj(); a = m.noise(v, .9 * scale, 5, .6); b = m.noise(v, 7 * scale, 6, .62); dust = m.map(m.noise(v, 130 * scale, 2, .5), .735, .775); hair = m.map(m.noise(m.obj((1.5 * scale, 90 * scale, 1)), 3.0, 3, .5), .70, .74); hair = m.math('MULTIPLY', hair, m.map(m.noise(v, 1.3 * scale, 2), .5, .62))
    r = m.math('ADD', m.map(m.math('ADD', m.math('MULTIPLY', a, .6), m.math('MULTIPLY', b, .4)), .36, .66, rough * .55, rough * 1.55), m.math('MULTIPLY', m.math('MAXIMUM', dust, hair), .22)); col = m.mix(dust, tone, (.05, .047, .044))
    return m.pbr(Base_Color=col, Roughness=r, Specular_IOR_Level=.55, Normal=m.bump(m.math('MULTIPLY', dust, 1.0), .0012, .5, m.bump(b, .0012, .25)))
def steel(tone=(.33, .32, .31), rough=.34):  # cast, then drawn across an abrasive
    m = Mat('steel'); g = m.noise(m.obj((3, 260, 90)), 1.0, 5, .7); cast = m.noise(m.obj(), 34, 7, .68); wear = m.map(m.noise(m.obj(), 3.2, 6, .62), .44, .62); col = m.mix(m.math('MULTIPLY', wear, .75), tuple(x * .42 for x in tone), tone)
    return m.pbr(Base_Color=col, Metallic=1.0, Roughness=m.math('ADD', m.map(g, .3, .7, rough - .1, rough + .1), m.math('MULTIPLY', m.math('SUBTRACT', 1.0, wear), .16)), Anisotropic=.6, Normal=m.bump(m.math('ADD', m.math('MULTIPLY', g, .35), m.math('MULTIPLY', cast, .9)), .0022, .5))
def stone(tone=(.66, .61, .54)):  # honed travertine: soft beds, clouding, fine open pores strung along them
    m = Mat('stone'); warp = m.noise(m.obj((1, 1, 1)), 1.6, 4, .55); v = m('ShaderNodeVectorMath', 0, dict(operation='ADD'), i0=m.obj((.5, 7, .5)), i1=m('ShaderNodeCombineXYZ', X=0.0, Y=m.math('MULTIPLY', warp, 1.5), Z=0.0)); bed = m.noise(v, 1.6, 8, .66, .25); cloud = m.noise(m.obj(), 6, 9, .64, .5); fine = m.noise(m.obj(), 210, 5, .72)
    zone = m.map(bed, .47, .60); pore = m.math('MULTIPLY', m.map(m.noise(m.obj((26, 95, 30)), 1.0, 6, .68, .6), .425, .355), zone); micro = m.map(m.noise(m.obj((70, 150, 70)), 1.0, 3, .6), .36, .30); hole = m.math('MAXIMUM', pore, m.math('MULTIPLY', micro, .6)); k = m.map(m.math('ADD', m.math('MULTIPLY', bed, .62), m.math('MULTIPLY', cloud, .38)), .36, .64)
    col = m.mix(m.math('MULTIPLY', hole, .85), m.mix(k, tuple(x * y for x, y in zip(tone, (.66, .60, .52))), tone), tuple(x * .22 for x in tone)); return m.pbr(Base_Color=col, Roughness=m.map(fine, .3, .7, .34, .58), Normal=m.bump(m.math('SUBTRACT', m.math('MULTIPLY', fine, .10), hole), .006, .8), Subsurface_Weight=.08, Subsurface_Radius=(.03, .022, .015), Subsurface_Scale=.5)
def frost(tone=(.96, .97, .97), rough=.22, trans=1.0): m = Mat('frost'); v = m.obj(); c = m.noise(v, 120, 4, .6); a = m.noise(v, 3, 3); return m.pbr(Base_Color=tone, Transmission_Weight=trans, IOR=1.47, Roughness=m.map(a, .35, .65, rough - .08, rough + .08), Normal=m.bump(c, .0008, .4))
def plaster(tone=(.78, .745, .69)):  # cast gypsum, dry and chalky, air bubbles
    m = Mat('plaster'); v = m.obj(); a = m.noise(v, 4, 6, .6); b = m.noise(v, 70, 8, .72); bub = m.map(m('ShaderNodeTexVoronoi', 0, dict(feature='F1'), Vector=v, Scale=34), .05, .11); bub = m.math('MAXIMUM', bub, m.map(m.noise(v, 9, 3), .52, .5)); return m.pbr(Base_Color=m.mix(m.map(a, .35, .7), tuple(x * .86 for x in tone), tone), Roughness=.86, Normal=m.bump(m.math('ADD', m.math('MULTIPLY', b, .5), bub), .0045, .75, m.bump(a, .012, .5)))
def dust(dur, box, n=220, size=(.0006, .0019), seed=4, drift=(.03, 0, .05)):  # motes in the beam
    r = np.random.default_rng(seed); m = Mat('mote').pbr(Base_Color=(.7, .66, .6), Roughness=.7); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); me = bpy.context.object.data; bpy.data.objects.remove(bpy.context.object); me.materials.append(m); me.shade_smooth(); lo, hi = np.array(box[0]), np.array(box[1])
    for i in range(int(n * .55)):
        o = link(bpy.data.objects.new('mote', me)); s = r.uniform(*size); o.scale = (s, s * r.uniform(.5, 1), s); p = lo + (hi - lo) * r.random(3); d = np.array(drift) * r.normal(1, .6, 3); o.location = p; o.keyframe_insert('location', frame=-1); o.location = p + d * dur; o.keyframe_insert('location', frame=dur * FPS + 1)
