# real cloth simulation, stored as vertex caches: blender -b -P cloth_bake.py -- whip|pull   -> data/cloth_*.pc2 (one sample per frame)
import bpy, sys, os, struct, math, time, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib; from lib import *
name = sys.argv[sys.argv.index('--') + 1]; CFG = dict(whip=dict(w=2.6, h=1.7, nx=235, ny=155, pre=6, n=54), pull=dict(w=.66, h=.78, nx=151, ny=179, pre=34, n=44))[name]
w, h, nx, ny, pre, n = (CFG[k] for k in ('w', 'h', 'nx', 'ny', 'pre', 'n')); T = (pre + n) / 24; s = lib.start(T, 64, 36, 1); s.frame_start = 1; s.frame_end = pre + n + 1; o = lib.grid(w, h, nx, ny); X0 = np.empty(nx * ny * 3, 'f4'); o.data.vertices.foreach_get('co', X0); X0 = X0.reshape(-1, 3); u = X0[:, 0] / w + .5; v = X0[:, 1] / h + .5
if name == 'whip':
    pin = np.where(u < .012)[0]
    def rest(t):  # the edge is snapped like someone shaking out a cloth
        t = t - pre / 24; P = X0.copy(); y = v[pin] - .5; ph = t - .05 * np.sin(v[pin] * 5) - .06 * v[pin]; e = np.where(ph > 0, np.sin(np.clip(ph, 0, 9) * 2 * np.pi * 1.55) * np.exp(-.55 * np.clip(ph, 0, 9)), 0); P[pin, 2] = .40 * e + .10 * np.sin(v[pin] * 13 + 5 * t) * np.clip(t * 3, 0, 1); P[pin, 0] += .16 * np.abs(e) - .06; P[pin, 1] += -.22 * (v[pin] - .5) * np.clip(t * 2, 0, 1) + .05 * np.sin(t * 4 + v[pin] * 6); return P
    grav, wind = -1.6, (2.4, .6)
else:
    pin = np.where((u > .988) & (np.abs(v - .5) < .42))[0]
    def rest(t):  # settles on the phone, then the near edge is taken and pulled away
        t = t - pre / 24; P = X0.copy(); P[:, 2] += .19; g = io_soft(clamp((t + pre / 24) / 1.0)); P[pin, 2] -= .275 * g; P[pin, 0] -= .232 * g; q = max(0, t - .08); k = .5 * 6.0 * q * q; P[pin, 0] += k; P[pin, 2] += k * .42 + .05 * np.sin(v[pin] * 7 + q * 9) * min(1, q * 5); P[pin, 1] += (v[pin] - .5) * -k * .22; return P
    grav, wind = -9.8, None
cache(o, rest, T, 1, tag='rest_' + name); o.modifiers[0].frame_start = -1 + 1
vg = o.vertex_groups.new(name='pin'); vg.add([int(i) for i in pin], 1.0, 'REPLACE'); s.gravity = (0, 0, grav)
m = o.modifiers.new('cloth', 'CLOTH'); c = m.settings; c.quality = 7; c.mass = .11; c.tension_stiffness = c.compression_stiffness = 14; c.shear_stiffness = 4; c.bending_stiffness = .0015 if name == 'whip' else .0012; c.tension_damping = c.compression_damping = 4; c.shear_damping = 3; c.bending_damping = .2; c.air_damping = 1.1 if name == 'whip' else .6; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1; k = m.collision_settings; k.use_collision = name == 'pull'; k.distance_min = .0035; k.collision_quality = 3; k.use_self_collision = False; k.self_distance_min = .004
if name == 'pull':  # the phone it covers: 71.9 x 150 x 8.75 mm, scaled 2x, leaning back
    bpy.ops.mesh.primitive_cube_add(size=1); b = bpy.context.object; b.scale = (.150, .300, .0175); b.rotation_euler = (0, 0, 0); b.location = (0, 0, .15); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); bv = b.modifiers.new('b', 'BEVEL'); bv.width = .008; bv.segments = 3; b.modifiers.new('col', 'COLLISION'); b.collision.thickness_outer = .003; b.collision.cloth_friction = 12
if wind: bpy.ops.object.effector_add(type='WIND', rotation=(0, math.radians(80), 0)); e = bpy.context.object.field; e.strength, e.noise = wind; bpy.ops.object.effector_add(type='TURBULENCE'); f = bpy.context.object.field; f.strength = 3.4; f.size = .28; f.flow = .5
pc = m.point_cache; pc.frame_start = 1; pc.frame_end = s.frame_end; t0 = time.time(); F = []
for f in range(1, s.frame_end + 1):
    s.frame_set(f); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = np.empty(nx * ny * 3, 'f4'); e.data.vertices.foreach_get('co', q); F.append(q.copy())
    if f % 10 == 0: r = q.reshape(-1, 3); print('SIM', f, f'{time.time() - t0:.0f}s', r.min(0).round(2), r.max(0).round(2), flush=True)
F = F[pre - 1:]; p = os.path.join(lib.DATA, f'cloth_{name}.pc2')
with open(p, 'wb') as fo: fo.write(struct.pack('<12siiffi', b'POINTCACHE2\0', 1, nx * ny, -1.0, 1.0, len(F))); [fo.write(q.astype('<f4').tobytes()) for q in F]
print('WROTE', p, len(F), os.path.getsize(p) // 1048576, 'MB')
