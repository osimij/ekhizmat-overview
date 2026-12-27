"""Shows every page frame on the simulated iPhone and photographs it under the phone's own light bars; the address bar arrives on the stroke at 3.0 s.   python navtech_phone.py PAGES OUT [frame,frame]"""
import http.server, json, os, subprocess, sys, threading, time, urllib.parse as U, numpy as np, cv2
UD = 'F98F67C0-09EE-471A-A99C-1897169B4CC4'; P, O = (os.path.abspath(a) for a in sys.argv[1:3]); os.makedirs(O, exist_ok=True); R = os.path.dirname(P) + '/raw_bars'; os.makedirs(R, exist_ok=True); S = {'n': 0, 'bar': True}; F = {}; A = {'n': -1}; C = threading.Condition(); sc = lambda *a: subprocess.run(['xcrun', 'simctl', *a], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); APP = os.path.dirname(os.path.abspath(__file__)) + '/../build/NT.app'
class X(http.server.BaseHTTPRequestHandler):
    def log_message(s, *a): pass
    def do_GET(s):
        u = U.urlparse(s.path); q = dict(U.parse_qsl(u.query)); kind = 'application/json'
        with C:
            if u.path == '/ack': A['n'] = int(q['n']); C.notify_all(); b = b'{}'
            elif u.path == '/img': b = open(F[int(q['n'])], 'rb').read(); kind = 'image/png'
            else: C.wait_for(lambda: S['n'] > 0 and S['n'] > int(q.get('after', -1)), 20); b = json.dumps(S).encode()
        s.send_response(200); s.send_header('content-type', kind); s.send_header('content-length', str(len(b))); s.end_headers(); s.wfile.write(b)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8942), X); threading.Thread(target=srv.serve_forever, daemon=True).start()
sc('status_bar', UD, 'override', '--time', '9:41', '--batteryState', 'discharging', '--batteryLevel', '100', '--wifiBars', '3', '--cellularBars', '4', '--dataNetwork', 'wifi'); sc('ui', UD, 'appearance', 'light'); sc('install', UD, os.path.abspath(APP)); subprocess.run(['xcrun', 'simctl', 'terminate', UD, 'tj.navtech.site.capture'], capture_output=True)
def shot(i, bar):
    with C: n = S['n'] + 1; F[n] = f'{P}/{i + 1:04d}.png'; S.update(n=n, bar=bar); C.notify_all(); assert C.wait_for(lambda: A['n'] >= n, 40), 'the phone did not answer'
    p = f'{R}/{i + 1:04d}_{int(bar)}.png'; os.path.exists(p) and os.remove(p); sc('io', UD, 'screenshot', '--type=png', p); return cv2.imread(p).astype('f4')
def bez(x1, y1, x2, y2):
    f = lambda a, b, t: 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
    def e(x):
        lo, hi, x = 0.0, 1.0, min(1, max(0, x))
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if f(x1, x2, m) < x else (lo, m)
        return f(y1, y2, (lo + hi) / 2)
    return e
ease = bez(.16, .8, .24, 1); L = [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(len([f for f in os.listdir(P) if f.endswith('.png')])); t0 = time.time(); shotw = []
F[0] = f'{P}/{L[0] + 1:04d}.png'; sc('launch', UD, 'tj.navtech.site.capture'); time.sleep(3); shot(L[0], False); time.sleep(1.2)  # the bars settle once
for i in L:
    k = ease((i / 24 - 2.915) / .55); a = shot(i, False) if k < 1 else None; b = shot(i, True) if k > 1e-3 else None; o = a if b is None else b if a is None else a * (1 - k) + b * k
    src = cv2.imread(f'{P}/{i + 1:04d}.png').astype('f4'); shotw.append(float(np.abs(o - src)[80 * 3:770 * 3].mean())); o[70 * 3:770 * 3] = src[70 * 3:770 * 3]  # between the bars, the page itself
    cv2.imwrite(f'{O}/{i + 1:04d}.png', np.clip(o + .5, 0, 255).astype('u1'), [cv2.IMWRITE_PNG_COMPRESSION, 2])
print(len(shotw), 'frames,', round(time.time() - t0, 1), 's, page vs phone mean difference', round(max(shotw), 3), '/255'); srv.shutdown()
