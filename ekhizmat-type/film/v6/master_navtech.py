"""The NavTech cut in 2K: the film's own raw frames, with the end replaced (build/navtech/rtx: qm1n, taken).
python master_navtech.py OUT.mp4 FIRST LAST    -> one silent part; the parts are joined without encoding again"""
import sys, os, subprocess, numpy as np, cv2; from collections import deque; from concurrent.futures import ProcessPoolExecutor
from grade import read, grade, SHOTS
HERE = os.path.dirname(os.path.abspath(__file__)); W, H = 2560, 1440; GRAIN = float(os.environ.get('GRAIN', .672))
def one(a):
    cv2.setNumThreads(1); p, n, ex = a; x = read(p); h = x.shape[0]; assert h in (1440, 2160), (p, x.shape); y = np.clip(grade(x, n, ex, .72 if h == 2160 else GRAIN), 0, 1)
    if h != H: y = np.clip(cv2.resize(y, (W, H), interpolation=cv2.INTER_AREA), 0, 1)
    return (y * 65535 + .5).astype('<u2').tobytes()
def jobs():
    J = []; n = 0
    for s in SHOTS:
        for f in range(round(float(s[1]) * 24)): J.append((f'{HERE}/build/m4k/{s[0]}/{f:04d}.exr', n, float(s[2]) if len(s) > 2 else 1.0)); n += 1
    for i in range(72): J[936 + i] = (f'{HERE}/build/navtech/rtx/qm1n/{i:04d}.exr', 936 + i, 1.0)
    for i in range(168): J[1008 + i] = (f'{HERE}/build/navtech/rtx/taken/{i:04d}.exr', 1008 + i, 1.0)
    return J
if __name__ == '__main__':
    J = jobs(); a, b = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, len(J)); J = J[a:b]; miss = [j[0] for j in J if not os.path.exists(j[0])]; assert not miss, (len(miss), miss[:5])
    P = subprocess.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p10le', '-c:v', 'libx265', '-preset', 'medium', '-crf', '14', '-tag:v', 'hvc1', '-x265-params', 'log-level=error:vbv-maxrate=50000:vbv-bufsize=100000:colorprim=bt709:transfer=bt709:colormatrix=bt709:range=limited',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv', sys.argv[1]], stdin=subprocess.PIPE); K = int(os.environ.get('J', 6)); q = deque(); it = iter(J); done = 0
    with ProcessPoolExecutor(K) as E:
        for _ in range(K * 2): j = next(it, None); j and q.append(E.submit(one, j))
        while q:
            P.stdin.write(q.popleft().result()); done += 1; j = next(it, None); j and q.append(E.submit(one, j))
            if done % 96 == 0: print(done, 'of', len(J), flush=True)
    P.stdin.close(); assert P.wait() == 0; print('finished', done, 'frames')
