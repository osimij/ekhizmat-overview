"""Линейный рисунок головы для сверки лица в АРМ ЦОН → apps/tson/assets/face-lines.bin

Основа — открытый 3D-скан «Body Male - Realistic» (Dan Ulrich) из набора
Blender «Human Base Meshes», лицензия CC0. Портрет ничей: череп, челюсть и шея
смягчены, волос, бровей и век нет, поэтому лицо не мужское и не женское. Контур
головы и шеи посчитан для сетки поворотов, черты лица и уши — по одной
трёхмерной кривой.

Запуск (секунд двадцать):
  blender -b --factory-startup human_base_meshes_bundle.blend -P scripts/build-face-lines.py

Запись файла читает apps/tson/js/face-model.js; меняете её здесь — меняйте и там.
Оси: x вправо, y вверх, z к зрителю; зрачки на y = 0, подбородок около −1.
"""
import os
import bpy, numpy as np

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'apps/tson/assets/face-lines.bin')
NAME = 'GEO-body_male_realistic'
EYE, SCALE = np.array([-2.2643, -.1222, 1.5737]), 8.6   # середина между зрачками и размер головы
AXIS = -.62                                             # ось поворота — середина головы
YAWS, PITCHES = np.linspace(-.48, .48, 13), np.linspace(-.2, .2, 5)
RIM, NECK, LINE = 120, 22, 32                           # точек в контуре, в линии шеи и в черте лица
UNIT = 8192


def blur(a, s, wrap=False):
    k = np.arange(-int(4 * s) - 1, int(4 * s) + 2)
    w = np.exp(-.5 * (k / s) ** 2)
    return np.convolve(np.pad(a, len(k) // 2, mode='wrap' if wrap else 'edge'), w / w.sum(), 'valid')


def load():
    """Сетка из набора, без всего ниже плеч."""
    scene = bpy.data.scenes.new('scan')
    bpy.context.window.scene = scene
    o = bpy.data.objects[NAME]
    scene.collection.objects.link(o)
    o.hide_viewport = False
    for m in o.modifiers:
        if m.type == 'MULTIRES':
            m.levels = 3
    bpy.context.view_layer.update()
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    me.calc_loop_triangles()
    v = np.empty(len(me.vertices) * 3, 'f4')
    me.vertices.foreach_get('co', v)
    M = np.array(o.matrix_world)
    v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    t = np.empty(len(me.loop_triangles) * 3, 'i4')
    me.loop_triangles.foreach_get('vertices', t)
    t = t.reshape(-1, 3)
    p = np.stack([v[:, 0] - EYE[0], v[:, 2] - EYE[2], EYE[1] - v[:, 1]], 1) * SCALE
    t = t[p[t].min(1)[:, 1] > -3.2]
    u, inv = np.unique(t, return_inverse=True)
    v, t = p[u].astype('f8'), inv.reshape(-1, 3)
    c = v[t]
    f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, t[:, k], f)
    n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
    return v, (n if n[np.argmax(v[:, 2])][2] > 0 else -n), t


V, N, T = load()
# --- ничей портрет: череп чуть ниже и у́же, челюсть мягкая, шея тонкая
V[:, 1] = np.where(V[:, 1] > .2, .2 + (V[:, 1] - .2) * .90, V[:, 1])
V[:, 0] *= np.interp(V[:, 1], [-3, -1.7, -1.3, -1.05, -.80, -.45, -.1, .3, .6, .9], [.95, .92, .82, .86, .94, .965, .945, .915, .93, .95])
x, y, z = V.T


def turn(p, yaw, pitch):
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
    d = p[:, 2] * cy - p[:, 0] * sy
    return np.stack([p[:, 0] * cy + p[:, 2] * sy, p[:, 1] * cp - d * sp, d * cp + p[:, 1] * sp], 1)


pivot = np.array([0, 0, AXIS])

# --- голова без шеи и ушей: нижний край идёт по челюсти к мочке
jaw = np.interp(z, [-1.5, -.80, -.70, -.60, -.50, -.32, -.12, .02, .1], [-.36, -.36, -.46, -.63, -.78, -.93, -1.02, -1.08, -1.3])
ear = (np.abs(x) > .565) & (y < .13) & (y > -.47) & (z > -1) & (z < -.56) & (np.abs(x) > .59 + .25 * (np.clip(z, -1, -.8) + .8))
head = (y > jaw) & (np.abs(x) < .95) & ~ear
E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
E = E[(E[:, 0] < E[:, 1]) & head[E].all(1)]
own = np.where(head)[0]
place = np.full(len(V), -1)
place[own] = np.arange(len(own))
E = place[E]


def rim(yaw, pitch):
    """Контур головы: где поверхность отворачивается от зрителя, самое дальнее от центра."""
    p, nz = turn(V[own] - pivot, yaw, pitch), turn(N[own], yaw, pitch)[:, 2]
    a, b = nz[E[:, 0]], nz[E[:, 1]]
    m = (a > 0) != (b > 0)
    w = (a[m] / (a[m] - b[m]))[:, None]
    edge = p[E[m, 0]] * (1 - w) + p[E[m, 1]] * w
    c = turn(np.array([[0, -.12, .2]]), yaw, pitch)[0, :2]
    q = np.concatenate([edge, p])[:, :2] - c
    F = RIM * 6
    k = (np.arctan2(q[:, 1], q[:, 0]) % (2 * np.pi) / (2 * np.pi) * F).astype(int) % F
    r = np.zeros(F)
    np.maximum.at(r, k, np.hypot(*q.T))
    bad = r < .3
    r[bad] = np.interp(np.where(bad)[0], np.where(~bad)[0], r[~bad])
    wave = np.fft.rfft(r)
    wave *= np.exp(-(np.arange(len(wave)) / 5.5) ** 4)            # остаются только плавные изгибы
    r = np.fft.irfft(wave, F)[::6]
    th = (np.arange(RIM) * 6 + .5) / F * 2 * np.pi
    return np.stack([c[0] + r * np.cos(th), c[1] + r * np.sin(th)], 1)


body = np.where((y < -.34) & (y > -1.85) & (np.abs(x) < 1.75) & (y < jaw + .03))[0]


def neck(yaw, pitch):
    """Левая и правая линии от уха к плечу."""
    p = turn(V[body] - pivot, yaw, pitch)
    rows = np.linspace(-.40, -1.62, NECK * 2)
    ends = np.array([[f(p[np.abs(p[:, 1] - r) < .018][:, 0]) for r in rows] for f in (np.min, np.max)])
    return [np.stack([blur(e, 2.2), rows], 1)[np.linspace(0, len(rows) - 1, NECK).round().astype(int)] for e in ends]


# --- черты лица лежат на поверхности: высота берётся с самой сетки
CELL = .012
f = (z > -.7) & (np.abs(x) < .7) & (y > -1.1)
Z = np.full((200, 122), -9.)
np.maximum.at(Z, (((y[f] + 1.12) / CELL).astype(int), ((x[f] + .72) / CELL).astype(int)), z[f])
for _ in range(6):
    g = Z.copy()
    for s in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        g = np.where(g < -5, np.roll(Z, s, (0, 1)), g)
    Z = g


def depth(a, b):
    u, v = (np.asarray(a, float) + .72) / CELL - .5, (np.asarray(b, float) + 1.12) / CELL - .5
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    u, v = u - i, v - j
    return (Z[j, i] * (1 - u) + Z[j, i + 1] * u) * (1 - v) + (Z[j + 1, i] * (1 - u) + Z[j + 1, i + 1] * u) * v


def on(a, b, s=2.5, up=.005):
    return np.stack([a, b, blur(depth(a, b), s) + up], 1)


u = np.linspace(-1, 1, 64)
lines = []
for s in (1, -1):
    a = np.linspace(1.35, -1.45, 64)
    lines += [np.stack([s * (.545 + .100 * np.cos(a)), -.150 + .150 * np.sin(a), -.60 - .15 * np.cos(a)], 1),   # ухо
              np.stack([s * (.240 + 0 * u), .066 * u, .10 + 0 * u], 1),                                         # глаз
              np.stack([s * (.240 + .080 * u), -.030 + .066 * np.sqrt(1 - (.97 * u) ** 2), .10 - .02 * u * u], 1)]   # он же, когда улыбается
# нос: спинка и крючок в одну сторону; в какую — решает поворот головы
tip = depth(0, -.30)
h = np.linspace(0, 1, 64)
ny = np.interp(h, [0, .62, .74, .86, 1], [-.075, -.295, -.345, -.372, -.362])
nx = np.interp(h, [0, .62, .74, .86, 1], [0, 0, -.012, -.055, -.112])
nz = np.interp(h, [0, .2, .4, .62, .74, .86, 1], [*depth(np.zeros(3), np.array([-.075, -.14, -.21])), tip, tip - .035, tip - .10, tip - .19])
lines.append(np.stack([blur(nx, 3), blur(ny, 3), blur(nz, 3)], 1))
m = .200 * u                                            # рот
lines.append(on(m, -.640 + .056 * np.abs(u) ** 2.1, 5, .004))


def even(c):
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    return np.stack([np.interp(np.linspace(0, d[-1], LINE), d, c[:, i]) for i in range(3)], 1)


# порядок в файле: для каждого поворота и наклона — контур, шея слева, шея справа; затем черты
data = [np.concatenate([rim(a, b), *neck(a, b)]) for a in YAWS for b in PITCHES] + [even(c) - pivot for c in lines]
flat = np.concatenate([d.ravel() for d in data])
np.round(flat * UNIT).astype('<i2').tofile(OUT)
print('written', OUT, os.path.getsize(OUT), 'lines', len(lines))
