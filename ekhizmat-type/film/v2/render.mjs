// node render.mjs [--fps 30] [--scale 1] [--from 0 --to 54] [--name "..."]
import { createCanvas } from '@napi-rs/canvas'; import { spawn, execFileSync } from 'node:child_process'; import { mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, S = +arg('scale', 1), FPS = +arg('fps', 30), SUB = +arg('sub', 20), dir = new URL('.', import.meta.url).pathname, W = 1920 * S, H = 1080 * S;
const { draw, prepare, DUR, cuts } = await import('./film.mjs'); mkdirSync(dir + 'build/seg', { recursive: true }); mkdirSync(dir + 'out', { recursive: true });
if (arg('worker')) {
  const a = +arg('a'), b = +arg('b'), N = W * H, c = createCanvas(W, H), x = c.getContext('2d'); const paint = (t) => { x.setTransform(S, 0, 0, S, 0, 0); draw(x, t); return c.data(); };
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', FPS, '-i', 'pipe:0', '-c:v', 'libx264', '-preset', 'fast', '-qp', '4', '-pix_fmt', 'yuv444p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-threads', '2', arg('file')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const acc = new Uint32Array(N * 2), out = Buffer.alloc(N * 4), o = new Uint32Array(out.buffer, out.byteOffset, N);
  for (let f = a; f < b; f++) {
    const t = f / FPS + 1e-5; await prepare(t); const next = cuts.find((q) => q > t + 1e-4) ?? 1e9, sh = Math.min(0.5 / FPS, next - t - 2e-4); // the shutter never crosses a cut
    const w0 = new Uint32Array(paint(t).slice().buffer), w1 = new Uint32Array(paint(t + sh).slice().buffer); let same = true; for (let i = 0; i < N; i += 7) if (w0[i] !== w1[i]) { same = false; break; }
    if (same) out.set(new Uint8Array(w0.buffer)); else { acc.fill(0); for (let s = 0; s < SUB; s++) { const d = paint(t + sh * s / SUB), w = new Uint32Array(d.buffer, d.byteOffset, N); for (let i = 0, j = 0; i < N; i++, j += 2) { const v = w[i]; acc[j] += v & 0xff00ff; acc[j + 1] += (v >>> 8) & 0xff00ff; } }
      const h = SUB >> 1; for (let i = 0, j = 0; i < N; i++, j += 2) { const p = acc[j], q = acc[j + 1]; o[i] = (((p & 0xffff) + h) / SUB | 0) | (((q & 0xffff) + h) / SUB | 0) << 8 | (((p >>> 16) + h) / SUB | 0) << 16 | 0xff000000; } }
    if (!ff.stdin.write(Buffer.from(out))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); process.exit(0);
}
const A = Math.round(+arg('from', 0) * FPS), Z = Math.round(+arg('to', DUR) * FPS), jobs = [], t0 = Date.now(); rmSync(dir + 'build/seg', { recursive: true }); mkdirSync(dir + 'build/seg');
for (let f = A; f < Z; f += 60) jobs.push([f, Math.min(Z, f + 60), `${dir}build/seg/${String(f).padStart(5, '0')}.mkv`]); writeFileSync(dir + 'build/list.txt', jobs.map((j) => `file '${j[2]}'`).join('\n')); const q = [...jobs];
await Promise.all(Array.from({ length: +arg('procs', 8) }, async () => { while (q.length) { const [a, b, file] = q.shift(); await new Promise((ok, no) => spawn(process.execPath, [dir + 'render.mjs', '--worker', '1', '--a', a, '--b', b, '--file', file, '--scale', S, '--fps', FPS, '--sub', SUB], { stdio: 'inherit' }).on('close', (c, sig) => (c !== 0 ? no(new Error(`worker ${a} ${sig || c}`)) : ok()))); } }));
const out = `${dir}out/${arg('name', 'NavJovid review.mp4')}`, g = 14 * S;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', dir + 'build/list.txt', '-ss', String(A / FPS), '-i', dir + 'build/score.wav', '-filter_complex', `[0:v]format=gbrp,split[a][b];[b]gblur=sigma=${g}[b];[a][b]blend=all_mode=screen:all_opacity=0.07,noise=alls=5:allf=t,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`, '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', arg('crf', '16'), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-t', String((Z - A) / FPS), '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log(out, ((Date.now() - t0) / 1000).toFixed(0) + 's');
