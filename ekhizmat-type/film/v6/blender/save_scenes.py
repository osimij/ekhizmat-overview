# blender -b -P blender/save_scenes.py -- OUTDIR "01 open=open" "02 q=q" ...   -> one normal .blend per scene, ready to open; moving meshes are kept in OUTDIR/caches
import bpy, sys, os, shutil; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); A = sys.argv[sys.argv.index('--') + 1:]
import lib, shots, shots6, film, silk, cut2, palace
out = os.path.abspath(A[0]); os.makedirs(out, exist_ok=True); bpy.context.preferences.filepaths.save_version = 0
for a in A[1:]:
    title, name = a.split('='); dur = shots.build(name, 3840, 2160, 64); s = bpy.context.scene; s.cycles.device = 'GPU'; s.render.filepath = '//render/' + name + '/'; seen = {}
    for o in bpy.data.objects:
        for m in o.modifiers:
            if m.type == 'MESH_CACHE' and os.path.abspath(m.filepath).startswith(os.path.abspath(bpy.app.tempdir)):
                if m.filepath not in seen: d = f'{out}/caches/{name}'; os.makedirs(d, exist_ok=True); seen[m.filepath] = shutil.copy(m.filepath, d)
                m.filepath = seen[m.filepath]
    s.frame_set(int(dur * lib.FPS * .6)); p = f'{out}/{title}.blend'; bpy.ops.wm.save_as_mainfile(filepath=p, compress=True, relative_remap=True); bpy.ops.file.make_paths_relative(); bpy.ops.wm.save_mainfile(compress=True); os.path.exists(p + '1') and os.remove(p + '1')
    ext = [i.filepath for i in bpy.data.images if i.source in ('FILE', 'SEQUENCE') and not i.packed_file and i.filepath] + [m.filepath for o in bpy.data.objects for m in o.modifiers if m.type == 'MESH_CACHE']
    print('SAVED', title, f'{os.path.getsize(p) / 1e6:.0f} MB, caches {len(seen)}', '| linked files', len(bpy.data.libraries), '| objects', len(bpy.data.objects), '| missing:', sorted({e for e in ext if not os.path.exists(bpy.path.abspath(e))})[:4], '| not relative:', sorted({e for e in ext if not e.startswith("//")})[:4], flush=True)
