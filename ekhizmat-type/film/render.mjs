// node render.mjs            full 4K60 film  → out/
// node render.mjs --sheet 2  contact sheet, one frame every 2 s (or --at 1.2,3.4)
import { createCanvas } from '@napi-rs/canvas';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { W, H } from './kit.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1] ?? true; };
const SCALE = +arg('scale', 2), FPS = +arg('fps', 60), SUB = +arg('sub', 20);
const dir = new URL('.', import.meta.url).pathname, B = dir + 'build/', O = dir + 'out/';
mkdirSync(B, { recursive: true }); mkdirSync(O, { recursive: true });

function painter(draw, scale) {
  const c = createCanvas(W * scale, H * scale), ctx = c.getContext('2d');
  return (t) => { ctx.setTransform(scale, 0, 0, scale, 0, 0); ctx.globalAlpha = 1; draw(ctx, t); return c; };
}
if (arg('worker')) {
  const { draw } = await import('./scenes.mjs');
  const a = +arg('a'), b = +arg('b'), file = arg('file'), paint = painter(draw, SCALE), N = W * H * SCALE * SCALE * 4;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W * SCALE}x${H * SCALE}`, '-r', FPS, '-blocksize', String(N), '-i', 'pipe:0',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:v', 'libx264', '-preset', arg('preset', 'slow'), '-crf', arg('crf', '15'), '-g', FPS, '-threads', '2', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const acc = new Uint32Array(N / 4 * 2), out = Buffer.alloc(N);
  for (let f = a; f < b; f++) {
    let buf;
    if (SUB < 2) buf = Buffer.from(paint(f / FPS).data());
    else {
      // 180° shutter: average SUB moments. Two channels per word keeps it quick.
      acc.fill(0);
      for (let s = 0; s < SUB; s++) {
        const d = paint((f + (s / SUB) * 0.5) / FPS).data(), w = new Uint32Array(d.buffer, d.byteOffset, N / 4);
        for (let i = 0, j = 0; i < w.length; i++, j += 2) { const v = w[i]; acc[j] += v & 0x00ff00ff; acc[j + 1] += (v >>> 8) & 0x00ff00ff; }
      }
      const o = new Uint32Array(out.buffer, out.byteOffset, N / 4), h = SUB >> 1;
      for (let i = 0, j = 0; i < o.length; i++, j += 2) {
        const p = acc[j], q = acc[j + 1];
        o[i] = (((p & 0xffff) + h) / SUB | 0) | (((q & 0xffff) + h) / SUB | 0) << 8 | (((p >>> 16) + h) / SUB | 0) << 16 | 0xff000000;
      }
      buf = Buffer.from(out);
    }
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - a) % 60 === 0) process.stdout.write('.');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); process.exit(0);
}
const { draw, DUR } = await import('./scenes.mjs');
if (process.argv.includes('--sheet') || process.argv.includes('--at')) {
  const at = arg('at') ? String(arg('at')).split(',').map(Number) : Array.from({ length: Math.ceil(DUR / +arg('sheet', 2)) }, (_, i) => i * +arg('sheet', 2));
  const cols = +arg('cols', 4), w = +arg('w', 480), h = w * 9 / 16, paint = painter(draw, 1), s = createCanvas(cols * w, Math.ceil(at.length / cols) * h), x = s.getContext('2d');
  at.forEach((t, i) => x.drawImage(paint(t), (i % cols) * w, Math.floor(i / cols) * h, w - 4, h - 4));
  const f = arg('o', B + 'sheet.jpg'); writeFileSync(f, s.toBuffer('image/jpeg', 88)); console.log(f, at.length);
} else {
  const A = Math.round(+arg('from', 0) * FPS), Z = Math.round(+arg('to', DUR) * FPS), P = +arg('procs', 9), step = 120, jobs = [];
  for (let f = A; f < Z; f += step) jobs.push([f, Math.min(Z, f + step), `${B}seg-${String(f).padStart(5, '0')}.mp4`]);
  const list = jobs.map((j) => `file '${j[2]}'`).join('\n'), q = [...jobs], t0 = Date.now();
  await Promise.all(Array.from({ length: P }, async () => {
    while (q.length) { const [a, b, file] = q.shift();
      await new Promise((ok, no) => spawn(process.execPath, [dir + 'render.mjs', '--worker', '1', '--a', a, '--b', b, '--file', file, '--scale', SCALE, '--fps', FPS, '--sub', SUB, '--crf', arg('crf', '15'), '--preset', arg('preset', 'slow')], { stdio: 'inherit' }).on('close', (c) => (c ? no(new Error('worker ' + a)) : ok()))); }
  }));
  writeFileSync(B + 'list.txt', list);
  const audio = B + 'score.wav', out = O + arg('name', 'NavJovid film.mp4'), hasA = existsSync(audio) && !arg('mute');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', B + 'list.txt', ...(hasA ? ['-ss', arg('from', 0), '-i', audio] : []), '-map', '0:v', ...(hasA ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '320k'] : []), '-c:v', 'copy', '-t', String((Z - A) / FPS), '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log('\n' + out, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
