"""Finish the film from the raw 4K frames without a mountain of pictures on disk: grade each frame, stream it to the encoder, and make the 2K from the very same frames.
python master.py FRAMES OUTDIR [first last]   -> navkhat-v6-4k.mp4, navkhat-v6-2k.mp4"""
import sys, os, subprocess, numpy as np; from collections import deque; from concurrent.futures import ProcessPoolExecutor
from grade import read, grade, SHOTS
HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 3840, 2160
def one(a): p, n, ex = a; x = read(p); assert x.shape[:2] == (H, W), (p, x.shape); return (np.clip(grade(x, n, ex, .72), 0, 1) * 65535 + .5).astype('<u2').tobytes()
if __name__ == '__main__':
    src, out = sys.argv[1:3]; J = []; n = 0
    for s in SHOTS:
        for f in range(round(float(s[1]) * 24)): J.append((f'{src}/{s[0]}/{f:04d}.exr', n, float(s[2]) if len(s) > 2 else 1.0)); n += 1
    a, b = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, n); J = J[a:b]; miss = [j[0] for j in J if not os.path.exists(j[0])]; assert not miss, (len(miss), miss[:5]); os.makedirs(out, exist_ok=True); tag = '' if b - a == n else f'-test{a}'
    col = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']; aud = ['-map', '1:a', '-c:a', 'aac', '-b:a', '320k', '-t', f'{(b - a) / 24}', '-movflags', '+faststart']; x265 = lambda c, r: ['-c:v', 'libx265', '-preset', 'medium', '-crf', str(c), '-tag:v', 'hvc1', '-x265-params', f'log-level=error:vbv-maxrate={r}:vbv-bufsize={r * 2}:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited']
    cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-ss', f'{a / 24}', '-i', f'{HERE}/build/score.wav', '-filter_complex', '[0:v]split=2[p][q];[p]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le[k4];[q]scale=2560:1440:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p10le[k2]',
           '-map', '[k4]', *x265(15, 90000), *col, *aud, f'{out}/navkhat-v6-4k{tag}.mp4', '-map', '[k2]', *x265(14, 50000), *col, *aud, f'{out}/navkhat-v6-2k{tag}.mp4']
    P = subprocess.Popen(cmd, stdin=subprocess.PIPE); K = int(os.environ.get('J', 6)); q = deque(); it = iter(J); done = 0
    with ProcessPoolExecutor(K) as E:
        for _ in range(K * 2): j = next(it, None); j and q.append(E.submit(one, j))
        while q:
            P.stdin.write(q.popleft().result()); done += 1; j = next(it, None); j and q.append(E.submit(one, j))
            if done % 48 == 0: print(done, 'of', len(J), flush=True)
    P.stdin.close(); assert P.wait() == 0; print('finished', done, 'frames')
