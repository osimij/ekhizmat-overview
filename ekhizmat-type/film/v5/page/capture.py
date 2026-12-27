# drives the page and photographs the simulator, one real screen per film frame -> data/screens/p1 p2 p3
import subprocess, urllib.request as R, os, sys, time, math; sys.path.insert(0, 'blender'); U = 'F98F67C0-09EE-471A-A99C-1897169B4CC4'; O = 'data/screens'
def bez(x1, y1, x2, y2):
    f = lambda a, b, t: 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
    def e(x):
        lo, hi = 0.0, 1.0; x = min(1, max(0, x))
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if f(x1, x2, m) < x else (lo, m)
        return f(y1, y2, (lo + hi) / 2)
    return e
ez = bez(.5, 0, .1, 1); rp = lambda t, a, b: (t - a) / (b - a); H = 874
def state(t): w = 300 + 500 * bez(.45, 0, .3, 1)(rp(t, .15, 1.05)); y = H * (ez(rp(t, 1.10, 1.60)) + ez(rp(t, 1.85, 2.30)) + ez(rp(t, 2.42, 2.85))); return w, y, bez(.3, 0, .2, 1)(rp(t, 1.40, 1.72))
def shoot(p, w, y, line, last=[False]):
    R.urlopen(f'http://127.0.0.1:8940/set?w={w:.2f}&y={y:.2f}&line={line:.4f}').read(); s = int((y + 30) / H); dark = s in (1, 3); time.sleep(.55 if dark != last[0] else .05); last[0] = dark; subprocess.run(['xcrun', 'simctl', 'io', U, 'screenshot', '--type=png', p], stderr=subprocess.DEVNULL, check=True)
for d in ('p1', 'p2', 'p3'): os.makedirs(f'{O}/{d}', exist_ok=True)
shoot(f'{O}/p1/0001.png', 300, 0, 0); shoot(f'{O}/p2/0001.png', 300, 0, 0)
for f in range(72): shoot(f'{O}/p3/{f + 1:04d}.png', *state(f / 24))
print('captured', len(os.listdir(f'{O}/p3')))
