# blender -b -P run.py -- SHOT [--frames a:b[:step] | --at t,t] [--w 1920] [--spp 128] [--out dir] [--dev OPTIX]
import bpy, sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); A = sys.argv[sys.argv.index('--') + 1:]
arg = lambda k, d=None: A[A.index('--' + k) + 1] if '--' + k in A else d
import lib, shots, shots6, film, silk, cut2, palace
def device(kind):
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = kind; p.get_devices()
    for d in p.devices: d.use = d.type == kind
    bpy.context.scene.cycles.device = 'GPU'
W = int(arg('w', 1920)); H = round(W * 9 / 16); spp = int(arg('spp', 128)); out = os.path.abspath(arg('out', 'frames')); dev = arg('dev', 'METAL' if sys.platform == 'darwin' else 'OPTIX')
for spec in A[0].split('+'):
    name, _, at = spec.partition('@'); at = at or arg('at')
    t0 = time.time(); dur = shots.build(name, W, H, spp); device(dev); s = bpy.context.scene; c = s.cycles
    if '--lean' in A: c.denoising_use_gpu = False; c.use_auto_tile = True; c.tile_size = 1024; s.render.use_persistent_data = False
    n = int(round(dur * lib.FPS)); d = os.path.join(out, name); os.makedirs(d, exist_ok=True); s.render.use_overwrite = True
    if at: L = [min(n - 1, int(round(float(x) * lib.FPS))) for x in at.split(',')]
    else: a, b, *c = (arg('frames') or f'0:{n}').split(':'); L = list(range(int(a or 0), min(n, int(b or n)), int(c[0]) if c else 1))
    print('BUILT', name, f'{time.time() - t0:.1f}s', n, 'frames', flush=True); t1 = time.time()
    for f in L:
        p = f'{d}/{f:04d}.exr'
        if os.path.exists(p) and '--force' not in A: continue
        s.frame_set(f); s.render.filepath = p
        try: bpy.ops.render.render(write_still=True)
        except RuntimeError as e: print('FAILED', name, f, str(e)[:80], flush=True); break
        print('FRAME', name, f, f'{time.time() - t1:.1f}s', flush=True); t1 = time.time()
