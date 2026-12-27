# page server for capture: /state long-polls the wanted state, /ack says it is on screen
import http.server, json, os, threading, time, urllib.parse as U
H = os.path.dirname(os.path.abspath(__file__)); FILES = {'/NavKhat.ttf': os.path.expanduser('~/Desktop/NavKhat/NavKhat.ttf'), '/glyphs.json': H + '/../data/glyphs.json'}; S = {'n': 0, 'w': 300, 'y': 0, 'line': 1}; A = {'n': -1}; C = threading.Condition()
class X(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a): super().__init__(*a, directory=H)
    def log_message(s, *a): pass
    def out(s, o): b = json.dumps(o).encode(); s.send_response(200); s.send_header('content-type', 'application/json'); s.send_header('cache-control', 'no-store'); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        u = U.urlparse(s.path); q = dict(U.parse_qsl(u.query))
        if u.path == '/state':
            with C: C.wait_for(lambda: S['n'] > int(q.get('after', -1)), 20); return s.out(S)
        if u.path == '/ack':
            with C: A['n'] = int(q['n']); C.notify_all(); return s.out({})
        if u.path == '/set':  # driver: set a state, return when it has been painted
            with C: n = S['n'] + 1; S.update({k: float(v) for k, v in q.items()}); S['n'] = n; C.notify_all(); ok = C.wait_for(lambda: A['n'] >= n, 8); return s.out({'n': n, 'painted': ok})
        if u.path in FILES: b = open(FILES[u.path], 'rb').read(); s.send_response(200); s.send_header('content-type', 'font/ttf' if u.path.endswith('ttf') else 'application/json'); s.send_header('content-length', str(len(b))); s.end_headers(); s.wfile.write(b); return
        super().do_GET()
http.server.ThreadingHTTPServer(('127.0.0.1', 8940), X).serve_forever()
