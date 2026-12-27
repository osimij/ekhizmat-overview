"""Scrolls the site on the iPhone and photographs every film frame -> data/screens/e1 e2 e3.   python phone.py [--test]"""
import http.server, json, os, subprocess, sys, threading, time, urllib.parse as U
UD = 'F98F67C0-09EE-471A-A99C-1897169B4CC4'; O = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../data/screens') + '/'; S = {'n': 0, 'y': 0.0}; A = {'n': -1}; C = threading.Condition(); sc = lambda *a: subprocess.run(['xcrun', 'simctl', *a], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
class X(http.server.BaseHTTPRequestHandler):
    def log_message(s, *a): pass
    def do_GET(s):
        u = U.urlparse(s.path); q = dict(U.parse_qsl(u.query))
        with C:
            if u.path == '/ack': A['n'] = int(q['n']); C.notify_all(); o = {}
            else: C.wait_for(lambda: S['n'] > int(q.get('after', -1)), 20); o = dict(S)
        b = json.dumps(o).encode(); s.send_response(200); s.send_header('content-type', 'application/json'); s.end_headers(); s.wfile.write(b)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8941), X); threading.Thread(target=srv.serve_forever, daemon=True).start()
sc('status_bar', UD, 'override', '--time', '9:41', '--batteryState', 'discharging', '--batteryLevel', '100', '--wifiBars', '3', '--cellularBars', '4', '--dataNetwork', 'wifi'); sc('ui', UD, 'appearance', 'dark'); sc('install', UD, os.path.abspath(O + '../../build/EK.app')); subprocess.run(['xcrun', 'simctl', 'terminate', UD, 'tj.navtech.ekhizmat.capture'], capture_output=True); PAGE = sys.argv[sys.argv.index('--page') + 1] if '--page' in sys.argv else ''; os.environ['SIMCTL_CHILD_PAGE'] = PAGE; sc('launch', UD, 'tj.navtech.ekhizmat.capture')
def put(y):
    with C: S['n'] += 1; n = S['n']; S['y'] = y; C.notify_all(); assert C.wait_for(lambda: A['n'] >= n, 25), 'the phone did not answer'
def shot(p): os.makedirs(os.path.dirname(O + p), exist_ok=True); os.path.exists(O + p) and os.remove(O + p); sc('io', UD, 'screenshot', '--type=png', O + p)
def bez(x1, y1, x2, y2):
    f = lambda a, b, t: 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
    def e(x):
        lo, hi, x = 0.0, 1.0, min(1, max(0, x))
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if f(x1, x2, m) < x else (lo, m)
        return f(y1, y2, (lo + hi) / 2)
    return e
test = '--test' in sys.argv; put(0); time.sleep(6); put(0); time.sleep(.3); PAGE or shot('e1/0001.png'); a, b = bez(.45, 0, .12, 1), bez(.3, .1, .2, 1); t0 = time.time()
for d, n, f in ((('e4', 72, lambda t: 330 * bez(.4, .05, .2, 1)((t - 1.55) / 1.4)),) if PAGE else (('e2', 72, lambda t: 598 * a((t - 1.85) / 1.0)), ('e3', 36, lambda t: 598 + 330 * b((t - .1) / 1.2)))):
    os.makedirs(O + d, exist_ok=True); [os.remove(O + d + '/' + q) for q in os.listdir(O + d)]
    for i in range(n):
        if test and i % 35: continue
        put(f(i / 24)); shot(f'{d}/{i + 1:04d}.png')
print('captured in', round(time.time() - t0, 1), 's'); srv.shutdown()
