"""Embroidery down to the fibre: a stitch is a bundle of silk filaments, the cloth is woven yarn by yarn. Nothing is a texture."""
from film import *; import film
C = crafts.C
def strands(P, r, mat, name, **at):  # P: (n, pts, 3) -> one hair curve each; r: (n, pts); extra attributes per point (n, pts) or colours per curve (n, 3)
    n, q = P.shape[:2]; h = bpy.data.hair_curves.new(name); h.add_curves([q] * n); h.attributes['position'].data.foreach_set('vector', np.asarray(P, 'f4').ravel()); a = h.attributes.get('radius') or h.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.broadcast_to(r, (n, q)).astype('f4').ravel())
    for k, v in at.items():
        v = np.asarray(v, 'f4')
        if v.ndim == 2 and v.shape[1] == 3 and k == 'dye': h.attributes.new(k, 'FLOAT_COLOR', 'CURVE').data.foreach_set('color', np.concatenate([v, np.ones((n, 1), 'f4')], 1).ravel())
        else: h.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.broadcast_to(v if v.ndim == 2 else v[:, None], (n, q)).astype('f4').ravel())
    h.materials.append(mat); o = link(bpy.data.objects.new(name, h)); s = bpy.context.scene; s.cycles_curves.shape = 'THICK'; s.cycles_curves.subdivisions = 2; return o
def silkmat(rough=.40, spec=.42, sheen=.12):
    m = Mat('silk'); c = m('ShaderNodeAttribute', 0, dict(attribute_name='dye')); rnd = m('ShaderNodeHairInfo', None); v = m('ShaderNodeVectorMath', 0, dict(operation='SCALE'), i0=c, Scale=m.map(rnd.outputs['Random'], 0, 1, .74, 1.16)); return m.pbr(Base_Color=v, Roughness=m.map(rnd.outputs['Random'], 0, 1, rough - .06, rough + .10), Specular_IOR_Level=spec, Sheen_Weight=sheen, Sheen_Roughness=.4, Sheen_Tint=(1, .96, .9), Transmission_Weight=0.0)
def floss(A, col, order, R, F=16, seg=7, turns=9.0, arch=.10, top=.013, seed=1, base=0.0, mat=None, flat=.78, name='floss', keep=None):
    """A: (n, k, 3) centre lines (k >= 2) or (n, 2, 2) pairs of ends. Each becomes F filaments, gently twisted, entering the cloth at both ends"""
    rng = np.random.default_rng(seed); A = np.asarray(A, 'f8'); n = len(A); t = np.linspace(0, 1, seg)
    if A.shape[-1] == 2: d = A[:, 1] - A[:, 0]; L = np.linalg.norm(d, axis=1); z = np.minimum(top, arch * L)[:, None] * np.sin(math.pi * t)[None] ** .6 + np.broadcast_to(np.asarray(base, 'f8'), n)[:, None]; c = np.concatenate([A[:, :1] + d[:, None] * t[None, :, None], z[..., None]], -1)
    else:
        s = t * (A.shape[1] - 1); i = np.minimum(s.astype(int), A.shape[1] - 2); f = (s - i)[None, :, None]; c = A[:, i] * (1 - f) + A[:, i + 1] * f; L = np.linalg.norm(A[:, -1] - A[:, 0], axis=1); c[..., 2] += np.broadcast_to(np.asarray(base, 'f8'), n)[:, None]
    g = np.gradient(c, axis=1); g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9; w = np.stack([-g[..., 1], g[..., 0], np.zeros(g.shape[:2])], -1); w /= np.linalg.norm(w, axis=-1, keepdims=True) + 1e-9; u = np.cross(g, w); u *= np.sign(u[..., 2:3] + 1e-9)
    rr = np.sqrt((np.arange(F) + rng.uniform(.1, .9, (n, F))) / F) * .86; th = rng.uniform(0, 2 * math.pi, (n, 1)) + np.arange(F) * 2.399963 + rng.uniform(-.25, .25, (n, F)); tw = (turns * L * rng.uniform(.7, 1.3, n))[:, None, None] * t[None, None]; an = th[..., None] + tw + rng.normal(0, .10, (n, F, seg)); prof = (.50 + .50 * np.sin(math.pi * np.clip(t, .02, .98)) ** .45); R_ = np.broadcast_to(np.asarray(R, 'f8'), n)[:, None, None] * rr[..., None] * prof * (1 + rng.normal(0, .05, (n, F, seg)))
    P = c[:, None] + w[:, None] * (R_ * np.cos(an) * 1.18)[..., None] + u[:, None] * (R_ * np.sin(an) * flat)[..., None]; P[:, :, 0, 2] -= .006; P[:, :, -1, 2] -= .006; q = n * F; fr = np.broadcast_to(np.asarray(R, 'f8'), n)[:, None, None] * 1.32 / math.sqrt(F) * rng.uniform(.82, 1.12, (n, F, 1)) * np.where((t < .01) | (t > .99), .7, 1)
    return strands(P.reshape(q, seg, 3), np.broadcast_to(fr, (n, F, seg)).reshape(q, seg), mat or silkmat(), name, dye=np.repeat(np.asarray(col), F, 0) * rng.uniform(.93, 1.07, (q, 1)), ord=np.repeat(np.asarray(order), F), u=np.broadcast_to(t, (q, seg)))
def sew(o, sewn, D, span=.05, loop=.10, lean=(0, 0)):  # a stitch runs through the cloth from its first hole to its second, a loop of slack, then drawn tight
    g = Geo(o); M = g.math; k = g.map(M('SUBTRACT', g.value('sewn', sewn, D), g.attr('ord')), 0.0, span); u = g.attr('u'); on = g.map(M('SUBTRACT', M('MULTIPLY', k, 2.1), u), 0.0, .10); sl = M('SUBTRACT', 1.0, k); s = M('MULTIPLY', M('MULTIPLY', M('MULTIPLY', sl, sl), M('SINE', M('MULTIPLY', u, math.pi))), loop); g.move(Offset=g.xyz(M('MULTIPLY', s, lean[0]), M('MULTIPLY', s, lean[1]), s)); g.store('radius', M('MULTIPLY', g.attr('radius'), on)).done(); return o
def yarn(tone, tone2, rough=.62):  # cotton: matt, each yarn its own depth of dye, a little lighter on the crowns
    m = Mat('yarn'); r = m('ShaderNodeHairInfo', None).outputs['Random']; cl = m.noise(m.obj(), 1.7, 5, .6); return m.pbr(Base_Color=m.mix(m.math('ADD', m.math('MULTIPLY', r, .55), m.math('MULTIPLY', m.map(cl, .3, .7), .45)), tone, tone2), Roughness=rough, Specular_IOR_Level=.32, Sheen_Weight=.35, Sheen_Roughness=.45, Sheen_Tint=tuple(min(1, .35 + 2.4 * c) for c in tone2))
def weave(w, h, pitch, mat, ply=1, sub=2, at=(0, 0), z=-.004, amp=.42, fuzz=0, seed=5, relief=None):  # plain weave, warp over weft; ply > 1 twists each yarn from finer ones
    rng = np.random.default_rng(seed); out = []
    for ax, (A, B) in enumerate(((w, h), (h, w))):
        n, m = int(A / pitch), int(B / pitch); a = (np.arange(n) - (n - 1) / 2) * pitch; k = np.arange(m * sub + 1) / sub; b = (k - m / 2) * pitch; pr = a[:, None] + pitch * .10 * np.cumsum(rng.normal(0, .16, (n, len(k))), 1) * .25; pr -= (pr - a[:, None]).mean(1, keepdims=True); pr = a[:, None] + np.clip(pr - a[:, None], -.16 * pitch, .16 * pitch); ph = (np.arange(n) + ax)[:, None]; zz = np.cos(math.pi * (k[None] + ph)) * pitch * amp * .5; r0 = pitch * .47 * rng.uniform(.88, 1.06, (n, 1)) * (1 + .06 * np.sin(k[None] * .31 + rng.uniform(0, 6, (n, 1))))
        for p in range(ply):
            an = 2 * math.pi * (p / ply + k[None] * .37) + rng.uniform(0, .5, (n, 1)); o_ = r0 * .5 if ply > 1 else 0; x = pr + o_ * np.cos(an); q = z + zz + o_ * np.sin(an) * .8; bb = np.broadcast_to(b, x.shape); P = np.stack([x, bb, q] if ax == 0 else [bb, x, q], -1)
            if relief: P[..., 2] += relief(P[..., 0], P[..., 1])
            P[..., 0] += at[0]; P[..., 1] += at[1]; out.append(strands(P, r0 * (.60 if ply > 1 else 1.0), mat, 'yarn'))
    if fuzz:  # loose fibre ends standing off the cloth
        o = np.stack([rng.uniform(-w / 2, w / 2, fuzz) + at[0], rng.uniform(-h / 2, h / 2, fuzz) + at[1], np.full(fuzz, z)], -1); a = rng.uniform(0, 2 * math.pi, fuzz); l = rng.gamma(2.2, .010, fuzz); t = np.linspace(0, 1, 5); bend = rng.normal(0, 1.4, fuzz); an = a[:, None] + bend[:, None] * t; P = o[:, None] + np.stack([np.cos(an) * t * l[:, None], np.sin(an) * t * l[:, None], np.sin(t * 2.4) * l[:, None] * rng.uniform(.15, .6, (fuzz, 1))], -1); out.append(strands(P, np.full((fuzz, 5), .00034) * (1.1 - t * .7), mat, 'fuzz'))
    plane(w * 1.3, h * 1.3, mat, (at[0], at[1], z - pitch * .7)); return out
# ------------------------------------------------------------------ Ӯ, by needle
def cloth_stitches():  # the drawing of version 4, stitch by stitch: centre lines, dye, order
    p = np.load(f'{C}/thread_g0.pos.npy').reshape(-1, 7, 6, 3).mean(2) * K; u = np.load(f'{C}/thread_g0.uv.npy').reshape(-1, 42, 2)[:, 0]; im = bpy.data.images.load(f'{C}/thread_g0.map.png', check_existing=True); W, H = im.size; px = np.empty(W * H * 4, 'f4'); im.pixels.foreach_get(px); px = px.reshape(H, W, 4)[..., :3]; c = px[np.clip((u[:, 1] * H).astype(int), 0, H - 1), np.clip((u[:, 0] * W).astype(int), 0, W - 1)]; c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); red = np.abs(u[:, 1] - (1 - .5 / 6)) < .01; return p, c, red, u[:, 1]
def dyes(c, red, k=1.0):  # real silk is never one flat colour
    g = c.mean(1, keepdims=True); c = g + (c - g) * .94; c[red] = (.60, .006, .014); return c * k
# ------------------------------------------------------------------ satin stitch as a master sews it: a padded shape, threads side by side, no thread broken in the middle, no cloth showing through
def hatch(P, ang, gap, rng, jit=.18):  # unbroken parallel stitches across a shape -> (n, 2, 2), in sewing order
    e = satin(P, ang, gap, rng, 99.0); d = np.array([math.cos(ang), math.sin(ang)]); return e + d * rng.uniform(-1, 1, (len(e), 2, 1)) * gap * jit
def shrunk(P, k):  # the padding under a shape: the same outline drawn in by k
    P = np.asarray(P); a = np.roll(P, 1, 0) - np.roll(P, -1, 0); n = np.stack([-a[:, 1], a[:, 0]], 1) / (np.linalg.norm(a, axis=1, keepdims=True) + 1e-9); s = np.sign(np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1])); return P + n * k * s
class Hoop:  # collects stitches: ends, dye, moment, height, radius
    def __init__(s, seed=4): s.S = []; s.rng = np.random.default_rng(seed)
    def put(s, e, c, when, z=0.0, R=.0050, vary=.07, top=.011, arch=.075):
        n = len(e)
        if n: s.S.append((e, np.asarray(SILK[c] if isinstance(c, str) else c) * s.rng.uniform(1 - vary, 1 + vary, (n, 1)), np.broadcast_to(np.asarray(when, 'f8'), n), np.full(n, z), np.full(n, R), np.full(n, top), np.full(n, arch)))
    def halves(s, axis0, axis1, outline, c, when, slant=.62, gap=.0074, z=0.0, R=.0050, c2=None, bed=True):  # a leaf or a petal: two banks of thread meeting in a vein. outline(t) = half width along the axis
        A, B = np.array(axis0), np.array(axis1); d = B - A; L = np.hypot(*d); d = d / L; q = np.array([-d[1], d[0]]); a = math.atan2(d[1], d[0]); t = np.linspace(0, 1, 60); wh = lambda e: when(np.clip(np.einsum('nk,k->n', e.mean(1) - A, d) / L, 0, 1))
        if bed: P = np.concatenate([A + d * (L * (.02 + .96 * t))[:, None] + q * (.93 * outline(t))[:, None], (A + d * (L * (.02 + .96 * t))[:, None] - q * (.93 * outline(t))[:, None])[::-1]]); e = hatch(P, a + math.pi / 2, gap * .95, s.rng); s.put(e, np.asarray(SILK[c]) * .80, wh(e), z - .001, R * 1.15, top=.005)
        for sd in (1, -1):
            P = np.concatenate([A + d * (t * L)[:, None] + q * (sd * outline(t))[:, None], (A + d * (t * L)[:, None] - q * (sd * np.minimum(.0035, outline(t) * .3))[:, None])[::-1]]); e = hatch(P, a + sd * slant, gap, s.rng); near = np.einsum('nk,k->n', e.mean(1) - A, q) * sd; m = np.einsum('nk,k->n', e.mean(1) - A, d) / L; s.put(e, c if sd > 0 or c2 is None else c2, when(np.clip(m, 0, 1)), z + (.004 if bed else 0), R)
    def rope(s, Q, c, when, w=.012, R=.0058, z=.004, close=False):  # stem stitch along a line: short slanting stitches, each beginning beside the one before
        Q = np.asarray(Q); Q = np.concatenate([Q, Q[:1]]) if close else Q; l = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; n = max(3, int(l[-1] / .0115)); x = np.linspace(0, l[-1], n); C_ = np.stack([np.interp(x, l, Q[:, 0]), np.interp(x, l, Q[:, 1])], 1); g = np.gradient(C_, axis=0); g /= np.linalg.norm(g, axis=1, keepdims=True); nn = np.stack([-g[:, 1], g[:, 0]], 1); s.put(np.stack([C_ - g * .016 - nn * w * .5, C_ + g * .016 + nn * w * .5], 1), c, when(np.linspace(0, 1, n)), z, R)
    def ring(s, c0, r0, r1, c, when, z=.003, R=.0054, gap=.0088):  # radial satin
        m = int(2 * math.pi * r1 / gap); an = np.arange(m) / m * 2 * math.pi; d = np.stack([np.sin(an), np.cos(an)], 1); s.put(np.stack([np.asarray(c0) + d * r0, np.asarray(c0) + d * (r1 + s.rng.uniform(-.0015, .0015, (m, 1)))], 1), c, when(an / 2 / math.pi), z, R)
    def shape(s, P, ang, c, when, z=.010, gap=.0066, R=.0046, pad=.010, cord=True, up=.013):  # a letter stroke: padding, threads straight across it, a fine cord round the edge
        P = np.asarray(P); mid = lambda e: when(e.mean(1)); e = hatch(shrunk(P, pad), ang + math.pi / 2, gap * 1.5, s.rng); s.put(e, c, mid(e) - .004, z, R * 1.2, top=up * .45); e = hatch(P, ang, gap, s.rng, .06); s.put(e, c, mid(e), z + .001, R, .05, top=up, arch=.30)
        if cord: Q = np.concatenate([P, P[:1]]); l = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; x = np.arange(0, l[-1], .0085); C_ = np.stack([np.interp(x, l, Q[:, 0]), np.interp(x, l, Q[:, 1])], 1); D_ = np.stack([np.interp((x + .017) % l[-1], l, Q[:, 0]), np.interp((x + .017) % l[-1], l, Q[:, 1])], 1); e = np.stack([C_, D_], 1); s.put(e, c, mid(e) + .004, z + .003, R * .92, .04, top=.004)
    def sewn(s, F=12, seg=7, mat=None, name='floss', **k): E, C_, O, Z, R, T_, A_ = (np.concatenate(q) for q in zip(*s.S)); print('stitches', len(E)); return floss(E, C_, O, R, F, seg, turns=5, arch=A_, top=T_, base=Z, mat=mat, name=name, **k)
def lay_in(o, sewn, D, span, lift=.012):  # the needle pulls each thread along its line until it lies flat; nothing is thrown about
    g = Geo(o); M = g.math; k = g.map(M('SUBTRACT', g.value('sewn', sewn, D), g.attr('ord')), 0.0, span); u = g.attr('u'); on = g.map(M('SUBTRACT', M('MULTIPLY', k, 1.25), u), 0.0, .06); g.move(Offset=g.xyz(0.0, 0.0, M('MULTIPLY', M('MULTIPLY', M('SUBTRACT', 1.0, k), M('SINE', M('MULTIPLY', u, math.pi))), lift))); g.store('radius', M('MULTIPLY', g.attr('radius'), on)).done(); return o
def capital(L, at, h, turn=0.0):  # outlines of a letter and its red line, cap height h, standing at `at`, up = +y turned by `turn`
    base, ln = centred(L); G_ = [flat_(q, 14) for q in base]; q = np.array([(ln[0], ln[1]), (ln[2], ln[1]), (ln[2], ln[3]), (ln[0], ln[3])]); A = np.concatenate(G_ + [q]); mid = (A.min(0) + A.max(0)) / 2; ca, sa = math.cos(turn), math.sin(turn); M_ = np.array([[ca, sa], [-sa, ca]]) * h; f = lambda P: (P - mid) @ M_ + np.asarray(at); return [f(g) for g in G_], f(q)
def ystitch(D, F, near=None):  # the cloth of version 4; the letter and its line are sewn anew
    p, c, red, row = cloth_stitches(); c = dyes(c, red); mid = p[:, 3, :2]; q = mid / 1.0; old = red | ((np.abs(row - .75) < .01) & (q[:, 0] > YS[0]) & (q[:, 0] < YS[1]) & (q[:, 1] > YS[2]) & (q[:, 1] < YS[3])); order = np.full(len(p), -9.0); keep = ~old if near is None else ~old & (np.hypot(mid[:, 0], mid[:, 1]) < near); mat = silkmat(.44, .36, .16)
    o = floss(p[keep], c[keep], order[keep], .0047, F, 7, mat=mat); iv = p[old & ~red][:, [0, -1], :2].reshape(-1, 2); a0, a1 = iv.min(0), iv.max(0); rr = p[red][:, [0, -1], :2].reshape(-1, 2); r0, r1 = rr.min(0), rr.max(0); base, ln = centred('Ӯ'); G_ = [flat_(b, 14) for b in base]; A = np.concatenate(G_); g0, g1 = A.min(0), A.max(0); k = float((a1 - a0)[1] / (g1 - g0)[1]); print('letter', a0, a1, 'red', r0, r1, 'scale', (a1 - a0) / (g1 - g0)); f = lambda P: (np.asarray(P) - (g0 + g1) / 2) * k + (a0 + a1) / 2
    H = Hoop(8); fine = near is not None; gp, R = (.0058, .0040) if fine else (.0066, .0045)
    for P in G_: H.shape(f(P), .10, 'ivo', lambda m: np.full(len(m), -9.0), .0, gp, R, .016, not fine, .015)
    o2 = H.sewn(max(F, 16), 9, mat, 'letter'); V_ = Hoop(9); L0, L1 = f((ln[0], ln[1])), f((ln[2], ln[3])); L0, L1 = np.minimum(L0, L1), np.maximum(L0, L1); q = np.array([(L0[0], L0[1]), (L1[0], L0[1]), (L1[0], L1[1]), (L0[0], L1[1])]); u = lambda x: (x - L0[0]) / (L1[0] - L0[0])
    e = hatch(shrunk(q, .017), math.pi / 2, .0085, V_.rng); V_.put(e, (.40, .004, .010), .02 + .96 * u(e.mean(1)[:, 0]) - .02, .0, .0056, top=.006, arch=.4); e = hatch(q, math.pi / 2, gp * .92, V_.rng, .08); e = np.where((e[:, :1, 1:] > e[:, 1:, 1:]), e, e[:, ::-1]); V_.put(e, (.60, .006, .014), .02 + .96 * u(e.mean(1)[:, 0]), .001, R * 1.06, .05, top=.0125, arch=.40); r = V_.sewn(max(F, 30), 15, mat, 'red'); return o, r, o2
YS = (-.40, .40, -1.0, -.09)
@shot('u1', 1.5)
def _(D):  # hard against the red line while it is sewn, thread beside thread
    bpy.context.scene.render.motion_blur_shutter = .25; o, r, o2 = ystitch(D, 40, 1.05); lay_in(r, path([(0, .30), (1.0, 1.06, bez(.30, .15, .60, 1)), (1.5, 1.06)]), D, .035, .045); weave(2.3, 1.7, .0080, yarn((.0030, .0045, .060), (.0065, .0100, .120)), 3, 4, fuzz=9000)
    a = lambda t: lerp(2.70, 2.42, t / 1.5); strip((-2.8, 1.3, 1.3), (0, 0, 0), .5, 1.3, 170, (1, .95, .88), move=lambda t: (3.0 * math.cos(a(t)), 3.0 * math.sin(a(t)), 1.15)); strip((2.8, .9, 1.5), (0, 0, 0), .5, 2.2, 46, (.70, .82, 1)); sky((.85, .80, .74), (.75, .83, 1), .20)
    camera(D, lambda t: eye(D0 * lerp(.235, .205, bez(.2, .2, .6, 1)(t / 1.5)), lerp(-.50, -.34, t / 1.5), lerp(-.66, -.58, t / 1.5)), lambda t: (0, -.012, .01), LENS, 1.7, lambda t: (0, -.01, .015), up=UP, shake=.0008)
@shot('u2', 1.5)
def _(D):  # the whole cloth
    ystitch(D, 12); weave(7.6, 5.2, .0098, yarn((.0034, .0050, .058), (.0070, .0105, .112)), 1, 2)
    a = lambda t: lerp(2.45, 2.20, t / 1.5); strip((-2.0, 2.4, 1.5), (0, 0, 0), .8, 1.8, 330, (1, .96, .90), move=lambda t: (3.4 * math.cos(a(t)), 3.4 * math.sin(a(t)), 1.45)); strip((3.2, -1.2, 2.2), (0, 0, 0), 1.2, 2.2, 80, (.74, .85, 1)); sky((.92, .88, .82), (.80, .87, 1), .30)
    e = bez(.15, .45, .35, 1); camera(D, lambda t: eye(D0 * lerp(.97, .90, e(t / 1.5)), lerp(-.20, -.10, t / 1.5), lerp(-.30, -.24, t / 1.5), (0, -.02, 0)), lambda t: (0, -.02, 0), LENS, 3.2, lambda t: (0, 0, 0), up=UP)

# ------------------------------------------------------------------ the letters in flower: one rosette, a wreath round it, four more in the corners
GROUND = ((.70, .60, .44), (.86, .78, .62)); INNER = ('red', 'org')
@shot('bloom', 3.0)
def _(D):
    H = Hoop(4); TW = 2 * math.pi
    def rosette(c, k, L, n, field, edge, ink, inner, eye_, t0, T, turn, g=1.0):  # t0..t0+T: from the eye outwards, then petal after petal round the clock
        c = np.asarray(c, 'f8'); at = lambda r, a: c + k * r * np.array([math.cos(a), math.sin(a)]); gp, R = .0074 * g, .0050 * g
        H.ring(c, 0.0, .058 * k, eye_[0], lambda f: t0 + T * .05 * f, .006, R * 1.05, .0066 * g); H.ring(c, .062 * k, .118 * k, eye_[1], lambda f: t0 + T * (.04 + .06 * f), .006, R * 1.1, .0080 * g)
        for i in range(n * 2):
            a = turn - (i + .5) * math.pi / n; s0 = t0 + T * (.08 + .16 * i / n / 2); w = math.pi * .30 / (2 * n) * k * 1.02; H.halves(at(.128, a), at(.375, a), lambda t: w * np.sin(math.pi * np.clip(.05 + .95 * t, 0, 1) ** 1.25) ** .62 * (.55 + .45 * np.minimum(1, t * 1.6)), inner[i % 2], lambda m, s0=s0: s0 + T * .06 * m, .75, gp, .002, R)
        an = turn - np.linspace(0, TW, 400); H.rope(c + k * .400 * np.stack([np.cos(an), np.sin(an)], 1), edge, lambda f: t0 + T * (.20 + .12 * f), .013, .0060)
        for i in range(n):
            a = turn - i * TW / n; s0 = t0 + T * (.26 + .50 * i / n); W = math.pi * .80 / n * k * .985; hw = lambda t: W * np.sin(math.pi * np.clip(.10 + .90 * t, 0, 1) ** 1.45) ** .58 * (.40 + .60 * np.minimum(1, t * 1.7)); wh = lambda m, s0=s0: s0 + T * .13 * m
            H.halves(at(.425, a), at(.985, a), lambda t: hw(t) * .985, field, wh, 1.02, gp, .0, R); t = np.linspace(0, 1, 70); d = np.array([math.cos(a), math.sin(a)]); q = np.array([-d[1], d[0]]); X = at(.425, a) + d * (t * .56 * k)[:, None]; Q = np.concatenate([X + q * hw(t)[:, None], (X - q * hw(t)[:, None])[::-1]])
            H.rope(Q, edge, lambda f, s0=s0: s0 + T * .13 * (1 - np.abs(2 * f - 1)), .011, .0056, .005); G_, ln = capital(L, at(.725, a), .385 * k, a - math.pi / 2); rad = lambda m: np.clip((np.hypot(*(m - c).T) / k - .5) / .45, 0, 1); s1 = s0 + T * .13
            for g_ in G_: H.shape(g_, a - math.pi / 2 + .08, ink, lambda m, s1=s1: s1 + T * .07 * rad(m), .011, .0060 * g, .0043 * g, .006)
            H.shape(ln, a, 'red', lambda m, s1=s1: s1 + T * (.07 + .04 * rad(m)), .021, .0060 * g, .0044 * g, .006)
            b = a - math.pi / n; H.halves(at(.44, b), at(.78, b), lambda t: .050 * k * np.sin(math.pi * t ** .80) ** .85, 'grn', lambda m, s0=s0: s0 + T * (.08 + .08 * m), .70, gp, .001, R, c2='leaf')
    def sprig(P, a, l, w, c, when, c2=None): P = np.asarray(P); H.halves(P, P + l * np.array([math.cos(a), math.sin(a)]), lambda t: w * np.sin(math.pi * t ** .80) ** .85, c, when, .70, .0078, .001, .0050, c2=c2)
    SILK['leaf'] = (.055, .30, .070); SILK['gold'] = (.78, .33, .020); SILK['sea'] = (.006, .120, .165)
    rosette((0, 0), 1.0, 'Ӯ', 9, 'navy', 'gold', 'ivo', INNER, ('gold', 'grn'), .0, .80, math.pi / 2)
    # the wreath: a stem running round, leaves to either side in turn, a berry in every fourth fork
    an = math.pi / 2 - np.linspace(0, TW, 900); rr = 1.112 + .022 * np.sin(18 * an); St = np.stack([rr * np.cos(an), rr * np.sin(an)], 1); tw = lambda f: .40 + .42 * f; H.rope(St, 'grn', tw, .012, .0062, .003, True)
    for i in range(54):
        f = (i + .5) / 54; j = int(f * 899); P = St[j]; tg = St[(j + 3) % 900] - St[j - 3]; b = math.atan2(tg[1], tg[0]); sd = 1 if i % 2 else -1; tt = tw(f); sprig(P, b + sd * .72, .104, .024, 'grn' if i % 6 else 'tur', lambda m, tt=tt: tt + .03 * m, 'leaf' if i % 6 else None)
        if i % 6 == 3: q = P + sd * -.055 * np.array([-tg[1], tg[0]]) / np.hypot(*tg); H.ring(q, 0, .024, 'red', lambda f_, tt=tt: tt + .02 + .02 * f_, .004, .0046, .0060)
    for q, (x, y, L, field, edge, inner) in enumerate(((2.06, 1.30, 'Қ', 'grn', 'gold', ('org', 'red')), (2.06, -1.30, 'Ҳ', 'sea', 'gold', ('red', 'org')), (-2.06, -1.30, 'Ғ', 'grn', 'gold', ('org', 'red')), (-2.06, 1.30, 'Ҷ', 'sea', 'gold', ('red', 'org')))): rosette((x, y), .90, L, 8, field, edge, 'ivo', inner, ('gold', 'navy'), .42 + .03 * q, .46, .39)
    for sx in (1, -1):  # between the corners: a flowering branch growing out of the wreath
        t = np.linspace(0, 1, 50); Q = np.stack([sx * (1.13 + 1.10 * t), .020 * np.sin(4 * math.pi * t)], 1); H.rope(Q, 'grn', lambda f: .60 + .24 * f, .012, .0060, .003)
        for u in (.10, .21, .72, .83, .94):
            for sy in (1, -1): sprig(Q[int(u * 49)], (0 if sx > 0 else math.pi) + sy * .78 * sx, .120, .027, 'grn', lambda m, u=u: .60 + .24 * u + .03 * m, 'leaf')
        c = np.array([sx * 1.625, 0.0]); an_ = lambda i, n: i * TW / n
        for i in range(10): a = an_(i + .5, 10); d = np.array([math.cos(a), math.sin(a)]); H.halves(c + .056 * d, c + .200 * d, lambda t: .037 * np.sin(math.pi * np.clip(.08 + .92 * t, 0, 1) ** 1.2) ** .6, INNER[i % 2], lambda m, i=i: .72 + .010 * i + .03 * m, .75, .0074, .006)
        H.ring(c, 0, .028, 'gold', lambda f: .70 + .02 * f, .010, .0048, .0062); H.ring(c, .030, .056, 'grn', lambda f: .71 + .02 * f, .010, .0048, .0070)
    o = H.sewn(12, 7, silkmat(.44, .36, .16)); lay_in(o, path([(0, .07), (2.00, 1.02, bez(.24, .20, .58, 1)), (3, 1.02)]), D, .014, .020)
    weave(9.0, 6.2, .0104, yarn(*GROUND, .72), 1, 2)
    S0 = V((-2.6, 1.7, 1.15)); sun(D, S0, (0, 0, 0), 4.2, 1.2, (1, .92, .80)); strip((2.8, -1.4, 2.0), (0, 0, 0), 1.4, 2.4, 80, (.74, .85, 1)); sky((.80, .74, .66), (.70, .80, 1), .26); bpy.context.scene.render.motion_blur_shutter = .25
    m = bez(.36, .06, .28, 1); camera(D, lambda t: V((lerp(.50, 0, m(t / 3)), lerp(-1.05, -.50, m(t / 3)), lerp(.98, 5.30, m(t / 3)))), lambda t: V((lerp(.06, 0, m(t / 3)), lerp(.08, .0, m(t / 3)), 0)), lambda t: lerp(38, 44, m(t / 3)), lambda t: lerp(1.8, 3.6, m(t / 3)), lambda t: V((lerp(.04, 0, m(t / 3)), 0, .015)), up=lambda t: (lerp(-.30, 0, m(t / 3)), 1, .0001))
